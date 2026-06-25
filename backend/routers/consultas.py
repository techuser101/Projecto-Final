"""
Router de consultas.

Gerencia listagem, criação e cancelamento de consultas.
Suporta filtros por paciente, médico, dependente e estado.
"""

from fastapi import APIRouter, Query, Path
from typing import Optional
from models.schemas import CriarConsulta, CancelarConsulta
from models.response_models import ok, error
from services.consulta_service import (
    listar_consultas,
    criar_consulta,
    cancelar_consulta,
    obter_slots_disponiveis,
)

router = APIRouter(prefix="/appointments", tags=["Consultas"])


@router.get("")
async def listar_consultas_endpoint(
    patient_id: Optional[str] = Query(None, description="Filtrar por paciente"),
    doctor_id: Optional[str] = Query(None, description="Filtrar por médico"),
    dependent_id: Optional[str] = Query(None, description="Filtrar por dependente"),
    status: Optional[str] = Query(None, description="Filtrar por estado (agendada, cancelada, concluída)"),
    limit: int = Query(100, ge=1, le=500),
):
    """
    Lista consultas com filtros opcionais.
    """
    return await listar_consultas(
        paciente_id=patient_id,
        medico_id=doctor_id,
        dependente_id=dependent_id,
        estado=status,
        limite=limit,
    )


@router.post("/create")
async def marcar_consulta(body: CriarConsulta):
    """
    Cria uma nova consulta.
    """
    return await criar_consulta(body.model_dump())


@router.patch("/{appointment_id}/cancel")
async def cancelar_consulta_existente(
    appointment_id: str = Path(..., description="UUID da consulta"),
    body: CancelarConsulta = CancelarConsulta(),
):
    """
    Cancela uma consulta existente pelo ID.
    """
    resultado = await cancelar_consulta(appointment_id, body.motivo)
    if not resultado["success"]:
        return error(resultado["message"], code=404)
    return resultado


@router.get("/slots")
async def slots_disponiveis(
    doctor_id: Optional[str] = Query(None),
    date: Optional[str] = Query(None, description="Data no formato YYYY-MM-DD"),
):
    """
    Obtém slots disponíveis para um médico ou data.
    """
    return await obter_slots_disponiveis(medico_id=doctor_id, data=date)


@router.get("/upcoming")
async def proximas_consultas(
    patient_id: Optional[str] = Query(None),
    dependent_id: Optional[str] = Query(None),
):
    """
    Lista apenas as próximas consultas (não canceladas, futuras).
    """
    resultado = await listar_consultas(
        paciente_id=patient_id,
        dependente_id=dependent_id,
        estado="agendada",
        limite=50,
    )
    return resultado
