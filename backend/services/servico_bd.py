"""Operações de leitura e escrita na base de dados PostgreSQL."""

from typing import Any, Optional

from psycopg2.extras import RealDictCursor, Json

from core.conexao import obter_ligacao

TABELAS_PERMITIDAS = {
  "utilizadores", "profiles", "user_roles", "dependents", "appointments",
  "triage_sessions", "triage_conversations", "messages", "medical_files",
  "video_calls", "notifications",
}


def _validar_tabela(nome: str) -> str:
  if nome not in TABELAS_PERMITIDAS:
    raise ValueError(f"Tabela não permitida: {nome}")
  return nome


def _preparar_valor(valor: Any) -> Any:
  if isinstance(valor, dict):
    return Json(valor)
  return valor


async def selecionar(
  table: str,
  columns: str = "*",
  eq: Optional[dict[str, Any]] = None,
  order: Optional[str] = None,
  ascending: bool = True,
  limit: int = 100,
  offset: int = 0,
) -> dict:
  table = _validar_tabela(table)
  query = f"SELECT {columns} FROM {table}"
  params: list[Any] = []

  if eq:
    condicoes = []
    for chave, valor in eq.items():
      condicoes.append(f"{chave} = %s")
      params.append(valor)
    query += " WHERE " + " AND ".join(condicoes)

  if order:
    direcao = "ASC" if ascending else "DESC"
    query += f" ORDER BY {order} {direcao}"

  query += " LIMIT %s OFFSET %s"
  params.extend([limit, offset])

  with obter_ligacao() as conn:
    with conn.cursor(cursor_factory=RealDictCursor) as cur:
      cur.execute(query, params)
      linhas = [dict(linha) for linha in cur.fetchall()]

  return {"data": linhas, "count": len(linhas)}


async def selecionar_em(
  table: str,
  column: str,
  values: list[Any],
  columns: str = "*",
  order: Optional[str] = None,
  ascending: bool = True,
) -> dict:
  if not values:
    return {"data": [], "count": 0}

  table = _validar_tabela(table)
  placeholders = ", ".join(["%s"] * len(values))
  query = f"SELECT {columns} FROM {table} WHERE {column} IN ({placeholders})"
  params: list[Any] = list(values)

  if order:
    direcao = "ASC" if ascending else "DESC"
    query += f" ORDER BY {order} {direcao}"

  with obter_ligacao() as conn:
    with conn.cursor(cursor_factory=RealDictCursor) as cur:
      cur.execute(query, params)
      linhas = [dict(linha) for linha in cur.fetchall()]

  return {"data": linhas, "count": len(linhas)}


async def inserir(table: str, data: dict[str, Any], returning: str = "representation") -> dict:
  table = _validar_tabela(table)
  colunas = list(data.keys())
  valores = [_preparar_valor(data[c]) for c in colunas]
  marcadores = ", ".join(["%s"] * len(colunas))
  nomes = ", ".join(colunas)
  query = f"INSERT INTO {table} ({nomes}) VALUES ({marcadores}) RETURNING *"

  with obter_ligacao() as conn:
    with conn.cursor(cursor_factory=RealDictCursor) as cur:
      cur.execute(query, valores)
      linhas = [dict(linha) for linha in cur.fetchall()]

  return {"data": linhas}


async def atualizar(table: str, data: dict[str, Any], eq: dict[str, Any]) -> dict:
  table = _validar_tabela(table)
  campos = [f"{chave} = %s" for chave in data.keys()]
  params = [_preparar_valor(v) for v in data.values()]

  condicoes = []
  for chave, valor in eq.items():
    condicoes.append(f"{chave} = %s")
    params.append(valor)

  query = f"UPDATE {table} SET {', '.join(campos)} WHERE {' AND '.join(condicoes)} RETURNING *"

  with obter_ligacao() as conn:
    with conn.cursor(cursor_factory=RealDictCursor) as cur:
      cur.execute(query, params)
      linhas = [dict(linha) for linha in cur.fetchall()]

  return {"data": linhas}


async def eliminar(table: str, eq: dict[str, Any]) -> dict:
  table = _validar_tabela(table)
  condicoes = []
  params: list[Any] = []
  for chave, valor in eq.items():
    condicoes.append(f"{chave} = %s")
    params.append(valor)

  query = f"DELETE FROM {table} WHERE {' AND '.join(condicoes)} RETURNING *"

  with obter_ligacao() as conn:
    with conn.cursor(cursor_factory=RealDictCursor) as cur:
      cur.execute(query, params)
      linhas = [dict(linha) for linha in cur.fetchall()]

  return {"data": linhas}


async def obter_utilizador_por_email(email: str) -> Optional[dict]:
  resultado = await selecionar("profiles", eq={"email": email}, limit=1)
  return resultado["data"][0] if resultado["data"] else None


async def obter_roles_utilizador(user_id: str) -> list[dict]:
  resultado = await selecionar("user_roles", eq={"user_id": user_id})
  return resultado["data"]


async def obter_medicos(especialidade: Optional[str] = None) -> list[dict]:
  roles = await selecionar("user_roles", eq={"role": "medico"})
  if not roles["data"]:
    return []

  ids = [papel["user_id"] for papel in roles["data"]]
  resultado = await selecionar_em("profiles", "id", ids)
  dados = resultado["data"]
  if especialidade:
    dados = [perfil for perfil in dados if perfil.get("specialty") == especialidade]
  return dados
