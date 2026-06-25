"""
Router de família / dependentes.

Gerencia os dependentes de contas familiares — listar,
adicionar, actualizar e remover membros do agregado.
"""

from fastapi import APIRouter, Query
from typing import Optional
from models.schemas import CriarDependente, AtualizarDependente
from models.response_models import ok, created, error
from services.servico_bd import selecionar, inserir, atualizar, eliminar

router = APIRouter(prefix="/family", tags=["Agregado Familiar"])


@router.get("/dependents")
async def listar_dependentes(
    owner_id: str = Query(..., description="UUID do titular da conta familiar"),
):
    """
    Lista todos os dependentes de uma conta familiar.
    """
    resultado = await selecionar(
        table="dependents",
        columns="*",
        eq={"owner_id": owner_id},
        order="created_at",
        ascending=True,
    )
    return ok(data=resultado["data"], message=f"{len(resultado['data'])} dependente(s) encontrado(s).")


@router.post("/dependents")
async def adicionar_dependente(body: CriarDependente):
    """
    Adiciona um novo dependente a uma conta familiar.
    """
    if not body.nome.strip():
        return error("O nome do dependente é obrigatório.")

    resultado = await inserir("dependents", body.model_dump())
    return created(data=resultado["data"][0] if resultado["data"] else None, message="Dependente adicionado.")


@router.patch("/dependents/{dependent_id}")
async def actualizar_dependente(dependent_id: str, body: AtualizarDependente):
    """
    Actualiza os dados de um dependente.
    """
    dados = body.model_dump(exclude_none=True)
    if not dados:
        return error("Nenhum campo para actualizar.")

    resultado = await atualizar("dependents", dados, {"id": dependent_id})

    if not resultado["data"]:
        return error("Dependente não encontrado.", code=404)

    return ok(data=resultado["data"][0], message="Dependente actualizado.")


@router.delete("/dependents/{dependent_id}")
async def remover_dependente(dependent_id: str):
    """
    Remove um dependente de uma conta familiar.
    """
    resultado = await eliminar("dependents", {"id": dependent_id})
    return ok(message="Dependente removido com sucesso.", data={"deleted": len(resultado["data"])})


@router.get("/dependents/{dependent_id}/appointments")
async def consultas_dependente(
    dependent_id: str,
    status: Optional[str] = Query(None),
):
    """
    Lista as consultas de um dependente específico.
    """
    eq = {"dependent_id": dependent_id}
    if status:
        eq["status"] = status

    resultado = await selecionar(
        table="appointments",
        columns="*, doctor:profiles!doctor_id(name, avatar_url)",
        eq=eq,
        order="appointment_date",
        ascending=True,
        limit=50,
    )
    return ok(data=resultado["data"])


@router.get("/dependents/{dependent_id}/triages")
async def triagens_dependente(dependent_id: str):
    """
    Lista as conversas de triagem de um dependente específico.
    """
    resultado = await selecionar(
        table="triage_conversations",
        columns="*",
        eq={"dependent_id": dependent_id},
        order="created_at",
        ascending=False,
        limit=50,
    )
    return ok(data=resultado["data"])

