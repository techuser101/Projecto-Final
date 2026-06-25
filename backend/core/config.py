"""Configurações do servidor — lê variáveis do ficheiro .env."""

from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
  # Ligação PostgreSQL
  DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/clinica_global"

  # Informação da API
  PROJECT_NAME: str = "Clínica Global — API"
  API_V1_PREFIX: str = "/api/v1"
  DEBUG: bool = True

  # Tokens de sessão
  JWT_SECRET_KEY: str = "trocar-por-uma-chave-segura-no-env"
  JWT_ALGORITHM: str = "HS256"
  ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

  # CORS — origens permitidas do frontend
  ALLOWED_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

  @property
  def allowed_origins_list(self) -> List[str]:
    return [o.strip() for o in self.ALLOWED_ORIGINS.split(",") if o.strip()]

  model_config = {"env_file": ".env", "case_sensitive": False}


settings = Settings()
