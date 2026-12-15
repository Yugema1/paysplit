import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers.auth import router as auth_router
from app.routers.wallets import router as wallets_router
from app.routers.beneficiaries import router as beneficiaries_router
from app.routers.split_rules import router as split_rules_router
from app.routers.transactions import router as transactions_router
from app.routers.kyc import router as kyc_router
from app.routers.salary_accounts import router as salary_accounts_router


app = FastAPI(
    title="PaySplit API",
    description="Backend API for the PaySplit application",
    version="1.0.0",
)

allowed_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(wallets_router)
app.include_router(beneficiaries_router)
app.include_router(split_rules_router)
app.include_router(transactions_router)
app.include_router(kyc_router)
app.include_router(salary_accounts_router)


@app.api_route("/", methods=["GET", "HEAD"])
def home():
    return {
        "message": "Welcome to the PaySplit API",
        "status": "running",
    }


@app.api_route("/api/health", methods=["GET", "HEAD"])
def health_check():
    return {
        "status": "healthy",
        "application": "PaySplit",
    }