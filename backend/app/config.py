from functools import lru_cache
from typing import Self

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration, read from RESOLVE_* variables or a `.env` file."""

    model_config = SettingsConfigDict(env_prefix="RESOLVE_", env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./resolve.db"

    # Any host with an OpenAI-compatible API works. Without a key, the free demo rules run.
    ai_api_key: SecretStr | None = None
    ai_base_url: str | None = None
    ai_model: str = "openai/gpt-oss-20b"

    # The demo rules are instant. A short pause makes each step of the check visible.
    demo_step_seconds: float = 0.6

    @model_validator(mode="after")
    def require_a_host_for_the_key(self) -> Self:
        if self.uses_ai and not self.ai_base_url:
            raise ValueError("Set RESOLVE_AI_BASE_URL to the address of the host your key is for.")
        return self

    @property
    def uses_ai(self) -> bool:
        return self.ai_api_key is not None and self.ai_api_key.get_secret_value() != ""


@lru_cache
def get_settings() -> Settings:
    return Settings()
