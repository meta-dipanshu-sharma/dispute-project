from alembic import context

from app.config import get_settings
from app.database import build_engine
from app.models import Base, UtcDateTime


def render_item(type_: str, obj: object, _autogen_context: object) -> str | bool:
    # Keep migrations independent of application code.
    if type_ == "type" and isinstance(obj, UtcDateTime):
        return "sa.DateTime(timezone=True)"
    return False


url = context.config.attributes.get("database_url") or get_settings().database_url

with build_engine(url).connect() as connection:
    context.configure(
        connection=connection,
        target_metadata=Base.metadata,
        render_item=render_item,
        render_as_batch=True,
    )
    with context.begin_transaction():
        context.run_migrations()
    connection.commit()
