"""Ligação à base de dados PostgreSQL."""

from contextlib import contextmanager
from typing import Generator

import psycopg2
from psycopg2.extensions import connection

from core.config import settings

_ligacao: connection | None = None


@contextmanager
def obter_ligacao() -> Generator[connection, None, None]:
  """Abre uma ligação à base de dados e fecha no fim do bloco."""
  conn = psycopg2.connect(settings.DATABASE_URL)
  try:
    yield conn
    conn.commit()
  except Exception:
    conn.rollback()
    raise
  finally:
    conn.close()
