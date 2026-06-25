"""
Funções utilitárias partilhadas em todo o backend.
"""

from datetime import datetime, timezone
from typing import Any, Optional
import uuid
import re


def gerar_uuid() -> str:
    """Gera um UUID4 em formato string."""
    return str(uuid.uuid4())


def agora_utc() -> str:
    """Devolve a hora UTC atual como string ISO 8601."""
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def interpretar_data_iso(data_str: str) -> Optional[datetime]:
    """
    Interpreta uma string de data ISO 8601 de forma segura.
    Devolve None se a interpretação falhar.
    """
    try:
        return datetime.fromisoformat(data_str.replace("Z", "+00:00"))
    except (ValueError, AttributeError):
        return None


def sanitizar_texto(texto: Optional[str]) -> str:
    """
    Remove tags HTML e espaços extra de uma string.
    """
    if not texto:
        return ""
    limpo = re.sub(r"<[^>]*>", "", texto)
    return limpo.strip()


def paginar(dados: list[Any], pagina: int = 1, por_pagina: int = 20) -> dict:
    """
    Pagina uma lista de itens.
    Devolve os dados paginados com metadados.
    """
    total = len(dados)
    inicio = (pagina - 1) * por_pagina
    fim = inicio + por_pagina
    return {
        "data": dados[inicio:fim],
        "total": total,
        "page": pagina,
        "per_page": por_pagina,
        "total_pages": max(1, -(-total // por_pagina)),
    }


def mascarar_email(email: str) -> str:
    """
    Oculta parcialmente um email para privacidade.
    Exemplo: "maria@example.com" → "m***@example.com"
    """
    if "@" not in email:
        return email
    local, dominio = email.split("@", 1)
    if len(local) <= 1:
        return f"{local}***@{dominio}"
    return f"{local[0]}***@{dominio}"


def calcular_idade(data_nascimento: str) -> int:
    """
    Calcula a idade a partir de uma data de nascimento (YYYY-MM-DD).
    """
    try:
        nascimento = datetime.strptime(data_nascimento, "%Y-%m-%d").date()
        hoje = datetime.now().date()
        return hoje.year - nascimento.year - ((hoje.month, hoje.day) < (nascimento.month, nascimento.day))
    except (ValueError, TypeError):
        return 0
