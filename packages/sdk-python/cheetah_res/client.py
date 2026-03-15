from __future__ import annotations

import dataclasses
from pathlib import Path
from typing import BinaryIO, TypeVar, get_type_hints

import httpx

from .errors import CheetahResError
from .types import GapsResponse, MatchResponse, ParseResponse, ScoreResponse

_DEFAULT_BASE_URL = "https://api.cheetah-res.com"
_PARSE_ENDPOINT = "/resume/parse"
_MATCH_ENDPOINT = "/resume/match"
_GAPS_ENDPOINT = "/resume/gaps"
_SCORE_ENDPOINT = "/resume/score"
_RESUME_FIELD = "resume"
_JOB_DESCRIPTION_FIELD = "job_description"
_AUTH_HEADER = "Authorization"
_BEARER_PREFIX = "Bearer"

T = TypeVar("T")


def _to_dataclass(cls: type[T], data: dict) -> T:
    """Recursively convert a dict into a nested dataclass instance."""
    hints = get_type_hints(cls)
    kwargs: dict = {}
    for f in dataclasses.fields(cls):
        value = data.get(f.name)
        if value is None:
            kwargs[f.name] = value
            continue

        hint = hints[f.name]
        origin = getattr(hint, "__origin__", None)

        if origin is list and isinstance(value, list):
            args = getattr(hint, "__args__", ())
            if args and dataclasses.is_dataclass(args[0]):
                kwargs[f.name] = [_to_dataclass(args[0], item) for item in value]
            else:
                kwargs[f.name] = value
        elif dataclasses.is_dataclass(hint) and isinstance(value, dict):
            kwargs[f.name] = _to_dataclass(hint, value)
        else:
            kwargs[f.name] = value

    return cls(**kwargs)


class CheetahRes:
    """Official Python client for the Cheetah-Res API."""

    def __init__(self, api_key: str, *, base_url: str = _DEFAULT_BASE_URL) -> None:
        if not api_key:
            raise ValueError("api_key is required")
        self._api_key = api_key
        self._base_url = base_url.rstrip("/")

    def parse(self, file: str | Path | BinaryIO, filename: str | None = None) -> ParseResponse:
        """Extract structured data from a resume."""
        return self._send_resume(_PARSE_ENDPOINT, file, filename, ParseResponse)

    def match(
        self,
        file: str | Path | BinaryIO,
        job_description: str,
        filename: str | None = None,
    ) -> MatchResponse:
        """Match a resume against a job description."""
        return self._send_resume_with_job(
            _MATCH_ENDPOINT, file, job_description, filename, MatchResponse
        )

    def gaps(
        self,
        file: str | Path | BinaryIO,
        job_description: str,
        filename: str | None = None,
    ) -> GapsResponse:
        """Analyze skill gaps for a job."""
        return self._send_resume_with_job(
            _GAPS_ENDPOINT, file, job_description, filename, GapsResponse
        )

    def score(self, file: str | Path | BinaryIO, filename: str | None = None) -> ScoreResponse:
        """Score resume quality and ATS readiness."""
        return self._send_resume(_SCORE_ENDPOINT, file, filename, ScoreResponse)

    def _send_resume(
        self, endpoint: str, file: str | Path | BinaryIO, filename: str | None, cls: type[T]
    ) -> T:
        file_tuple = self._prepare_file(file, filename)
        return self._request(endpoint, {_RESUME_FIELD: file_tuple}, {}, cls)

    def _send_resume_with_job(
        self,
        endpoint: str,
        file: str | Path | BinaryIO,
        job_description: str,
        filename: str | None,
        cls: type[T],
    ) -> T:
        file_tuple = self._prepare_file(file, filename)
        return self._request(
            endpoint,
            {_RESUME_FIELD: file_tuple},
            {_JOB_DESCRIPTION_FIELD: job_description},
            cls,
        )

    def _prepare_file(
        self, file: str | Path | BinaryIO, filename: str | None
    ) -> tuple[str, BinaryIO]:
        if isinstance(file, (str, Path)):
            path = Path(file)
            return (filename or path.name, open(path, "rb"))
        return (filename or "resume.pdf", file)

    def _request(
        self,
        endpoint: str,
        files: dict,
        data: dict,
        cls: type[T],
    ) -> T:
        url = f"{self._base_url}{endpoint}"

        with httpx.Client() as client:
            response = client.post(
                url,
                headers={_AUTH_HEADER: f"{_BEARER_PREFIX} {self._api_key}"},
                files=files,
                data=data,
            )

        body = response.json()

        if response.status_code >= 400:
            raise CheetahResError(
                status_code=response.status_code,
                message=body.get("message", "Unknown error"),
                error_type=body.get("error", "UnknownError"),
            )

        return _to_dataclass(cls, body)
