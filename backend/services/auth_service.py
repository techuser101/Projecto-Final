"""Autenticação — registo, login e perfis de utilizador."""

from datetime import datetime, timedelta, timezone
from typing import Optional

from jose import jwt
from passlib.context import CryptContext

from core.config import settings
from core.security import validar_forca_palavra_passe
from models.schemas import PedidoRegisto
from services.servico_bd import selecionar, inserir, obter_utilizador_por_email

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def _criar_token(utilizador_id: str) -> str:
  expira = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
  payload = {"sub": utilizador_id, "exp": expira}
  return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


async def registar_utilizador(pedido: PedidoRegisto) -> dict:
  valido, msg_erro = validar_forca_palavra_passe(pedido.password)
  if not valido:
    return {"success": False, "message": msg_erro}

  existente = await obter_utilizador_por_email(pedido.email)
  if existente:
    return {"success": False, "message": "Este email já está registado."}

  hash_passe = pwd_context.hash(pedido.password)
  conta = await inserir("utilizadores", {
    "email": pedido.email,
    "palavra_passe_hash": hash_passe,
  })
  utilizador_id = conta["data"][0]["id"]

  dados_perfil = {
    "id": utilizador_id,
    "name": pedido.nome,
    "email": pedido.email,
  }
  if pedido.telefone:
    dados_perfil["phone"] = pedido.telefone
  if pedido.data_nascimento:
    dados_perfil["birthdate"] = pedido.data_nascimento.isoformat()

  await inserir("profiles", dados_perfil)

  if pedido.role != "paciente":
    await inserir("user_roles", {"user_id": utilizador_id, "role": pedido.role})

  return {
    "success": True,
    "message": "Conta criada com sucesso.",
    "data": {
      "id": utilizador_id,
      "email": pedido.email,
      "name": pedido.nome,
      "role": pedido.role,
    },
  }


async def autenticar_utilizador(email: str, password: str) -> dict:
  with __import__("core.conexao", fromlist=["obter_ligacao"]).obter_ligacao() as conn:
    with conn.cursor() as cur:
      cur.execute(
        "SELECT id, palavra_passe_hash FROM utilizadores WHERE email = %s",
        (email,),
      )
      linha = cur.fetchone()

  if not linha or not pwd_context.verify(password, linha[1]):
    return {"success": False, "message": "Email ou palavra-passe incorrectos.", "data": None}

  utilizador_id = str(linha[0])
  perfil = await obter_perfil_atual(utilizador_id)
  if not perfil:
    return {"success": False, "message": "Perfil não encontrado."}

  token = _criar_token(utilizador_id)

  return {
    "success": True,
    "message": "Sessão iniciada.",
    "data": {
      "access_token": token,
      "refresh_token": token,
      "token_type": "bearer",
      "user": {
        "id": utilizador_id,
        "email": email,
        "name": perfil.get("name"),
        "roles": perfil.get("roles", []),
        "avatar_url": perfil.get("avatar_url"),
      },
    },
  }


async def obter_perfil_atual(utilizador_id: str) -> Optional[dict]:
  perfil_resultado = await selecionar("profiles", eq={"id": utilizador_id}, limit=1)
  perfil = perfil_resultado["data"][0] if perfil_resultado["data"] else None
  if not perfil:
    return None

  roles_resultado = await selecionar("user_roles", eq={"user_id": utilizador_id})
  roles = [papel["role"] for papel in roles_resultado["data"]] if roles_resultado["data"] else ["paciente"]

  return {**perfil, "roles": roles}
