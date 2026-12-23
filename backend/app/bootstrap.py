"""Prepares the database when the API starts. Running it again changes nothing."""

from pathlib import Path

from alembic import command
from alembic.config import Config

from app.database import get_session_factory
from app.demo_data import add_demo_data

BACKEND_ROOT = Path(__file__).resolve().parent.parent


def prepare_database(url: str) -> None:
    migrate(url)
    with get_session_factory()() as session:
        add_demo_data(session)


def migrate(url: str) -> None:
    config = Config(BACKEND_ROOT / "alembic.ini")
    config.set_main_option("script_location", str(BACKEND_ROOT / "migrations"))
    config.attributes["database_url"] = url
    command.upgrade(config, "head")
