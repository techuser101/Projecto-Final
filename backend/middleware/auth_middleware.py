"""
Middleware de autenticação.

Valida tokens JWT em rotas protegidas.
Extrai o ID do utilizador do token e anexa-o ao estado do pedido.

Pode ser aplicado selectivamente através do decorador `@requer_autenticacao`
em funções específicas dos routers.
"""

import functools
from typing import Callable
from fastapi import Request, HTTPException, status
from jose import jwt, JWTError
from core.config import settings


CAMINHOS_ISENTOS = {
    "/api/v1/auth/login",
    "/api/v1/auth/register",
    "/docs",
    "/redoc",
    "/openapi.json",
    "/health",
}


async def verificar_token(request: Request) -> str:
    """
    Extrai e valida o token JWT do cabeçalho Authorization.
    Devolve o ID do utilizador embutido no token.

    Levanta HTTPException(401) se o token estiver ausente ou for inválido.
    """
    cabecalho_auth = request.headers.get("Authorization", "")

    if not cabecalho_auth.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de autenticação ausente ou inválido.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = cabecalho_auth.removeprefix("Bearer ")

    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        utilizador_id = payload.get("sub")
        if not utilizador_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token inválido: 'sub' não encontrado.",
            )
        return utilizador_id
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token expirado ou inválido.",
        )


def requer_autenticacao(handler: Callable) -> Callable:
    """
    Decorador que obriga à autenticação JWT num endpoint.
    O ID do utilizador verificado é injetado como parâmetro `utilizador_atual`.
    """
    @functools.wraps(handler)
    async def wrapper(request: Request, *args, **kwargs):
        utilizador_id = await verificar_token(request)
        request.state.current_user_id = utilizador_id
        return await handler(request, *args, **kwargs)
    return wrapper
