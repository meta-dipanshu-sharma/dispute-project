from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from openai import OpenAI
from sqlalchemy.orm import Session

from app.analysis.check import EvidenceCheck
from app.analysis.contract import Analyzer
from app.analysis.language_model import LanguageModelAnalyzer
from app.analysis.rule_based import RuleBasedAnalyzer
from app.config import get_settings
from app.database import get_session, get_session_factory

MODEL_TIMEOUT_SECONDS = 60


def build_analyzer() -> Analyzer:
    settings = get_settings()
    if settings.ai_api_key is None or not settings.uses_ai:
        return RuleBasedAnalyzer(settings.demo_step_seconds)
    client = OpenAI(
        api_key=settings.ai_api_key.get_secret_value(),
        base_url=settings.ai_base_url,
        timeout=MODEL_TIMEOUT_SECONDS,
    )
    return LanguageModelAnalyzer(client, settings.ai_model)


@lru_cache
def get_evidence_check() -> EvidenceCheck:
    return EvidenceCheck(get_session_factory(), build_analyzer())


SessionDep = Annotated[Session, Depends(get_session)]
EvidenceCheckDep = Annotated[EvidenceCheck, Depends(get_evidence_check)]
