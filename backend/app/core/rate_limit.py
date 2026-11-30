from collections import defaultdict, deque
import time
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

from app.core.config import get_settings

_RATE_LIMIT_LUA = """
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return current
"""


def get_redis_health() -> dict:
    settings = get_settings()
    if not settings.redis_url:
        return {"configured": False, "status": "disabled_in_memory_fallback"}
    try:
        import redis

        client = redis.Redis.from_url(settings.redis_url, decode_responses=True, socket_timeout=1.0)
        pong = client.ping()
        return {"configured": True, "status": "connected" if pong else "unreachable"}
    except Exception as exc:
        return {"configured": True, "status": "fallback_error", "detail": type(exc).__name__}


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Atomic Redis Lua-script rate limiter when REDIS_URL is configured; in-memory sliding-window fallback otherwise."""

    def __init__(self, app) -> None:
        super().__init__(app)
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._redis_client = None

    def _get_redis(self):
        settings = get_settings()
        if not settings.redis_url:
            return None
        if self._redis_client is None:
            try:
                import redis

                self._redis_client = redis.Redis.from_url(settings.redis_url, decode_responses=True, socket_timeout=1.0)
            except Exception:
                self._redis_client = None
        return self._redis_client

    async def dispatch(self, request: Request, call_next):
        settings = get_settings()
        limit = settings.rate_limit_requests_per_minute
        if limit <= 0 or request.url.path in ("/health", "/docs", "/openapi.json"):
            return await call_next(request)

        client_ip = request.client.host if request.client else "unknown"
        r = self._get_redis()
        if r is not None:
            try:
                key = f"rl:{client_ip}:{int(time.time() // 60)}"
                count = int(r.eval(_RATE_LIMIT_LUA, 1, key, 65))
                if count > limit:
                    return JSONResponse(
                        status_code=429,
                        content={"code": "RATE_LIMITED", "message": "Too many requests. Please slow down."},
                    )
                return await call_next(request)
            except Exception:
                self._redis_client = None  # Allow clean reconnect on next request

        now = time.monotonic()
        window_start = now - 60.0
        bucket = self._buckets[client_ip]
        while bucket and bucket[0] < window_start:
            bucket.popleft()
        if len(bucket) >= limit:
            return JSONResponse(
                status_code=429,
                content={"code": "RATE_LIMITED", "message": "Too many requests. Please slow down."},
            )
        bucket.append(now)
        return await call_next(request)
