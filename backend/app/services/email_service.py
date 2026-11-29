from email.message import EmailMessage
import smtplib

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.logging import get_logger

logger = get_logger(__name__)


def send_otp_email(to_email: str, code: str, purpose: str, full_name: str | None = None) -> tuple[str, str | None]:
    """
    Send a 6-digit verification OTP via configured SMTP, or use explicit development preview mode
    when SMTP_HOST is not configured in non-production environments.
    Returns (delivery_mode, dev_otp_preview).
    """
    settings = get_settings()
    subject = f"CareerTech AI OS — Your {'Sign-Up' if purpose == 'signup' else 'Sign-In'} Verification Code"
    greeting = f"Hi {full_name}," if full_name else "Hello,"
    body = (
        f"{greeting}\n\n"
        f"Your 6-digit CareerTech AI OS verification code is: {code}\n\n"
        f"This code expires in {settings.otp_expire_minutes} minutes. "
        f"Never share this code with anyone.\n\n"
        f"If you did not request this code, you can safely ignore this email."
    )

    if settings.smtp_host:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from
        msg["To"] = to_email
        msg.set_content(body)
        try:
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
                if settings.smtp_use_tls:
                    server.starttls()
                if settings.smtp_user and settings.smtp_password:
                    server.login(settings.smtp_user, settings.smtp_password)
                server.send_message(msg)
            logger.info("otp_email_sent_smtp", to_email=to_email, purpose=purpose)
            return "smtp", None
        except Exception as exc:
            logger.error("otp_email_smtp_failed", error=str(exc), to_email=to_email)
            raise AppError(502, "EMAIL_DELIVERY_FAILED", "Could not send verification email. Please try again.")

    if settings.environment.lower() == "production":
        raise AppError(500, "SMTP_NOT_CONFIGURED", "Email delivery provider is not configured in production.")

    logger.info("otp_email_dev_preview_mode", to_email=to_email, purpose=purpose)
    print(f"\n[CAREERTECH DEV EMAIL] To: {to_email} | Purpose: {purpose} | OTP: {code}\n", flush=True)
    return "development_preview", code
