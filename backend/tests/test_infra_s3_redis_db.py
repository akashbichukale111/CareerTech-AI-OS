from unittest.mock import MagicMock, patch
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.errors import AppError
from app.core.rate_limit import RateLimitMiddleware, get_redis_health
from app.services import storage_service


def test_production_sqlite_guard():
    prod_sqlite = Settings(environment="production", database_url="sqlite:///./prod.db")
    try:
        prod_sqlite.validate_production_config()
        assert False, "Expected RuntimeError for SQLite in production"
    except RuntimeError as exc:
        assert "PostgreSQL" in str(exc)

    prod_pg = Settings(environment="production", database_url="postgresql+psycopg://user:pass@db:5432/ct")
    prod_pg.validate_production_config()


def test_storage_local_and_mocked_s3_operations():
    # Local round-trip
    saved = storage_service.store_bytes("qa_docs", "hello.txt", b"careertech-test")
    assert saved["backend"] == "local"
    assert storage_service.object_exists(saved["key"]) is True
    assert storage_service.download_bytes(saved["key"]) == b"careertech-test"
    assert storage_service.get_metadata(saved["key"])["sizeBytes"] == 15
    storage_service.delete_object(saved["key"])
    assert storage_service.object_exists(saved["key"]) is False

    # Path traversal check
    try:
        storage_service.download_bytes("../secret.txt")
        assert False, "Expected AppError"
    except AppError as exc:
        assert exc.code == "INVALID_PATH"

    # Mocked S3 round-trip
    mock_client = MagicMock()
    mock_client.get_object.return_value = {"Body": MagicMock(read=lambda: b"%PDF-1.4\ns3")}
    mock_client.head_object.return_value = {"ContentLength": 11, "ContentType": "application/pdf"}
    mock_client.generate_presigned_url.return_value = "https://s3.yotta.example/presigned"

    with patch("app.services.storage_service.get_settings") as ms, patch("boto3.client", return_value=mock_client):
        ms.return_value.storage_backend = "s3"
        ms.return_value.s3_endpoint_url = "https://s3.yotta.example"
        ms.return_value.s3_bucket = "careertech-private"
        ms.return_value.s3_region = "in-west-1"
        ms.return_value.max_upload_mb = 10

        up = storage_service.store_bytes("resumes", "cv.pdf", b"%PDF-1.4\ns3")
        assert up["backend"] == "s3"
        mock_client.put_object.assert_called_once()
        assert storage_service.download_bytes(up["key"]) == b"%PDF-1.4\ns3"
        assert storage_service.object_exists(up["key"]) is True
        assert storage_service.get_metadata(up["key"])["sizeBytes"] == 11
        assert storage_service.generate_signed_url(up["key"], 120) == "https://s3.yotta.example/presigned"
        storage_service.delete_object(up["key"])
        mock_client.delete_object.assert_called_once()


def test_redis_rate_limiting_fallback_and_recovery():
    # Disabled when REDIS_URL unset
    assert get_redis_health()["status"] == "disabled_in_memory_fallback"

    # Shared counter across two workers using mocked Redis
    shared = {"count": 0, "fail": False}

    class FakeRedis:
        def ping(self):
            if shared["fail"]:
                raise TimeoutError("redis timeout")
            return True

        def eval(self, _script, _numkeys, _key, _ttl):
            if shared["fail"]:
                raise TimeoutError("redis timeout")
            shared["count"] += 1
            return shared["count"]

    def make_app():
        a = FastAPI()
        a.add_middleware(RateLimitMiddleware)

        @a.get("/ping")
        def ping():
            return {"ok": True}

        return a

    with patch("app.core.rate_limit.get_settings") as ms, patch("redis.Redis.from_url", return_value=FakeRedis()):
        ms.return_value.redis_url = "redis://localhost:6379/0"
        ms.return_value.rate_limit_requests_per_minute = 2

        c1 = TestClient(make_app())
        c2 = TestClient(make_app())
        assert c1.get("/ping").status_code == 200
        assert c2.get("/ping").status_code == 200
        assert c1.get("/ping").status_code == 429  # Shared limit enforced across c1 & c2

        # Simulate Redis timeout -> graceful fallback to in-memory limiter
        shared["fail"] = True
        assert c1.get("/ping").status_code == 200
        assert get_redis_health()["status"] == "fallback_error"

        # Simulate Redis recovery
        shared["fail"] = False
        shared["count"] = 0
        assert get_redis_health()["status"] == "connected"
        assert c1.get("/ping").status_code == 200
