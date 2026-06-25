"""
Modelos Pydantic para validação de pedidos (requests).

Todos os dados recebidos são validados contra estes esquemas
antes de serem encaminhados para o Supabase ou processados.
"""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import date


# ── Autenticação ──────────────────────────────────────────────────────

class PedidoLogin(BaseModel):
    email: str = Field(..., example="maria@example.com")
    password: str = Field(..., min_length=6)


class PedidoRegisto(BaseModel):
    email: str = Field(..., example="maria@example.com")
    password: str = Field(..., min_length=8)
    nome: str = Field(..., min_length=2, example="Maria Silva")
    role: str = Field(default="paciente", pattern="^(paciente|medico|admin|familia)$")
    telefone: Optional[str] = None
    data_nascimento: Optional[date] = None


# ── Perfil ────────────────────────────────────────────────────────────

class AtualizarPerfil(BaseModel):
    nome: Optional[str] = None
    telefone: Optional[str] = None
    data_nascimento: Optional[date] = None
    avatar_url: Optional[str] = None
    especialidade: Optional[str] = None


# ── Consultas ─────────────────────────────────────────────────────────

class CriarConsulta(BaseModel):
    paciente_id: str = Field(..., description="UUID do paciente")
    medico_id: Optional[str] = Field(None, description="UUID do médico (null = atribuição automática)")
    dependente_id: Optional[str] = Field(None, description="UUID do dependente (para contas familia)")
    especialidade: str = Field(..., example="Cardiologia")
    data_consulta: str = Field(..., example="2026-06-15T10:00:00")
    tipo: str = Field(default="Presencial", pattern="^(Presencial|Vídeo|Teleconsulta)$")
    notas: Optional[str] = None


class CancelarConsulta(BaseModel):
    motivo: Optional[str] = None


# ── Triagem ───────────────────────────────────────────────────────────

class PedidoTriagem(BaseModel):
    paciente_id: str
    dependente_id: Optional[str] = None
    sintomas: str = Field(..., min_length=10, example="Tenho dor de cabeça persistente há 3 dias.")
    sessao_id: Optional[str] = None


class MensagemTriagem(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    conteudo: str = Field(..., min_length=1)


# ── Mensagens ─────────────────────────────────────────────────────────

class EnviarMensagem(BaseModel):
    remetente_id: str
    destinatario_id: str
    conteudo: str = Field(..., min_length=1, max_length=5000)


class LerMensagens(BaseModel):
    mensagem_ids: list[str]


# ── Família ───────────────────────────────────────────────────────────

class CriarDependente(BaseModel):
    titular_id: str
    nome: str = Field(..., min_length=2)
    parentesco: Optional[str] = None
    data_nascimento: Optional[date] = None


class AtualizarDependente(BaseModel):
    nome: Optional[str] = None
    parentesco: Optional[str] = None
    data_nascimento: Optional[date] = None


# ── Médicos ───────────────────────────────────────────────────────────

class PesquisaMedico(BaseModel):
    especialidade: Optional[str] = None
    data: Optional[str] = None
    nome: Optional[str] = None


# ── Notificações ──────────────────────────────────────────────────────

class CriarNotificacao(BaseModel):
    utilizador_id: str
    titulo: str = Field(..., max_length=200)
    corpo: Optional[str] = None
    tipo: str = Field(default="info", pattern="^(info|warning|appointment|message)$")
