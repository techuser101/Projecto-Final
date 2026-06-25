"""
Router de pacientes.

Disponibiliza endpoints para gestão de perfis de pacientes,
histórico clínico e dados específicos do paciente.
"""

from fastapi import APIRouter, Query
from typing import Optional
from models.response_models import ok, error
from services.servico_bd import selecionar

router = APIRouter(prefix="/patients", tags=["Pacientes"])


@router.get("/{patient_id}")
async def obter_paciente(patient_id: str):
    """
    Obtém o perfil completo de um paciente, incluindo roles.
    """
    perfil = await selecionar(
        table="profiles",
        columns="*",
        eq={"id": patient_id},
        limit=1,
    )

    if not perfil["data"]:
        return error("Paciente não encontrado.", code=404)

    roles = await selecionar(
        table="user_roles",
        columns="role",
        eq={"user_id": patient_id},
    )

    profile_data = perfil["data"][0]
    profile_data["roles"] = [r["role"] for r in roles["data"]] if roles["data"] else []

    return ok(data=profile_data)


@router.get("/{patient_id}/history")
async def historico_paciente(
    patient_id: str,
    limit: int = Query(20, ge=1, le=100),
):
    """
    Obtém o resumo do histórico clínico de um paciente.
    Combina consultas, sessões de triagem e mensagens.
    """
    consultas = await selecionar(
        table="appointments",
        columns="id, appointment_date, specialty, status, doctor_id",
        eq={"patient_id": patient_id},
        order="appointment_date",
        ascending=False,
        limit=limit,
    )

    triagens = await selecionar(
        table="triage_conversations",
        columns="id, created_at, role, content",
        eq={"patient_id": patient_id},
        order="created_at",
        ascending=False,
        limit=limit,
    )

    return ok(data={
        "appointments": consultas["data"],
        "triage_messages": triagens["data"],
        "summary": {
            "total_appointments": consultas["count"],
            "total_triage_interactions": triagens["count"],
        },
    })


@router.get("/{patient_id}/stats")
async def estatisticas_paciente(patient_id: str):
    """
    Obtém estatísticas agregadas para o dashboard do paciente.
    """
    consultas = await selecionar(
        table="appointments",
        columns="id, status",
        eq={"patient_id": patient_id},
    )

    triagens = await selecionar(
        table="triage_conversations",
        columns="id",
        eq={"patient_id": patient_id},
    )

    total = len(consultas["data"])
    concluidas = sum(1 for a in consultas["data"] if a.get("status") in ("concluída", "realizada", "concluida"))
    canceladas = sum(1 for a in consultas["data"] if a.get("status") == "cancelada")
    proximas = sum(1 for a in consultas["data"] if a.get("status") == "agendada")

    return ok(data={
        "total_appointments": total,
        "completed_appointments": concluidas,
        "cancelled_appointments": canceladas,
        "upcoming_appointments": proximas,
        "total_triages": len(triagens["data"]),
    })

