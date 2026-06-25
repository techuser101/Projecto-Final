"""
Validadores de entrada para pré-processamento de dados
antes de chegarem à camada do Supabase.
"""

from typing import Optional
import re


REGEX_TELEFONE = re.compile(r"^\+?\d{7,15}$")
REGEX_NOME = re.compile(r"^[A-Za-zÀ-ÿ\s'-]{2,100}$")
REGEX_UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.I)


def uuid_valido(valor: str) -> bool:
    """Verifica se uma string é um UUID válido."""
    return bool(REGEX_UUID.match(valor))


def email_valido(email: str) -> bool:
    """Validação básica do formato de email."""
    return bool(re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email))


def telefone_valido(telefone: Optional[str]) -> bool:
    """Verifica se um número de telefone tem formato válido."""
    if not telefone:
        return True
    return bool(REGEX_TELEFONE.match(telefone))


def nome_valido(nome: str) -> bool:
    """Verifica se um nome contém apenas caracteres válidos."""
    return bool(REGEX_NOME.match(nome.strip()))


def validar_data_consulta(data_str: str) -> tuple[bool, str]:
    """
    Valida que uma string de data representa um horário futuro.
    Devolve (válida, mensagem_de_erro).
    """
    from datetime import datetime

    try:
        dt = datetime.fromisoformat(data_str.replace("Z", "+00:00"))
    except (ValueError, AttributeError):
        return False, "Formato de data inválido. Use ISO 8601."

    if dt < datetime.now(dt.tzinfo):
        return False, "A data da consulta deve ser no futuro."

    return True, ""


def sanitizar_sintomas(texto: str) -> str:
    """
    Sanitiza a entrada de sintomas da triagem.
    Remove espaços excessivos e limita o comprimento máximo.
    """
    texto = re.sub(r"\s+", " ", texto).strip()
    return texto[:2000]
