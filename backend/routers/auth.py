"""
Router de autenticação.

Gerencia registo, login, obtenção de perfil e
actualização de dados do utilizador autenticado.
"""

from fastapi import APIRouter, Request, HTTPException
from models.schemas import PedidoLogin, PedidoRegisto, AtualizarPerfil
from models.response_models import ok, created, error
from services.auth_service import registar_utilizador, autenticar_utilizador, obter_perfil_atual
from services.servico_bd import atualizar
from middleware.auth_middleware import verificar_token

router = APIRouter(prefix="/auth", tags=["Autenticação"])


@router.post("/login")
async def login(body: PedidoLogin):
    """
    Autentica um utilizador com email e palavra-passe.
    Devolve um token JWT e o perfil do utilizador.
    """
    if not body.email or not body.password:
        return error("Email e palavra-passe são obrigatórios.")

    resultado = await autenticar_utilizador(body.email, body.password)
    if not resultado["success"]:
        return error(resultado["message"], code=401)

    return ok(data=resultado["data"], message=resultado["message"])


@router.post("/register")
async def registar(body: PedidoRegisto):
    """
    Regista uma nova conta de utilizador.
    Cria o utilizador auth, perfil e atribuição de role.
    """
    resultado = await registar_utilizador(body)
    if not resultado["success"]:
        return error(resultado["message"], code=400)

    return created(data=resultado["data"], message=resultado["message"])


@router.get("/me")
async def obter_meu_perfil(request: Request):
    """
    Devolve o perfil e roles do utilizador autenticado.
    Requer um token Bearer válido.
    """
    try:
        utilizador_id = await verificar_token(request)
    except HTTPException as exc:
        return error(exc.detail, code=401)

    perfil = await obter_perfil_atual(utilizador_id)
    if not perfil:
        return error("Utilizador não encontrado.", code=404)

    return ok(data=perfil)


@router.patch("/profile")
async def actualizar_perfil(request: Request, body: AtualizarPerfil):
    """
    Actualiza os campos do perfil do utilizador autenticado.
    """
    try:
        utilizador_id = await verificar_token(request)
    except HTTPException as exc:
        return error(exc.detail, code=401)

    dados_actualizar = body.model_dump(exclude_none=True)
    if not dados_actualizar:
        return error("Nenhum campo para actualizar.")

    resultado = await atualizar("profiles", dados_actualizar, {"id": utilizador_id})
    return ok(data=resultado["data"][0] if resultado["data"] else None, message="Perfil actualizado.")

