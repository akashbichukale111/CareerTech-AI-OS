"""Extensible Object Storage Service (Local disk + boto3 S3-compatible storage for Yotta Cloud)."""

from pathlib import Path
import re
import uuid

from app.core.config import get_settings
from app.core.errors import AppError

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".png", ".jpg", ".jpeg"}
CONTENT_TYPES = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".txt": "text/plain; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
}
SAFE_NAME_RE = re.compile(r"[^a-zA-Z0-9._-]+")


def validate_upload(filename: str, content: bytes) -> tuple[str, str]:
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
    return f"{uuid.uuid4().hex[:12]}_{safe_base}", CONTENT_TYPES.get(ext, "application/octet-stream")


def _safe_key(key: str) -> str:
    cleaned = key.replace("\\", "/").lstrip("/")
    if ".." in cleaned.split("/") or not cleaned:
        raise AppError(400, "INVALID_PATH", "Invalid storage key.")
    return cleaned


def _s3_client():
    import boto3

    s = get_settings()
    if not s.s3_endpoint_url or not s.s3_bucket:
        raise AppError(503, "STORAGE_NOT_CONFIGURED", "S3 object storage endpoint or bucket is not configured.")
    return boto3.client("s3", endpoint_url=s.s3_endpoint_url, region_name=s.s3_region), s.s3_bucket


def store_bytes(folder: str, filename: str, content: bytes) -> dict:
    settings = get_settings()
    safe_name, content_type = validate_upload(filename, content)
    safe_folder = SAFE_NAME_RE.sub("_", folder).strip("._") or "general"
    key = f"{safe_folder}/{safe_name}"

    if settings.storage_backend == "s3":
        client, bucket = _s3_client()
        client.put_object(Bucket=bucket, Key=key, Body=content, ContentType=content_type, ACL="private")
        return {"backend": "s3", "bucket": bucket, "key": key, "contentType": content_type, "sizeBytes": len(content)}

    base_dir = Path("uploads").resolve()
    target = (base_dir / key).resolve()
    if not str(target).startswith(str(base_dir)):
        raise AppError(400, "INVALID_PATH", "Invalid storage path.")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(content)
    return {"backend": "local", "path": str(target), "key": key, "contentType": content_type, "sizeBytes": len(content)}


def download_bytes(key: str) -> bytes:
    s = get_settings()
    cleaned = _safe_key(key)
    if s.storage_backend == "s3":
        client, bucket = _s3_client()
        obj = client.get_object(Bucket=bucket, Key=cleaned)
        return obj["Body"].read()
    base_dir = Path("uploads").resolve()
    target = (base_dir / cleaned).resolve()
    if not str(target).startswith(str(base_dir)) or not target.exists():
        raise AppError(404, "FILE_NOT_FOUND", "Stored file not found.")
    return target.read_bytes()


def delete_object(key: str) -> None:
    s = get_settings()
    cleaned = _safe_key(key)
    if s.storage_backend == "s3":
        client, bucket = _s3_client()
        client.delete_object(Bucket=bucket, Key=cleaned)
        return
    base_dir = Path("uploads").resolve()
    target = (base_dir / cleaned).resolve()
    if str(target).startswith(str(base_dir)) and target.exists():
        target.unlink()


def object_exists(key: str) -> bool:
    s = get_settings()
    cleaned = _safe_key(key)
    if s.storage_backend == "s3":
        client, bucket = _s3_client()
        try:
            client.head_object(Bucket=bucket, Key=cleaned)
            return True
        except Exception:
            return False
    base_dir = Path("uploads").resolve()
    target = (base_dir / cleaned).resolve()
    return str(target).startswith(str(base_dir)) and target.is_file()


def get_metadata(key: str) -> dict:
    s = get_settings()
    cleaned = _safe_key(key)
    if s.storage_backend == "s3":
        client, bucket = _s3_client()
        meta = client.head_object(Bucket=bucket, Key=cleaned)
        return {"backend": "s3", "key": cleaned, "sizeBytes": meta.get("ContentLength", 0), "contentType": meta.get("ContentType")}
    base_dir = Path("uploads").resolve()
    target = (base_dir / cleaned).resolve()
    if not str(target).startswith(str(base_dir)) or not target.is_file():
        raise AppError(404, "FILE_NOT_FOUND", "Stored file not found.")
    return {"backend": "local", "key": cleaned, "sizeBytes": target.stat().st_size}


def generate_signed_url(key: str, expires_seconds: int = 300) -> str:
    s = get_settings()
    cleaned = _safe_key(key)
    if s.storage_backend == "s3":
        client, bucket = _s3_client()
        return client.generate_presigned_url(
            "get_object", Params={"Bucket": bucket, "Key": cleaned}, ExpiresIn=expires_seconds
        )
    return f"/api/v1/storage/local/{cleaned}"
