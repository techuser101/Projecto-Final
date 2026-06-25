"""
Estruturas de resposta padronizadas para a API.

Todos os endpoints devolvem uma estrutura JSON consistente,
tornando a API previsível e fácil de consumir pelo frontend.
"""

from typing import Any, Optional
from pydantic import BaseModel
from datetime import datetime


class RespostaAPI(BaseModel):
    """
    Invólucro de topo para todas as respostas da API.
    """
    success: bool = True
    message: str = "Operação concluída com sucesso."
    data: Optional[Any] = None
    timestamp: str = ""


def ok(data: Any = None, message: str = "Operação concluída com sucesso.") -> dict:
    """Resposta de sucesso padrão."""
    return {
        "success": True,
        "message": message,
        "data": data,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


def created(data: Any = None, message: str = "Registo criado com sucesso.") -> dict:
    """Resposta para recurso criado."""
    return {
        "success": True,
        "message": message,
        "data": data,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


def error(message: str = "Ocorreu um erro.", code: int = 400, details: Any = None) -> dict:
    """Resposta de erro padrão."""
    return {
        "success": False,
        "message": message,
        "data": None,
        "error_code": code,
        "details": details,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


# ── Paginação ────────────────────────────────────────────────────────

class RespostaPaginada(BaseModel):
    success: bool = True
    data: list[Any] = []
    total: int = 0
    page: int = 1
    per_page: int = 20
    timestamp: str = ""
