"""
Router de triagem de sintomas.

Analisa queixas do paciente e guarda o histórico de conversas.
"""

from datetime import datetime

from fastapi import APIRouter, Query

from models.schemas import PedidoTriagem
from models.response_models import ok, error
from services.servico_bd import selecionar, inserir, eliminar

router = APIRouter(prefix="/triage", tags=["Triagem"])


@router.post("/analyze")
async def analisar_sintomas(body: PedidoTriagem):
    """Recebe os sintomas, analisa e regista a conversa na base de dados."""
    if len(body.sintomas) < 10:
        return error("Descreva os sintomas com pelo menos 10 caracteres.")

    sessao_id = body.sessao_id or str(datetime.utcnow().timestamp())

    await inserir("triage_conversations", {
        "patient_id": body.paciente_id,
        "session_id": sessao_id,
        "role": "user",
        "content": body.sintomas,
    })

    resposta_triagem = _gerar_resposta_triagem(body.sintomas)

    await inserir("triage_conversations", {
        "patient_id": body.paciente_id,
        "session_id": sessao_id,
        "role": "assistant",
        "content": resposta_triagem["message"],
    })

    return ok(data={
        "session_id": sessao_id,
        "response": resposta_triagem,
    })


@router.get("/history")
async def historico_triagem(
    patient_id: str = Query(..., description="UUID do paciente"),
    limit: int = Query(20, ge=1, le=100),
):
    """Obtém o histórico de conversas de triagem de um paciente."""
    resultado = await selecionar(
        table="triage_conversations",
        columns="*",
        eq={"patient_id": patient_id},
        order="created_at",
        ascending=False,
        limit=limit,
    )

    sessoes: dict[str, dict] = {}
    for msg in resultado["data"]:
        sid = msg["session_id"]
        if sid not in sessoes:
            sessoes[sid] = {
                "session_id": sid,
                "created_at": msg["created_at"],
                "messages": [],
            }
        sessoes[sid]["messages"].append({
            "role": msg["role"],
            "content": msg["content"],
            "created_at": msg["created_at"],
        })

    return ok(data={
        "sessions": list(sessoes.values()),
        "total": len(sessoes),
    })


@router.delete("/conversation/{session_id}")
async def eliminar_conversa(session_id: str):
    """Elimina uma sessão de conversa de triagem completa."""
    resultado = await eliminar("triage_conversations", {"session_id": session_id})
    return ok(
        message=f"Sessão {session_id} eliminada.",
        data={"deleted": len(resultado["data"])},
    )


def _gerar_resposta_triagem(sintomas: str) -> dict:
    """Classifica os sintomas por palavras-chave e devolve uma recomendação."""
    sintomas_lower = sintomas.lower()
    palavras_urgencia = ["emergência", "urgente", "grave", "forte dor no peito", "dificuldade em respirar"]
    palavras_media = ["febre alta", "dor intensa", "vómitos", "tonturas"]
    palavras_ligeira = ["dor de cabeça", "gripe", "constipação", "alergia", "constipado"]

    if any(p in sintomas_lower for p in palavras_urgencia):
        urgencia = "alto"
        especialidade = "Urgência"
        mensagem = (
            "Com base nos sintomas descritos, recomendo que se dirija "
            "imediatamente a uma urgência hospitalar."
        )
    elif any(p in sintomas_lower for p in palavras_media):
        urgencia = "medio"
        especialidade = "Clínica Geral"
        mensagem = (
            "Os sintomas indicam uma situação que requer atenção médica "
            "nas próximas 24 horas. Marque uma consulta com brevidade."
        )
    elif any(p in sintomas_lower for p in palavras_ligeira):
        urgencia = "baixo"
        especialidade = "Clínica Geral"
        mensagem = (
            "Os sintomas parecem ligeiros. Descanse e hidrate-se. "
            "Se persistirem mais de 3 dias, marque consulta."
        )
    else:
        urgencia = "baixo"
        especialidade = "Clínica Geral"
        mensagem = (
            "Sintomas registados. Monitorize a evolução e marque consulta "
            "se não houver melhoria nos próximos dias."
        )

    return {
        "urgency_level": urgencia,
        "recommended_specialty": especialidade,
        "message": mensagem,
        "is_emergency": urgencia == "alto",
    }
