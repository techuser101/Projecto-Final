"""
Lógica de negócio das consultas.

Gerencia criação, cancelamento, filtragem de consultas
e triggers de notificações.
"""

from typing import Optional
from datetime import datetime
from services.servico_bd import selecionar, inserir, atualizar, obter_medicos
from models.response_models import ok, created, error


async def listar_consultas(
    paciente_id: Optional[str] = None,
    medico_id: Optional[str] = None,
    dependente_id: Optional[str] = None,
    estado: Optional[str] = None,
    limite: int = 100,
) -> dict:
    """
    Lista consultas com filtros opcionais.
    """
    filtros = {}
    if paciente_id:
        filtros["patient_id"] = paciente_id
    if medico_id:
        filtros["doctor_id"] = medico_id
    if dependente_id:
        filtros["dependent_id"] = dependente_id
    if estado:
        filtros["status"] = estado

    resultado = await selecionar(
        table="appointments",
        columns="*, doctor:profiles!doctor_id(name, avatar_url)",
        eq=filtros or None,
        order="appointment_date",
        ascending=True,
        limit=limite,
    )

    return ok(data=resultado["data"], message=f"{len(resultado['data'])} consulta(s) encontrada(s).")


async def criar_consulta(dados: dict) -> dict:
    """
    Cria uma nova consulta e dispara notificações.
    """
    campos_obrigatorios = ["patient_id", "specialty", "appointment_date"]
    for campo in campos_obrigatorios:
        if campo not in dados or not dados[campo]:
            return error(f"O campo '{campo}' é obrigatório.")

    # Validar data
    try:
        data_parsed = datetime.fromisoformat(dados["appointment_date"].replace("Z", "+00:00"))
        if data_parsed < datetime.now(data_parsed.tzinfo):
            return error("Não é possível agendar uma consulta no passado.")
    except (ValueError, AttributeError):
        return error("Formato de data inválido. Use ISO 8601 (ex: 2026-06-15T10:00:00).")

    # Verificar duplicados
    dup_check = await selecionar(
        table="appointments",
        columns="id",
        eq={
            "patient_id": dados.get("patient_id"),
            "appointment_date": dados["appointment_date"],
        },
    )
    if dup_check["data"]:
        return error("Já existe uma consulta agendada neste horário.")

    # Inserir
    resultado = await inserir("appointments", dados)
    if not resultado["data"]:
        return error("Não foi possível criar a consulta.")

    return created(data=resultado["data"][0], message="Consulta agendada com sucesso.")


async def cancelar_consulta(consulta_id: str, motivo: Optional[str] = None) -> dict:
    """
    Cancela uma consulta pelo ID.
    """
    dados_atualizar = {"status": "cancelada"}
    if motivo:
        dados_atualizar["notes"] = motivo

    resultado = await atualizar(
        table="appointments",
        data=dados_atualizar,
        eq={"id": consulta_id},
    )

    if not resultado["data"]:
        return error("Consulta não encontrada.")

    return ok(data=resultado["data"][0], message="Consulta cancelada com sucesso.")


async def obter_slots_disponiveis(medico_id: Optional[str] = None, data: Optional[str] = None) -> dict:
    """
    Devolve os horários disponíveis para um médico ou todos os médicos numa data.
    Simula a geração de slots com base nas consultas existentes.
    """
    filtros = {}
    if medico_id:
        filtros["doctor_id"] = medico_id

    consultas_existentes = await selecionar(
        table="appointments",
        columns="appointment_date, doctor_id",
        eq=filtros or None,
        limit=500,
    )

    slots_ocupados = set()
    for consulta in consultas_existentes["data"]:
        dt = consulta.get("appointment_date", "")
        if data and dt.startswith(data):
            slots_ocupados.add(dt)

    slots = []
    data_base = data or datetime.now().strftime("%Y-%m-%d")
    for hora in range(8, 18):
        slot = f"{data_base}T{hora:02d}:00:00"
        if slot not in slots_ocupados:
            slots.append(slot)

    return ok(data={"doctor_id": medico_id, "date": data_base, "available_slots": slots})

