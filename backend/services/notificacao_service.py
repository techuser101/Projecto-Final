"""
Serviço de gestão de notificações.

Gerencia a criação, listagem e marcação de notificações como lidas.
As notificações são armazenadas na tabela public.notifications.
"""

from typing import Optional
from services.servico_bd import selecionar, inserir, atualizar
from models.response_models import ok, created


async def listar_notificacoes(
    utilizador_id: str,
    apenas_nao_lidas: bool = False,
    limite: int = 50,
) -> dict:
    """
    Lista notificações de um utilizador, mais recentes primeiro.
    Opcionalmente filtra apenas as não lidas.
    """
    filtros = {"user_id": utilizador_id}
    if apenas_nao_lidas:
        filtros["is_read"] = False

    resultado = await selecionar(
        table="notifications",
        columns="*",
        eq=filtros,
        order="created_at",
        ascending=False,
        limit=limite,
    )

    quantidade_nao_lidas = sum(1 for n in resultado["data"] if not n.get("is_read"))

    return ok(data={
        "notifications": resultado["data"],
        "unread_count": quantidade_nao_lidas,
        "total": len(resultado["data"]),
    })


async def criar_notificacao(
    utilizador_id: str,
    titulo: str,
    corpo: Optional[str] = None,
    tipo_notificacao: str = "info",
) -> dict:
    """
    Cria uma nova notificação para um utilizador.
    """
    dados = {
        "user_id": utilizador_id,
        "title": titulo,
        "type": tipo_notificacao,
    }
    if corpo:
        dados["body"] = corpo

    resultado = await inserir("notifications", dados)
    return created(data=resultado["data"][0] if resultado["data"] else None)


async def marcar_como_lida(notificacao_id: str) -> dict:
    """
    Marca uma notificação como lida.
    """
    resultado = await atualizar(
        table="notifications",
        data={"is_read": True},
        eq={"id": notificacao_id},
    )
    if not resultado["data"]:
        return {"success": False, "message": "Notificação não encontrada."}

    return ok(data=resultado["data"][0], message="Notificação marcada como lida.")


async def marcar_tudo_como_lido(utilizador_id: str) -> dict:
    """
    Marca todas as notificações não lidas de um utilizador como lidas.
    """
    resultado = await atualizar(
        table="notifications",
        data={"is_read": True},
        eq={"user_id": utilizador_id, "is_read": False},
    )
    return ok(message=f"{len(resultado['data'])} notificação(ões) marcada(s) como lida(s).")

