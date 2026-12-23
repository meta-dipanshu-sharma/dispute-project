class DomainError(Exception):
    """A business rule was broken. `code` is stable, `message` is safe to show to people."""

    code = "domain_error"

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class NotFoundError(DomainError):
    code = "not_found"


class InvalidRequestError(DomainError):
    code = "invalid_request"


class ConflictError(DomainError):
    code = "conflict"
