"""
Clínica Global Diagnostic — API REST

Servidor principal em FastAPI.
Liga o frontend React à base de dados PostgreSQL.

Para iniciar:
    uvicorn main:app --reload --port 8000
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from core.config import settings
from models.response_models import ok
from middleware.logger import MiddlewareLogging

from routers import (
  auth,
  consultas,
  triagem,
  medicos,
  pacientes,
  familia,
  mensagens,
  notificacoes,
  video_chamadas,
)


def criar_aplicacao() -> FastAPI:
  app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
      "API da plataforma de telemedicina Clínica Global Diagnostic.\n\n"
      "Endpoints para consultas, triagem de sintomas, mensagens, "
      "notificações, agregado familiar e videochamadas.\n\n"
      "Desenvolvido com FastAPI e PostgreSQL."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    contact={
      "name": "Clínica Global Diagnostic",
      "email": "suporte@clinicaglobal.ao",
    },
  )

  app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
  )
  app.add_middleware(MiddlewareLogging)

  app.include_router(auth.router, prefix=settings.API_V1_PREFIX)
  app.include_router(consultas.router, prefix=settings.API_V1_PREFIX)
  app.include_router(triagem.router, prefix=settings.API_V1_PREFIX)
  app.include_router(medicos.router, prefix=settings.API_V1_PREFIX)
  app.include_router(pacientes.router, prefix=settings.API_V1_PREFIX)
  app.include_router(familia.router, prefix=settings.API_V1_PREFIX)
  app.include_router(mensagens.router, prefix=settings.API_V1_PREFIX)
  app.include_router(notificacoes.router, prefix=settings.API_V1_PREFIX)
  app.include_router(video_chamadas.router, prefix=settings.API_V1_PREFIX)

  @app.on_event("startup")
  async def ao_iniciar():
    print(f"  {settings.PROJECT_NAME}")
    print(f"  API: {settings.API_V1_PREFIX}")
    print(f"  Documentação: http://localhost:8000/docs")

  @app.on_event("shutdown")
  async def ao_encerrar():
    print("Servidor encerrado.")

  @app.get("/")
  async def inicio():
    return {
      "servico": settings.PROJECT_NAME,
      "versao": "1.0.0",
      "documentacao": "/docs",
      "saude": "/health",
    }

  @app.get("/health")
  async def verificar_saude():
    return ok(data={"estado": "ok", "versao": "1.0.0"})

  return app


app = criar_aplicacao()
