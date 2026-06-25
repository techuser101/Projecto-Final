"""
Router de videochamadas.

Disponibiliza endpoints para criar salas de vídeo,
listar chamadas activas, actualizar estados e
obter credenciais TURN.
"""

from fastapi import APIRouter, Query, Path
from typing import Optional
from models.response_models import ok, error
from services.video_service import (
    listar_chamadas,
    criar_sala_consulta,
    actualizar_estado_chamada,
    obter_credenciais_turn,
)

router = APIRouter(prefix="/video-calls", tags=["Videochamadas"])


@router.get("")
async def listar_videochamadas(
    patient_id: Optional[str] = Query(None, description="Filtrar por paciente"),
    doctor_id: Optional[str] = Query(None, description="Filtrar por médico"),
    status: Optional[str] = Query(None, description="Filtrar por estado (waiting, active, completed)"),
):
    """
    Lista videochamadas com filtros opcionais.
    """
    return await listar_chamadas(
        paciente_id=patient_id,
        medico_id=doctor_id,
        estado=status,
    )


@router.post("/create")
async def criar_sala(
    patient_id: str = Query(..., description="UUID do paciente"),
    doctor_id: str = Query(..., description="UUID do médico"),
    appointment_id: Optional[str] = Query(None, description="UUID da consulta associada"),
):
    """
    Cria uma nova sala de videochamada para uma consulta.
    """
    return await criar_sala_consulta(
        paciente_id=patient_id,
        medico_id=doctor_id,
        id_consulta=appointment_id,
    )


@router.patch("/{call_id}/status")
async def actualizar_estado(
    call_id: str = Path(..., description="UUID da videochamada"),
    status: str = Query(..., description="Novo estado (waiting, active, completed, missed, cancelled)"),
):
    """
    Actualiza o estado de uma videochamada.
    """
    estados_validos = {"waiting", "active", "completed", "missed", "cancelled"}
    if status not in estados_validos:
        return error(f"Estado inválido. Use um de: {', '.join(sorted(estados_validos))}")

    return await actualizar_estado_chamada(call_id, status)


@router.get("/turn-credentials")
async def credenciais_turn():
    """
    Obtém as credenciais TURN/STUN para estabelecer videochamadas.
    """
    return await obter_credenciais_turn()


@router.get("/active/{user_id}")
async def chamadas_activas(
    user_id: str = Path(..., description="UUID do utilizador (paciente ou médico)"),
):
    """
    Lista as videochamadas activas (em espera ou em curso) de um utilizador.
    """
    resultado = await listar_chamadas(
        paciente_id=user_id,
        estado="waiting",
    )

    if resultado["data"] and len(resultado["data"]) == 0:
        resultado = await listar_chamadas(
            medico_id=user_id,
            estado="active",
        )

    return resultado
