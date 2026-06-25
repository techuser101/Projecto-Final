"""Validação de tokens JWT e palavras-passe."""

from jose import jwt, JWTError
from datetime import datetime, timedelta, timezone
from typing import Optional

from core.config import settings


def criar_token_acesso(dados: dict, expiracao: Optional[timedelta] = None) -> str:
    """Cria um token de acesso JWT."""
    para_codificar = dados.copy()
    expira = datetime.now(timezone.utc) + (
        expiracao or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    para_codificar.update({"exp": expira})
    return jwt.encode(para_codificar, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decodificar_token(token: str) -> Optional[dict]:
    """Decodifica e valida um token JWT."""
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        return payload
    except JWTError:
        return None


def validar_forca_palavra_passe(password: str) -> tuple[bool, str]:
    """Validação básica da força da palavra-passe."""
    if len(password) < 8:
        return False, "A palavra-passe deve ter pelo menos 8 caracteres."
    if not any(c.isupper() for c in password):
        return False, "A palavra-passe deve conter pelo menos uma letra maiúscula."
    if not any(c.islower() for c in password):
        return False, "A palavra-passe deve conter pelo menos uma letra minúscula."
    if not any(c.isdigit() for c in password):
        return False, "A palavra-passe deve conter pelo menos um número."
    return True, ""
