import io
import logging

from pypdf import PdfReader
from pypdf.errors import PyPdfError

from app.analysis.contract import Page

logger = logging.getLogger(__name__)

MAX_PAGES = 30


def extract_pages(content: bytes, content_type: str) -> tuple[Page, ...]:
    """Return the readable text per page, or nothing if the file has no readable text."""
    if content_type == "text/plain":
        texts = [content.decode("utf-8", errors="replace")]
    elif content_type == "application/pdf":
        try:
            reader = PdfReader(io.BytesIO(content))
            texts = [page.extract_text() for page in reader.pages[:MAX_PAGES]]
        except (PyPdfError, ValueError, KeyError):
            logger.warning("Could not read a PDF", exc_info=True)
            return ()
    else:
        return ()
    return tuple(Page(number, text) for number, text in enumerate(texts, start=1) if text.strip())
