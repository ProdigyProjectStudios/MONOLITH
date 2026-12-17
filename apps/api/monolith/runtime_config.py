"""Resolve credentials exclusively inside the API or worker process."""

import os
import stat

from .portable_investigation import InvestigationError

OFFICIAL_BASE_URL = "https://api.openai.com/v1"
# Replit AI Integrations injects a managed OpenAI credential and endpoint into the
# server process. It is used only when no explicit OpenAI credential is configured,
# and the managed key is only ever paired with the managed endpoint.
REPLIT_KEY = "AI_INTEGRATIONS_OPENAI_API_KEY"
REPLIT_BASE_URL = "AI_INTEGRATIONS_OPENAI_BASE_URL"


def _explicit_credential():
    return bool(
        os.getenv("OPENAI_API_KEY_FILE") or os.getenv("OPENAI_API_KEY", "").strip()
    )


def replit_managed():
    return (
        not _explicit_credential()
        and bool(os.getenv(REPLIT_KEY, "").strip())
        and bool(os.getenv(REPLIT_BASE_URL, "").strip())
    )


def openai_base_url():
    if replit_managed():
        return os.getenv(REPLIT_BASE_URL, "").strip()
    return os.getenv("OPENAI_BASE_URL") or OFFICIAL_BASE_URL


def openai_secret():
    path = os.getenv("OPENAI_API_KEY_FILE")
    if path:
        try:
            # Kubernetes projected secrets can be symlinks. Validate the opened object.
            fd = os.open(path, os.O_RDONLY | os.O_NONBLOCK)
            with os.fdopen(fd, "rb") as stream:
                if not stat.S_ISREG(os.fstat(stream.fileno()).st_mode):
                    raise ValueError
                raw = stream.read(8193)
                if len(raw) > 8192:
                    raise ValueError
                value = raw.decode("ascii").strip()
        except (OSError, ValueError):
            raise InvestigationError(
                "The configured OpenAI secret file is invalid or unreadable."
            ) from None
    else:
        value = os.getenv("OPENAI_API_KEY", "").strip()
        if not value and replit_managed():
            value = os.getenv(REPLIT_KEY, "").strip()
        if not value:
            return None
    if not value or len(value) > 8192 or not all(33 <= ord(c) <= 126 for c in value):
        raise InvestigationError("The configured OpenAI credential is invalid.")
    return value


def credential_status():
    source = (
        "file"
        if os.getenv("OPENAI_API_KEY_FILE")
        else "environment"
        if os.getenv("OPENAI_API_KEY")
        else "replit"
        if replit_managed()
        else "none"
    )
    try:
        configured = bool(openai_secret())
    except InvestigationError:
        return {"configured": False, "source": source, "status": "invalid"}
    return {
        "configured": configured,
        "source": source,
        "status": "configured" if configured else "missing",
    }


def model_calls_enabled():
    return os.getenv("MONOLITH_MODEL_CALLS_ENABLED", "0") == "1"


def require_model_calls():
    if not model_calls_enabled():
        raise InvestigationError("Model calls are disabled by the server operator.")


def openai_configured():
    return model_calls_enabled() and credential_status()["configured"]


def provider_warnings():
    """Configuration names only. Never return credentials or custom URLs."""
    issues = []
    if os.getenv("OPENAI_API_KEY_FILE") and os.getenv("OPENAI_API_KEY"):
        issues.append("Mounted credential takes precedence over inline key.")
    if bool(os.getenv(REPLIT_KEY)) != bool(os.getenv(REPLIT_BASE_URL)):
        issues.append("Incomplete Replit credential pair.")
    if _explicit_credential() and (os.getenv(REPLIT_KEY) or os.getenv(REPLIT_BASE_URL)):
        issues.append("Explicit OpenAI configuration overrides Replit.")
    if replit_managed() and os.getenv("OPENAI_BASE_URL"):
        issues.append("Replit uses only its paired endpoint.")
    return issues
