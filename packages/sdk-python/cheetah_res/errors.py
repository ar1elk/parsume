class CheetahResError(Exception):
    """Raised when the Cheetah-Res API returns a non-2xx response."""

    def __init__(self, status_code: int, message: str, error_type: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.error_type = error_type
