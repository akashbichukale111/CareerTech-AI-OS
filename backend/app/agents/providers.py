"""Extensible AI Provider Registry including Groq, Gemini, OpenAI, and Shakti Studio (disabled until configured)."""

import httpx
from app.core.config import get_settings


def get_provider_health() -> dict:
    s = get_settings()
    shakti_configured = bool(s.shakti_studio_api_url and s.shakti_studio_api_key and s.shakti_studio_model)
    return {
        "activeProvider": s.llm_provider,
        "providers": {
            "groq": {"configured": bool(s.groq_api_key), "model": s.groq_model},
            "gemini": {"configured": bool(s.gemini_api_key), "model": s.gemini_model},
            "openai": {"configured": bool(s.openai_api_key), "model": s.openai_model},
            "shakti_studio": {
                "configured": shakti_configured,
                "status": "ready" if shakti_configured else "disabled_awaiting_yotta_specs",
                "model": s.shakti_studio_model or "unconfigured",
            },
        },
        "fallback": "deterministic_fallback",
    }


def call_shakti_studio(system_msg: str, user_msg: str, timeout_s: float = 20.0) -> str | None:
    """OpenAI-compatible REST adapter for Yotta Shakti Studio; disabled unless URL, key, and model are configured."""
    s = get_settings()
    if not (s.shakti_studio_api_url and s.shakti_studio_api_key and s.shakti_studio_model):
        return None
    endpoint = s.shakti_studio_api_url.rstrip("/")
    if not endpoint.endswith("/chat/completions"):
        endpoint = f"{endpoint}/chat/completions"
    resp = httpx.post(
        endpoint,
        headers={"Authorization": f"Bearer {s.shakti_studio_api_key}"},
        json={
            "model": s.shakti_studio_model,
            "messages": [
                {"role": "system", "content": system_msg},
                {"role": "user", "content": user_msg},
            ],
            "temperature": 0.3,
            "max_tokens": 900,
        },
        timeout=timeout_s,
    )
    resp.raise_for_status()
    return resp.json()["choices"][0]["message"]["content"].strip()
