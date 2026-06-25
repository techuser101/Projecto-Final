"""
Middleware de registo de pedidos/respostas.

Regista cada pedido recebido com método, caminho, código de estado
e tempo de processamento. Escreve no stdout em formato estruturado.
"""

import time
import logging
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("api")


class MiddlewareLogging(BaseHTTPMiddleware):
    """
    Middleware que regista todos os pedidos HTTP com:
    - Método HTTP
    - Caminho do pedido
    - Código de estado da resposta
    - Tempo de processamento em milissegundos
    """

    async def dispatch(self, request: Request, call_next) -> Response:
        inicio = time.perf_counter()

        resposta = await call_next(request)

        elapsed_ms = (time.perf_counter() - inicio) * 1000
        logger.info(
            f"{request.method:7s} {request.url.path:45s} "
            f"→ {resposta.status_code}  [{elapsed_ms:6.1f} ms]"
        )

        return resposta
