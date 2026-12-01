import logging
import smtplib
from email.message import EmailMessage

from .config import settings

log = logging.getLogger("gym.mail")


def send_reset_code(to: str, name: str, code: str, minutes: int) -> bool:
    """Send the reset code by SMTP. Returns False (and logs the code) when SMTP is not configured."""
    if not settings.smtp_host:
        log.warning("SMTP not configured. Password reset code for %s: %s", to, code)
        print(f"[DEV] password reset code for {to}: {code}")
        return False
    msg = EmailMessage()
    msg["Subject"] = "Your password reset code | كود استعادة كلمة المرور"
    msg["From"] = settings.smtp_from or settings.smtp_user
    msg["To"] = to
    hi = name or "there"
    msg.set_content(
        f"Hi {hi},\n\nYour password reset code is: {code}\nIt expires in {minutes} minutes. If you did not ask for it, ignore this email.\n\n"
        f"أهلا {hi}،\n\nكود استعادة كلمة المرور: {code}\nصالح لمدة {minutes} دقيقة. لو انت مطلبتوش تجاهل الرسالة.\n")
    try:
        cls = smtplib.SMTP_SSL if settings.smtp_ssl else smtplib.SMTP
        with cls(settings.smtp_host, settings.smtp_port, timeout=15) as s:
            if not settings.smtp_ssl:
                s.starttls()
            if settings.smtp_user:
                s.login(settings.smtp_user, settings.smtp_password)
            s.send_message(msg)
        return True
    except Exception:
        log.exception("Failed to send reset email")
        return False
