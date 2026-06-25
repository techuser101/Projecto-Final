"""
Router de mensagens.

Envio e leitura de mensagens entre utilizadores da plataforma.
"""

from typing import Optional

from fastapi import APIRouter, Query

from models.schemas import EnviarMensagem, LerMensagens
from models.response_models import ok, created, error
from services.servico_bd import selecionar, inserir, atualizar

router = APIRouter(prefix="/messages", tags=["Mensagens"])


@router.get("/{user_id}")
async def obter_mensagens(
    user_id: str,
    other_user_id: Optional[str] = Query(None, description="Filtrar por interlocutor"),
    limit: int = Query(50, ge=1, le=200),
):
    """Obtém mensagens de um utilizador."""
    if other_user_id:
        resultado = await selecionar(
            table="messages",
            columns="*",
            order="created_at",
            ascending=False,
            limit=limit,
        )
        filtradas = [
            m for m in resultado["data"]
            if (m["sender_id"] == user_id and m["receiver_id"] == other_user_id)
            or (m["sender_id"] == other_user_id and m["receiver_id"] == user_id)
        ]
        return ok(data=filtradas, message=f"{len(filtradas)} mensagens encontradas.")

    resultado = await selecionar(
        table="messages",
        columns="*",
        order="created_at",
        ascending=False,
        limit=limit,
    )

    filtradas = [
        m for m in resultado["data"]
        if m["sender_id"] == user_id or m["receiver_id"] == user_id
    ]

    return ok(data=filtradas, message=f"{len(filtradas)} mensagens encontradas.")


@router.post("/send")
async def enviar_mensagem(body: EnviarMensagem):
    """Envia uma mensagem de um utilizador para outro."""
    if not body.conteudo.strip():
        return error("O conteúdo da mensagem não pode estar vazio.")

    if body.remetente_id == body.destinatario_id:
        return error("Não é possível enviar uma mensagem para si próprio.")

    resultado = await inserir("messages", body.model_dump())
    return created(
        data=resultado["data"][0] if resultado["data"] else None,
        message="Mensagem enviada.",
    )


@router.patch("/read")
async def marcar_mensagens_lidas(body: LerMensagens):
    """Marca uma ou mais mensagens como lidas."""
    actualizadas = 0
    for msg_id in body.mensagem_ids:
        resultado = await atualizar("messages", {"is_read": True}, {"id": msg_id})
        actualizadas += len(resultado["data"])

    return ok(
        data={"updated": actualizadas},
        message=f"{actualizadas} mensagem(ns) marcada(s) como lida(s).",
    )


@router.get("/conversations/{user_id}")
async def listar_conversas(user_id: str):
    """Lista conversas do utilizador com a última mensagem de cada uma."""
    resultado = await selecionar(
        table="messages",
        columns="sender_id, receiver_id, content, created_at, is_read",
        order="created_at",
        ascending=False,
        limit=500,
    )

    conversas: dict[str, dict] = {}
    for msg in resultado["data"]:
        outro_id = msg["receiver_id"] if msg["sender_id"] == user_id else msg["sender_id"]
        if outro_id not in conversas:
            conversas[outro_id] = {
                "other_user_id": outro_id,
                "last_message": msg["content"],
                "last_message_at": msg["created_at"],
                "unread_count": 0,
            }
        if msg["receiver_id"] == user_id and not msg.get("is_read"):
            conversas[outro_id]["unread_count"] += 1

    return ok(data={
        "conversations": list(conversas.values()),
        "total": len(conversas),
    })
