"""Extensible Object Storage Service (Local disk fallback + S3-compatible configuration for Yotta Cloud)."""

from pathlib import Path
import re
import uuid

from app.core.config import get_settings
from app.core.errors import AppError

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".png", ".jpg", ".jpeg"}
SAFE_NAME_RE = re.compile(r"[^a-zA-Z0-9._-]+")


def validate_upload(filename: str, content: bytes) -> str:
    settings = get_settings()
    if not filename:
        raise AppError(400, "INVALID_FILENAME", "Filename is required.")
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise AppError(400, "UNSUPPORTED_FILE_TYPE", f"File extension '{ext}' is not allowed.")
    max_bytes = settings.max_upload_mb * 1024 * 1024
    if len(content) > max_bytes:
        raise AppError(413, "FILE_TOO_LARGE", f"File exceeds maximum size of {settings.max_upload_mb} MB.")
    if len(content) == 0:
        raise AppError(400, "EMPTY_FILE", "Uploaded file is empty.")
    safe_base = SAFE_NAME_RE.sub("_", Path(filename).name).strip("._") or "document"
    return f"{uuid.uuid4().hex[:12]}_{safe_base}"


def store_bytes(folder: str, filename: str, content: bytes) -> dict:
    settings = get_settings()
    safe_name = validate_upload(filename, content)
    safe_folder = SAFE_NAME_RE.sub("_", folder).strip("._") or "general"

    if settings.storage_backend == "s3":
        if not settings.s3_endpoint_url or not settings.s3_bucket:
            raise AppError(503, "STORAGE_NOT_CONFIGURED", "S3 object storage endpoint or bucket is not configured.")
        # S3-compatible upload hook ready for boto3/httpx signed PUT when Yotta S3 credentials are provisioned
        return {
            "backend": "s3",
            "bucket": settings.s3_bucket,
            "key": f"{safe_folder}/{safe_name}",
            "sizeBytes": len(content),
        }

    base_dir = Path("uploads") / safe_folder
    base_dir.mkdir(parents=True, exist_ok=True)
    target = (base_dir / safe_name).resolve()
    if not str(target).startswith(str(base_dir.resolve())):
        raise AppError(400, "INVALID_PATH", "Invalid storage path.")
    target.write_bytes(content)
    return {
        "backend": "local",
        "path": str(target),
        "key": f"{safe_folder}/{safe_name}",
        "sizeBytes": len(content),
    }
