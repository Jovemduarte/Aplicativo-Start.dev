
import hashlib
import os
import secrets
import smtplib
import time
from email.message import EmailMessage
from werkzeug.security import generate_password_hash

from config import DATABASE_URL, DB_PATH
from db import get_connection

TOKEN_TTL_SECONDS = 15 * 60  # 15 minutos


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _connect():
    return get_connection(DB_PATH, DATABASE_URL)


def send_reset_email(to_email: str, reset_link: str) -> None:
    host = (os.getenv("SMTP_HOST") or "").strip()
    port = int((os.getenv("SMTP_PORT") or "587").strip())
    user = (os.getenv("SMTP_USERNAME") or os.getenv("SMTP_USER") or "").strip()
    password = (os.getenv("SMTP_PASSWORD") or "").strip()
    sender = (os.getenv("SMTP_SENDER") or os.getenv("SMTP_FROM") or user).strip()

    if not host or not user or not password:
        print(f"[DEV] Link de recuperação para {to_email}: {reset_link}")
        return

    msg = EmailMessage()
    msg["Subject"] = "Recuperação de palavra-passe"
    msg["From"] = sender
    msg["To"] = to_email
    msg.set_content(
        f"Recebemos um pedido para redefinir a tua palavra-passe.\n\n"
        f"Abre este link (válido por 15 minutos):\n{reset_link}\n\n"
        f"Se não foste tu, ignora este e-mail."
    )

    with smtplib.SMTP(host, port) as server:
        server.starttls()
        server.login(user, password)
        server.send_message(msg)


def request_password_reset(email: str) -> None:
    email = (email or "").strip().lower()
    if not email:
        return

    conn = _connect()
    cur = conn.cursor()

    # Ajusta 'usuarios' e 'email' conforme o teu schema em banco.db
    user = cur.execute(
        "SELECT id, email FROM usuarios WHERE LOWER(email) = ?",
        (email,),
    ).fetchone()

    if not user:
        conn.close()
        return

    raw_token = secrets.token_urlsafe(32)
    token_hash = hash_token(raw_token)
    now = int(time.time())
    expires_at = now + TOKEN_TTL_SECONDS

    # Invalida tokens anteriores ainda não usados deste utilizador
    cur.execute(
        "UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0",
        (user["id"],),
    )

    cur.execute(
        """
        INSERT INTO password_resets (user_id, token_hash, expires_at, used, created_at)
        VALUES (?, ?, ?, 0, ?)
        """,
        (user["id"], token_hash, expires_at, now),
    )
    conn.commit()
    conn.close()

    base_url = os.getenv("APP_BASE_URL", "http://127.0.0.1:5000").rstrip("/")
    reset_link = f"{base_url}/redefinir-senha?token={raw_token}"
    send_reset_email(user["email"], reset_link)


def validate_token(raw_token: str):
    if not raw_token:
        return None

    token_hash = hash_token(raw_token.strip())
    now = int(time.time())

    conn = _connect()
    row = conn.execute(
        """
        SELECT id, user_id, expires_at, used
        FROM password_resets
        WHERE token_hash = ?
        """,
        (token_hash,),
    ).fetchone()
    conn.close()

    if not row or row["used"] == 1 or row["expires_at"] < now:
        return None
    return row


def reset_password(raw_token: str, new_password: str) -> tuple[bool, str]:
    if len(new_password or "") < 8:
        return False, "A nova palavra-passe deve ter pelo menos 8 caracteres."

    token_row = validate_token(raw_token)
    if not token_row:
        return False, "Link inválido ou expirado."

    password_hash = generate_password_hash(new_password)

    conn = _connect()
    cur = conn.cursor()
    try:
        cur.execute("BEGIN")
        updated = cur.execute(
            """
            UPDATE password_resets
            SET used = 1
            WHERE id = ? AND used = 0
            """,
            (token_row["id"],),
        ).rowcount

        if updated != 1:
            conn.rollback()
            return False, "Este link já foi utilizado."

        cur.execute(
            "UPDATE usuarios SET senha = ? WHERE id = ?",
            (password_hash, token_row["user_id"]),
        )
        conn.commit()
        return True, "Palavra-passe atualizada com sucesso."
    except Exception:
        conn.rollback()
        return False, "Erro ao atualizar a palavra-passe."
    finally:
        conn.close()
