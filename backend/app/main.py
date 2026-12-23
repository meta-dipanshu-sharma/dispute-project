import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.api import customer, workspace
from app.api.schemas import ErrorOut
from app.bootstrap import prepare_database
from app.config import get_settings
from app.domain.errors import ConflictError, DomainError, NotFoundError


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    logging.basicConfig(level=logging.INFO)
    prepare_database(get_settings().database_url)
    yield


app = FastAPI(title="Resolve API", version="0.1.0", lifespan=lifespan)
app.include_router(customer.router)
app.include_router(workspace.router)


@app.get("/api/health", tags=["operations"])
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.exception_handler(DomainError)
async def handle_domain_error(_request: Request, error: DomainError) -> JSONResponse:
    status_code = {NotFoundError: 404, ConflictError: 409}.get(type(error), 422)
    body = ErrorOut(code=error.code, message=error.message)
    return JSONResponse(body.model_dump(), status_code=status_code)
