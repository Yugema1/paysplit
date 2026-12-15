import jwt
import time

from collections import defaultdict, deque
from threading import Lock
from uuid import UUID

from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    status,
)
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.database import get_db
from app.models import User
from app.schemas import UserRegister, UserLogin, UserResponse, TokenResponse
from app.security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

bearer_scheme = HTTPBearer()

# Basic in-memory login rate limiter.
LOGIN_ATTEMPT_LIMIT = 5
LOGIN_WINDOW_SECONDS = 60

login_attempts = defaultdict(deque)
login_attempts_lock = Lock()


class UserProfileUpdate(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)


def enforce_login_rate_limit(request: Request):
    client_ip = (
        request.client.host
        if request.client
        else "unknown"
    )

    current_time = time.monotonic()

    with login_attempts_lock:
        attempts = login_attempts[client_ip]

        while (
            attempts
            and current_time - attempts[0] >= LOGIN_WINDOW_SECONDS
        ):
            attempts.popleft()

        if len(attempts) >= LOGIN_ATTEMPT_LIMIT:
            retry_after = max(
                1,
                int(
                    LOGIN_WINDOW_SECONDS
                    - (current_time - attempts[0])
                ),
            )

            raise HTTPException(
                status_code=429,
                detail="Too many login attempts. Please try again shortly.",
                headers={"Retry-After": str(retry_after)},
            )

        attempts.append(current_time)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_user(
    user_data: UserRegister,
    db: Session = Depends(get_db),
):
    email = str(user_data.email).lower()

    existing_user = db.scalar(
        select(User).where(User.email == email)
    )

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        )

    user = User(
        full_name=user_data.full_name,
        email=email,
        password_hash=hash_password(user_data.password),
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not create account.",
        )

    return UserResponse(
        id=str(user.id),
        full_name=user.full_name,
        email=user.email,
        is_active=user.is_active,
    )


@router.post("/login", response_model=TokenResponse)
def login_user(
    request: Request,
    login_data: UserLogin,
    db: Session = Depends(get_db),
):
    enforce_login_rate_limit(request)

    email = str(login_data.email).lower()

    user = db.scalar(
        select(User).where(User.email == email)
    )

    if not user or not verify_password(
        login_data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="This account is inactive.",
        )

    return TokenResponse(
        access_token=create_access_token(str(user.id))
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
):
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = UUID(payload["sub"])

    except (jwt.InvalidTokenError, ValueError, KeyError, TypeError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.get(User, user_id)

    if not user or not user.is_active:
        raise HTTPException(
            status_code=401,
            detail="User account not found or inactive.",
        )

    return user


@router.get("/me", response_model=UserResponse)
def get_profile(
    current_user: User = Depends(get_current_user),
):
    return UserResponse(
        id=str(current_user.id),
        full_name=current_user.full_name,
        email=current_user.email,
        is_active=current_user.is_active,
    )


@router.patch("/me", response_model=UserResponse)
def update_profile(
    data: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    full_name = data.full_name.strip()

    if len(full_name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Full name must contain at least 2 characters.",
        )

    current_user.full_name = full_name

    try:
        db.commit()
        db.refresh(current_user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not update your profile.",
        )

    return UserResponse(
        id=str(current_user.id),
        full_name=current_user.full_name,
        email=current_user.email,
        is_active=current_user.is_active,
    )