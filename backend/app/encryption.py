from cryptography.fernet import Fernet, InvalidToken

from app.database import settings


try:
    _fernet = Fernet(settings.encryption_key.encode())
except (ValueError, TypeError):
    raise RuntimeError(
        "ENCRYPTION_KEY is missing or invalid. "
        "Configure a valid Fernet key."
    )


def encrypt_account_number(account_number: str) -> str:
    encrypted = _fernet.encrypt(account_number.encode())
    return encrypted.decode()


def decrypt_account_number(encrypted_value: str) -> str:
    try:
        decrypted = _fernet.decrypt(encrypted_value.encode())
        return decrypted.decode()
    except (InvalidToken, ValueError, UnicodeDecodeError):
        raise ValueError(
            "Could not decrypt beneficiary account number."
        )
