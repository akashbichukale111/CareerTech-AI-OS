from collections import defaultdict, deque
import time
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

from app.core.config import get_settings


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Distributed Redis rate limiter when REDIS_URL is configured; in-memory sliding-window fallback otherwise."""

    def __init__(self, app) -> None:
        super().__init__(app)
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._redis_client = None
        self._redis_checked = False

    def _get_redis(self):
        if self._redis_checked:
            return self._redis_client
        self._redis_checked = True
        settings = get_settings()
        if not settings.redis_url:
            return None
        try:
            import redis  # type: ignore[import-not-found]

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
                count = r.incr(key)
                if count == 1:
                    r.expire(key, 65)
                if count > limit:
                    return JSONResponse(
                        status_code=429,
                        content={"code": "RATE_LIMITED", "message": "Too many requests. Please slow down."},
                    )
                return await call_next(request)
            except Exception:
                pass  # Fallback safely to in-memory limiter if Redis is temporarily unreachable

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
