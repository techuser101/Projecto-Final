"""
Router de notificações.

Disponibiliza endpoints para listar notificações, marcá-las
como lidas e criar novas notificações (para serviços internos).
"""

from fastapi import APIRouter, Query, Path
from typing import Optional
from models.schemas import CriarNotificacao
from models.response_models import ok, created, error
from services.notificacao_service import (
    listar_notificacoes,
    criar_notificacao,
    marcar_como_lida,
    marcar_tudo_como_lido,
)

router = APIRouter(prefix="/notifications", tags=["Notificações"])


@router.get("")
async def obter_notificacoes(
    user_id: str = Query(..., description="UUID do utilizador"),
    unread_only: bool = Query(False, description="Apenas não lidas"),
    limit: int = Query(50, ge=1, le=200),
):
    """
    Lista notificações de um utilizador, mais recentes primeiro.
    """
    return await listar_notificacoes(user_id, apenas_nao_lidas=unread_only, limite=limit)


@router.patch("/{notification_id}/read")
async def ler_notificacao(
    notification_id: str = Path(..., description="UUID da notificação"),
):
    """
    Marca uma notificação como lida.
    """
    resultado = await marcar_como_lida(notification_id)
    if not resultado["success"]:
        return error(resultado["message"], code=404)
    return resultado


@router.patch("/read-all")
async def ler_todas_notificacoes(
    user_id: str = Query(..., description="UUID do utilizador"),
):
    """
    Marca todas as notificações não lidas de um utilizador como lidas.
    """
    return await marcar_tudo_como_lido(user_id)


@router.post("/create")
async def criar_nova_notificacao(body: CriarNotificacao):
    """
    Cria uma nova notificação (para uso interno ou serviço a serviço).
    """
    resultado = await criar_notificacao(
        utilizador_id=body.utilizador_id,
        titulo=body.titulo,
        corpo=body.corpo,
        tipo_notificacao=body.tipo,
    )
    return resultado


@router.get("/unread-count")
async def contar_nao_lidas(
    user_id: str = Query(..., description="UUID do utilizador"),
):
    """
    Obtém o número de notificações não lidas de um utilizador.
    """
    resultado = await listar_notificacoes(user_id, apenas_nao_lidas=True)
    return ok(data={"unread_count": resultado["data"]["unread_count"] if resultado["data"] else 0})
