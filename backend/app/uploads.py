"""Checks uploaded files by content, because names and declared types can't be trusted."""

from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import PurePosixPath

from fastapi import UploadFile

from app.domain.errors import InvalidRequestError

MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_FILES_PER_UPLOAD = 5

SIGNATURES = {
    b"%PDF-": "application/pdf",
    b"\x89PNG\r\n\x1a\n": "image/png",
    b"\xff\xd8\xff": "image/jpeg",
}


@dataclass(frozen=True)
class ValidatedFile:
    filename: str
    content_type: str
    content: bytes


def read_uploads(files: Sequence[UploadFile]) -> list[ValidatedFile]:
    if len(files) > MAX_FILES_PER_UPLOAD:
        raise InvalidRequestError(f"Upload up to {MAX_FILES_PER_UPLOAD} files at a time.")
    return [_read(file) for file in files]


def _read(file: UploadFile) -> ValidatedFile:
    name = _clean_name(file.filename)
    content = file.file.read(MAX_FILE_BYTES + 1)
    if not content:
        raise InvalidRequestError(f"{name} is empty.")
    if len(content) > MAX_FILE_BYTES:
        raise InvalidRequestError(f"{name} is larger than 5 MB.")
    return ValidatedFile(name, _detect_type(name, content), content)


def _clean_name(filename: str | None) -> str:
    name = PurePosixPath((filename or "").replace("\\", "/")).name
    printable = "".join(char for char in name if char.isprintable()).strip()
    return printable[-150:] or "document"


def _detect_type(name: str, content: bytes) -> str:
    for signature, content_type in SIGNATURES.items():
        if content.startswith(signature):
            return content_type
    if name.lower().endswith(".txt") and b"\x00" not in content:
        try:
            content.decode("utf-8")
        except UnicodeDecodeError:
            pass
        else:
            return "text/plain"
    raise InvalidRequestError(f"{name} isn't a PDF, PNG, JPEG or text file.")
