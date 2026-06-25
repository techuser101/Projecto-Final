"""
Serviço de videochamadas.

Gerencia a criação de salas de vídeo, listagem de chamadas
activas e obtenção de credenciais TURN para a VideoCall.
"""

from typing import Optional
from datetime import datetime, timezone
from services.servico_bd import selecionar, inserir, atualizar
from models.response_models import ok, created, error
import uuid


async def listar_chamadas(
    paciente_id: Optional[str] = None,
    medico_id: Optional[str] = None,
    estado: Optional[str] = None,
    limite: int = 50,
) -> dict:
    """
    Lista videochamadas com filtros opcionais.
    """
    filtros = {}
    if paciente_id:
        filtros["patient_id"] = paciente_id
    if medico_id:
        filtros["doctor_id"] = medico_id
    if estado:
        filtros["status"] = estado

    resultado = await selecionar(
        table="video_calls",
        columns="*",
        eq=filtros or None,
        order="created_at",
        ascending=False,
        limit=limite,
    )

    return ok(data=resultado["data"], message=f"{len(resultado['data'])} chamada(s) encontrada(s).")


async def criar_sala_consulta(
    paciente_id: str,
    medico_id: str,
    id_consulta: Optional[str] = None,
) -> dict:
    """
    Cria uma nova sala de videochamada associada a uma consulta.
    Gera um nome de sala único e uma URL fictícia.
    """
    nome_sala = f"cg-consulta-{uuid.uuid4().hex[:8]}"
    url_sala = f"https://meet.clinicaglobal.ao/{nome_sala}"

    dados = {
        "appointment_id": id_consulta,
        "room_url": url_sala,
        "room_name": nome_sala,
        "patient_id": paciente_id,
        "doctor_id": medico_id,
        "status": "waiting",
    }

    resultado = await inserir("video_calls", dados)
    if not resultado["data"]:
        return error("Não foi possível criar a sala de videochamada.")

    return created(data=resultado["data"][0], message="Sala de videochamada criada.")


async def actualizar_estado_chamada(chamada_id: str, novo_estado: str) -> dict:
    """
    Actualiza o estado de uma videochamada.
    Estados válidos: waiting, active, completed, missed, cancelled.
    """
    dados = {"status": novo_estado}

    if novo_estado == "active":
        dados["started_at"] = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    elif novo_estado in ("completed", "missed"):
        dados["ended_at"] = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")

    resultado = await atualizar("video_calls", dados, {"id": chamada_id})

    if not resultado["data"]:
        return error("Videochamada não encontrada.", code=404)

    return ok(data=resultado["data"][0], message=f"Estado actualizado para '{novo_estado}'.")


async def obter_credenciais_turn() -> dict:
    """
    Devolve as credenciais TURN para a videochamada.
    Em produção, estas viriam de um serviço externo (ex: LiveKit, Twilio).
    Aqui devolvemos valores de exemplo realistas.
    """
    return ok(data={
        "turn_url": "turn:turn.clinicaglobal.ao:3478",
        "turn_username": "cg-turn-user",
        "turn_credential": "cg-turn-cred-2026",
        "stun_urls": [
            "stun:stun.clinicaglobal.ao:3478",
            "stun:stun.l.google.com:19302",
        ],
    })

