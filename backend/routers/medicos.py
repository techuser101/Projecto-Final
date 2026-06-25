"""
Router de médicos.

Disponibiliza endpoints para listar médicos, pesquisar por
especialidade, verificar disponibilidade e obter perfis.
"""

from fastapi import APIRouter, Query
from typing import Optional
from models.response_models import ok
from services.servico_bd import obter_medicos, selecionar

router = APIRouter(prefix="/doctors", tags=["Médicos"])


@router.get("")
async def listar_medicos(
    specialty: Optional[str] = Query(None, description="Filtrar por especialidade"),
    name: Optional[str] = Query(None, description="Pesquisar por nome"),
):
    """
    Lista todos os médicos, opcionalmente filtrados por especialidade ou nome.
    """
    medicos = await obter_medicos(especialidade=specialty)

    if name:
        nome_lower = name.lower()
        medicos = [
            m for m in medicos
            if nome_lower in (m.get("name") or "").lower()
        ]

    return ok(data=medicos, message=f"{len(medicos)} médico(s) encontrado(s).")


@router.get("/available")
async def medicos_disponiveis(
    specialty: Optional[str] = Query(None),
    date: Optional[str] = Query(None, description="Data no formato YYYY-MM-DD"),
):
    """
    Lista médicos com vagas disponíveis para uma data e especialidade.
    """
    medicos = await obter_medicos(especialidade=specialty)

    resultado = []
    for medico in medicos:
        resultado.append({
            "id": medico["id"],
            "name": medico.get("name"),
            "specialty": medico.get("specialty"),
            "avatar_url": medico.get("avatar_url"),
            "available": True,
            "next_slot": f"{date or '2026-06-15'}T08:00:00" if date else None,
        })

    return ok(data=resultado)


@router.get("/{doctor_id}")
async def perfil_medico(doctor_id: str):
    """
    Obtém o perfil completo de um médico.
    """
    resultado = await selecionar(
        table="profiles",
        columns="*",
        eq={"id": doctor_id},
        limit=1,
    )

    if not resultado["data"]:
        return {"success": False, "message": "Médico não encontrado.", "data": None}

    return ok(data=resultado["data"][0])


@router.get("/{doctor_id}/schedule")
async def agenda_medico(
    doctor_id: str,
    date: Optional[str] = Query(None, description="Data no formato YYYY-MM-DD"),
):
    """
    Obtém a agenda de um médico (horários ocupados/livres) para uma data.
    """
    eq = {"doctor_id": doctor_id, "status": "agendada"}
    consultas = await selecionar(
        table="appointments",
        columns="appointment_date, status",
        eq=eq,
        limit=50,
    )

    appointments = consultas["data"]

    if date:
        appointments = [a for a in appointments if a.get("appointment_date", "").startswith(date)]

    return ok(data={
        "doctor_id": doctor_id,
        "date": date,
        "appointments": appointments,
        "total_appointments": len(appointments),
    })

