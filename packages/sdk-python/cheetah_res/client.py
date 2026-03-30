from __future__ import annotations

import dataclasses
import types
import typing
from pathlib import Path
from typing import BinaryIO, TypeVar, get_type_hints, get_args, get_origin

import httpx

from .constants import (
    API_KEY_REQUIRED,
    AUTH_HEADER,
    BEARER_PREFIX,
    DEFAULT_BASE_URL,
    DEFAULT_FILENAME,
    GAPS_ENDPOINT,
    JOB_DESCRIPTION_FIELD,
    MATCH_ENDPOINT,
    PARSE_ENDPOINT,
    RESUME_FIELD,
    SCORE_ENDPOINT,
    UNKNOWN_ERROR,
    UNKNOWN_ERROR_TYPE,
    HTTP_ERROR_THRESHOLD,
    DEFAULT_TIMEOUT_SECONDS,
)
from .errors import CheetahResError
from .types import GapsResponse, MatchResponse, ParseResponse, ScoreResponse

T = TypeVar("T")


def _unwrap_optional(hint: type) -> type:
    """Unwrap Optional[X] (X | None or Union[X, None]) to X."""
    origin = get_origin(hint)
    if origin is types.UnionType or origin is typing.Union:
        args = [a for a in get_args(hint) if a is not type(None)]
        if len(args) == 1:
            return args[0]
    return hint


def _to_dataclass(cls: type[T], data: dict) -> T:
    """Recursively convert a dict into a nested dataclass instance."""
    hints = get_type_hints(cls)
    kwargs: dict = {}
    for f in dataclasses.fields(cls):
        value = data.get(f.name)
        if value is None:
            kwargs[f.name] = value
            continue

        hint = _unwrap_optional(hints[f.name])
        origin = get_origin(hint)

        if origin is list and isinstance(value, list):
            args = get_args(hint)
            if args and dataclasses.is_dataclass(args[0]):
                kwargs[f.name] = [_to_dataclass(args[0], item) for item in value]
            else:
                kwargs[f.name] = value
        elif dataclasses.is_dataclass(hint) and isinstance(value, dict):
            kwargs[f.name] = _to_dataclass(hint, value)
        else:
            kwargs[f.name] = value

    return cls(**kwargs)


def _prepare_file(file: str | Path | BinaryIO) -> tuple[str, BinaryIO]:
    """Prepare a file for upload. Accepts a path string, Path object, or file-like object."""
    if isinstance(file, (str, Path)):
        path = Path(file)
        return (path.name, open(path, "rb"))
    return (DEFAULT_FILENAME, file)


class CheetahRes:
    """Official Python client for the Cheetah-Res API (synchronous)."""

    def __init__(
        self,
        *,
        api_key: str,
        base_url: str = DEFAULT_BASE_URL,
        timeout: float = DEFAULT_TIMEOUT_SECONDS,
    ) -> None:
        if not api_key:
            raise ValueError(API_KEY_REQUIRED)
        self._api_key = api_key
        self._base_url = base_url.rstrip("/")
        self._timeout = timeout

    def parse(self, file: str | Path | BinaryIO) -> ParseResponse:
        """Extract structured data from a resume."""
        return self._post(PARSE_ENDPOINT, file, ParseResponse)

    def match(
        self,
        file: str | Path | BinaryIO,
        job_description: str,
    ) -> MatchResponse:
        """Match a resume against a job description."""
        return self._post(MATCH_ENDPOINT, file, MatchResponse, job_description=job_description)

    def gaps(
        self,
        file: str | Path | BinaryIO,
        job_description: str,
    ) -> GapsResponse:
        """Analyze skill gaps for a job."""
        return self._post(GAPS_ENDPOINT, file, GapsResponse, job_description=job_description)

    def score(self, file: str | Path | BinaryIO) -> ScoreResponse:
        """Score resume quality and ATS readiness."""
        return self._post(SCORE_ENDPOINT, file, ScoreResponse)

    def _post(
        self,
        endpoint: str,
        file: str | Path | BinaryIO,
        cls: type[T],
        *,
        job_description: str | None = None,
    ) -> T:
        filename, file_obj = _prepare_file(file)
        files = {RESUME_FIELD: (filename, file_obj)}
        data = {}
        if job_description is not None:
            data[JOB_DESCRIPTION_FIELD] = job_description

        url = f"{self._base_url}{endpoint}"
        with httpx.Client(timeout=self._timeout) as client:
            response = client.post(
                url,
                headers={AUTH_HEADER: f"{BEARER_PREFIX} {self._api_key}"},
                files=files,
                data=data,
            )

        body = response.json()
        if response.status_code >= HTTP_ERROR_THRESHOLD:
            raise CheetahResError(
                status_code=response.status_code,
                message=body.get("message", UNKNOWN_ERROR),
                error_type=body.get("error", UNKNOWN_ERROR_TYPE),
            )

        return _to_dataclass(cls, body)


class AsyncCheetahRes:
    """Official Python client for the Cheetah-Res API (asynchronous)."""

    def __init__(
        self,
        *,
        api_key: str,
        base_url: str = DEFAULT_BASE_URL,
        timeout: float = DEFAULT_TIMEOUT_SECONDS,
    ) -> None:
        if not api_key:
            raise ValueError(API_KEY_REQUIRED)
        self._api_key = api_key
        self._base_url = base_url.rstrip("/")
        self._timeout = timeout

    async def parse(self, file: str | Path | BinaryIO) -> ParseResponse:
        """Extract structured data from a resume."""
        return await self._post(PARSE_ENDPOINT, file, ParseResponse)

    async def match(
        self,
        file: str | Path | BinaryIO,
        job_description: str,
    ) -> MatchResponse:
        """Match a resume against a job description."""
        return await self._post(MATCH_ENDPOINT, file, MatchResponse, job_description=job_description)

    async def gaps(
        self,
        file: str | Path | BinaryIO,
        job_description: str,
    ) -> GapsResponse:
        """Analyze skill gaps for a job."""
        return await self._post(GAPS_ENDPOINT, file, GapsResponse, job_description=job_description)

    async def score(self, file: str | Path | BinaryIO) -> ScoreResponse:
        """Score resume quality and ATS readiness."""
        return await self._post(SCORE_ENDPOINT, file, ScoreResponse)

    async def _post(
        self,
        endpoint: str,
        file: str | Path | BinaryIO,
        cls: type[T],
        *,
        job_description: str | None = None,
    ) -> T:
        filename, file_obj = _prepare_file(file)
        files = {RESUME_FIELD: (filename, file_obj)}
        data = {}
        if job_description is not None:
            data[JOB_DESCRIPTION_FIELD] = job_description

        url = f"{self._base_url}{endpoint}"
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            response = await client.post(
                url,
                headers={AUTH_HEADER: f"{BEARER_PREFIX} {self._api_key}"},
                files=files,
                data=data,
            )

        body = response.json()
        if response.status_code >= HTTP_ERROR_THRESHOLD:
            raise CheetahResError(
                status_code=response.status_code,
                message=body.get("message", UNKNOWN_ERROR),
                error_type=body.get("error", UNKNOWN_ERROR_TYPE),
            )

        return _to_dataclass(cls, body)
