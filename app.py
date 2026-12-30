import os
import hashlib
import hmac
import smtplib
import secrets
import ssl
import sqlite3
import json
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from dotenv import load_dotenv
from flask import Flask, abort, flash, jsonify, make_response, redirect, render_template, request, send_from_directory, session, url_for
from werkzeug.exceptions import BadRequest
from werkzeug.security import check_password_hash, generate_password_hash

from db import get_connection, init_postgres_schema, is_postgres_url
from supabase_client import (
    check_supabase_connection,
    sync_gamification_to_supabase,
    sync_login_to_supabase,
    sync_user_to_supabase,
)


load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))



app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET_KEY") or secrets.token_hex(32)
app.permanent_session_lifetime = timedelta(days=7)

DB_PATH = os.getenv("DATABASE_PATH", "banco.db")




def get_db():
    """Abre conexão PostgreSQL (via DATABASE_URL) ou fallback SQLite local."""
    return get_connection(DB_PATH)


def should_mirror_to_supabase() -> bool:
    """Espelha via SDK apenas quando o banco principal não é PostgreSQL direto."""
    return not app.config.get("TESTING") and not is_postgres_url(os.getenv("DATABASE_URL"))


def init_db():
    """Cria e atualiza as tabelas necessárias no banco de dados."""
    conn = get_db()
    if getattr(conn, "is_postgres", False):
        init_postgres_schema(conn)
        conn.close()
        return

    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            senha TEXT NOT NULL,
            provedor TEXT DEFAULT 'local',
            nivel_programacao TEXT DEFAULT NULL,
            data_cadastro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS historico_login (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            usuario_id INTEGER NOT NULL,
            metodo TEXT DEFAULT 'local',
            data_login TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(usuario_id) REFERENCES usuarios(id)
        )
    """)

    cursor.executescript("""
        CREATE TABLE IF NOT EXISTS projetos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            titulo TEXT NOT NULL CHECK(length(trim(titulo)) BETWEEN 2 AND 80),
            descricao TEXT NOT NULL CHECK(length(trim(descricao)) BETWEEN 2 AND 1000),
            tecnologias TEXT NOT NULL DEFAULT '',
            url TEXT NOT NULL DEFAULT '',
            publico INTEGER NOT NULL DEFAULT 0 CHECK(publico IN (0, 1)),
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS publicacoes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            texto TEXT NOT NULL CHECK(length(trim(texto)) BETWEEN 1 AND 1000),
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS curtidas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            publicacao_id INTEGER NOT NULL REFERENCES publicacoes(id) ON DELETE CASCADE,
            usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(publicacao_id, usuario_id)
        );

        CREATE TABLE IF NOT EXISTS comentarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            publicacao_id INTEGER NOT NULL REFERENCES publicacoes(id) ON DELETE CASCADE,
            usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            texto TEXT NOT NULL CHECK(length(trim(texto)) BETWEEN 1 AND 500),
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS seguidores (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            seguidor_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            seguido_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CHECK(seguidor_id != seguido_id),
            UNIQUE(seguidor_id, seguido_id)
        );

        CREATE TABLE IF NOT EXISTS amizades (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            solicitante_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            destinatario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted')),
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CHECK(solicitante_id != destinatario_id),
            UNIQUE(solicitante_id, destinatario_id)
        );

        CREATE TABLE IF NOT EXISTS grupos_estudo (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            criador_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            nome TEXT NOT NULL CHECK(length(trim(nome)) BETWEEN 3 AND 80),
            descricao TEXT NOT NULL CHECK(length(trim(descricao)) BETWEEN 2 AND 500),
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS membros_grupo (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            grupo_id INTEGER NOT NULL REFERENCES grupos_estudo(id) ON DELETE CASCADE,
            usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            papel TEXT NOT NULL DEFAULT 'membro' CHECK(papel IN ('organizador', 'membro')),
            entrou_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(grupo_id, usuario_id)
        );

        CREATE TABLE IF NOT EXISTS progresso_gamificacao (
            usuario_id INTEGER PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
            xp INTEGER NOT NULL DEFAULT 0 CHECK(xp BETWEEN 0 AND 1000000),
            licoes_concluidas INTEGER NOT NULL DEFAULT 0 CHECK(licoes_concluidas BETWEEN 0 AND 10000),
            sequencia INTEGER NOT NULL DEFAULT 0 CHECK(sequencia BETWEEN 0 AND 3650),
            ranking_opt_in INTEGER NOT NULL DEFAULT 0 CHECK(ranking_opt_in IN (0, 1)),
            atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS redefinicoes_senha (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            token_hash TEXT NOT NULL UNIQUE,
            expira_em TEXT NOT NULL,
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS cadastros_pendentes (
            email TEXT PRIMARY KEY,
            nome TEXT NOT NULL,
            senha TEXT NOT NULL,
            codigo_hash TEXT NOT NULL,
            tentativas INTEGER NOT NULL DEFAULT 0,
            expira_em TEXT NOT NULL,
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS comentarios_licao (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            lesson_id TEXT NOT NULL,
            usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            texto TEXT NOT NULL CHECK(length(trim(texto)) BETWEEN 1 AND 500),
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX IF NOT EXISTS idx_projetos_publicos ON projetos(publico, criado_em DESC);
        CREATE INDEX IF NOT EXISTS idx_publicacoes_recent ON publicacoes(criado_em DESC);
        CREATE INDEX IF NOT EXISTS idx_comentarios_publicacao ON comentarios(publicacao_id, id DESC);
        CREATE INDEX IF NOT EXISTS idx_comentarios_licao ON comentarios_licao(lesson_id, id DESC);
        CREATE INDEX IF NOT EXISTS idx_amizades_destinatario ON amizades(destinatario_id, status);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_amizades_pair
            ON amizades(min(solicitante_id, destinatario_id), max(solicitante_id, destinatario_id));
        CREATE INDEX IF NOT EXISTS idx_membros_grupo ON membros_grupo(grupo_id);
    """)

    for stmt in (
        "ALTER TABLE usuarios ADD COLUMN provedor TEXT DEFAULT 'local'",
        "ALTER TABLE usuarios ADD COLUMN nivel_programacao TEXT DEFAULT NULL",
        "ALTER TABLE usuarios ADD COLUMN bio TEXT DEFAULT ''",
        "ALTER TABLE usuarios ADD COLUMN github_url TEXT DEFAULT ''",
        "ALTER TABLE usuarios ADD COLUMN instagram_url TEXT DEFAULT ''",
        "ALTER TABLE historico_login ADD COLUMN metodo TEXT DEFAULT 'local'",
    ):
        try:
            cursor.execute(stmt)
        except sqlite3.OperationalError as error:
            if "duplicate column name" not in str(error).lower():
                conn.close()
                raise

    conn.commit()
    conn.close()


def verify_and_upgrade_password(usuario, senha_digitada: str, conn) -> bool:
    """Valida a senha com hash e migra senhas antigas em texto puro automaticamente."""
    stored = usuario["senha"] or ""
    if not stored or not senha_digitada:
        return False
    if stored.startswith(("scrypt:", "pbkdf2:")):
        return check_password_hash(stored, senha_digitada)

    if stored == senha_digitada:
        conn.execute(
            "UPDATE usuarios SET senha = ? WHERE id = ?",
            (generate_password_hash(senha_digitada), usuario["id"]),
        )
        return True
    return False


def format_timestamp(ts) -> str:
    """Converte timestamp UTC (PostgreSQL ou SQLite) para formato legível DD/MM/AAAA HH:MM."""
    if not ts:
        return "—"
    if isinstance(ts, datetime):
        return ts.strftime("%d/%m/%Y às %H:%M")
    try:
        dt = datetime.strptime(str(ts), "%Y-%m-%d %H:%M:%S")
        return dt.strftime("%d/%m/%Y às %H:%M")
    except ValueError:
        return str(ts)


def get_csrf_token() -> str:
    if "_csrf_token" not in session:
        session["_csrf_token"] = secrets.token_urlsafe(32)  
    return session["_csrf_token"]

def valid_csrf_token() -> bool:
    expected = session.get("_csrf_token", "")
    submitted = request.form.get("csrf_token", "")
    return bool(expected) and secrets.compare_digest(expected, submitted)


def smtp_settings() -> tuple[str, int, str, str, str]:
    script_url = (os.getenv("GOOGLE_SCRIPT_URL") or "").strip()
    script_key = (os.getenv("GOOGLE_SCRIPT_KEY") or "").strip()
    if script_url and script_key:
        parsed_script = urlparse(script_url)
        if parsed_script.scheme != "https" or not parsed_script.netloc:
            raise RuntimeError("GOOGLE_SCRIPT_URL precisa ser uma URL HTTPS válida.")
        script_sender = (
            os.getenv("EMAIL_SENDER")
            or os.getenv("SMTP_SENDER")
            or os.getenv("SMTP_USER")
            or "noreply@startdev.local"
        ).strip()
        return script_url, 443, "google_script", script_key, script_sender

    api_key = (os.getenv("BREVO_API_KEY") or "").strip()
    brevo_sender = (os.getenv("EMAIL_SENDER") or os.getenv("SMTP_SENDER") or "").strip()
    if api_key and brevo_sender:
        return "api.brevo.com", 443, "brevo", api_key, brevo_sender

    smtp_host = (os.getenv("SMTP_HOST") or "").strip()
    smtp_username = (os.getenv("SMTP_USERNAME") or os.getenv("SMTP_USER") or "").strip()
    smtp_password = (os.getenv("SMTP_PASSWORD") or "").strip()
    smtp_sender = (os.getenv("SMTP_SENDER") or os.getenv("SMTP_FROM") or os.getenv("EMAIL_SENDER") or smtp_username).strip()
    try:
        smtp_port = int((os.getenv("SMTP_PORT") or "587").strip())
    except ValueError as error:
        raise RuntimeError("SMTP_PORT precisa ser um número válido.") from error

    if all((smtp_host, smtp_username, smtp_password, smtp_sender)) and 1 <= smtp_port <= 65535:
        return smtp_host, smtp_port, smtp_username, smtp_password, smtp_sender

    raise RuntimeError(
        "Configure GOOGLE_SCRIPT_URL e GOOGLE_SCRIPT_KEY, BREVO_API_KEY e EMAIL_SENDER, ou SMTP_HOST, SMTP_PORT, SMTP_USER e SMTP_PASSWORD."
    )


def password_reset_settings() -> tuple[str, str, int, str, str, str]:
    public_url = (os.getenv("PUBLIC_APP_URL") or "").rstrip("/")
    parsed_url = urlparse(public_url)
    local = parsed_url.hostname in {"127.0.0.1", "localhost"}
    if not parsed_url.netloc or (parsed_url.scheme != "https" and not local):
        raise RuntimeError("Configure PUBLIC_APP_URL com o endereço HTTPS público do app.")
    return (public_url, *smtp_settings())


def send_email_message(message: EmailMessage, settings: tuple[str, int, str, str, str]) -> None:
    smtp_host, smtp_port, smtp_username, smtp_password, _ = settings
    if smtp_username == "google_script":
        payload = json.dumps({
            "chave": smtp_password,
            "para": str(message["To"]),
            "assunto": str(message["Subject"]),
            "texto": message.get_content(),
        }).encode("utf-8")
        req = Request(
            smtp_host,
            data=payload,
            headers={"Content-Type": "application/json", "Accept": "text/plain"},
            method="POST",
        )
        try:
            with urlopen(req, timeout=20) as resposta:
                body = resposta.read().decode("utf-8", errors="replace").strip()
        except HTTPError as error:
            body = error.read().decode("utf-8", errors="replace")
            app.logger.error("Google Apps Script recusou o envio (%s): %s", error.code, body)
            raise
        if body.lower() != "ok":
            app.logger.error("Google Apps Script retornou resposta inesperada: %s", body)
            raise OSError(f"Google Apps Script recusou o envio: {body}")
        return

    if smtp_host == "api.brevo.com" and smtp_username == "brevo":
        payload = json.dumps({
            "sender": {"name": "Start.dev", "email": str(message["From"])},
            "to": [{"email": str(message["To"])}],
            "subject": str(message["Subject"]),
            "textContent": message.get_content(),
        }).encode("utf-8")
        req = Request(
            "https://api.brevo.com/v3/smtp/email",
            data=payload,
            headers={
                "api-key": smtp_password,
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            method="POST",
        )
        try:
            with urlopen(req, timeout=15) as resposta:
                resposta.read()
        except HTTPError as error:
            body = error.read().decode("utf-8", errors="replace")
            app.logger.error("Brevo recusou o envio (%s): %s", error.code, body)
            raise
        return

    context = ssl.create_default_context()
    if smtp_port == 465:
        with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15, context=context) as server:
            server.login(smtp_username, smtp_password)
            server.send_message(message)
        return

    with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
        server.starttls(context=context)
        server.login(smtp_username, smtp_password)
        server.send_message(message)



def send_password_reset_email(
    recipient: str,
    reset_url: str,
    settings: tuple[str, str, int, str, str, str],
) -> None:
    message = EmailMessage()
    message["Subject"] = "Redefinição de senha do Start.dev"
    message["From"] = settings[5]
    message["To"] = recipient
    message.set_content(
        "Recebemos um pedido para redefinir sua senha do Start.dev.\n\n"
        f"Use este link nos próximos 30 minutos: {reset_url}\n\n"
        "Se você não pediu a redefinição, ignore esta mensagem."
    )
    send_email_message(message, settings[1:])


def send_registration_code_email(
    recipient: str,
    code: str,
    settings: tuple[str, int, str, str, str],
) -> None:
    message = EmailMessage()
    message["Subject"] = "Código de confirmação do Start.dev"
    message["From"] = settings[4]
    message["To"] = recipient
    message.set_content(
        "Use este código para confirmar seu cadastro no Start.dev:\n\n"
        f"{code}\n\n"
        "O código expira em 15 minutos. Se você não iniciou este cadastro, ignore esta mensagem."
    )
    send_email_message(message, settings)


def registration_code_hash(email: str, code: str) -> str:
    value = f"{email}:{code}".encode("utf-8")
    return hmac.new(app.secret_key.encode("utf-8"), value, hashlib.sha256).hexdigest()


def registration_input_error(nome: str, email: str, senha: str, confirmar_senha: str) -> str:
    local, sep, domain = email.partition("@")
    if (
        not email
        or not sep
        or not local
        or "." not in domain
        or domain.startswith(".")
        or domain.endswith(".")
        or any(character.isspace() or character in "\r\n" for character in email)
    ):
        return "Informe um e-mail válido."
    if len(nome) < 2:
        return "Informe seu nome completo."
    if len(senha) < 8:
        return "A senha deve ter pelo menos 8 caracteres."
    if senha != confirmar_senha:
        return "As senhas não coincidem."
    return ""


def smtp_uses_placeholders(settings: tuple[str, int, str, str, str]) -> bool:
    _, _, smtp_username, smtp_password, _ = settings
    return (
        smtp_username.lower() in {"seuemail@gmail.com", "seu_email@gmail.com"}
        or smtp_password in {"senha_de_app_do_google", "sua_senha_de_app"}
    )


def create_pending_registration(nome: str, email: str, senha: str) -> tuple[bool, str, int]:
    conn = get_db()
    conn.execute("BEGIN IMMEDIATE")
    if conn.execute("SELECT id FROM usuarios WHERE lower(email) = ?", (email,)).fetchone():
        conn.close()
        return False, "Este e-mail já está cadastrado.", 409
    conn.close()

    try:
        settings = smtp_settings()
    except RuntimeError as error:
        app.logger.error("Cadastro por e-mail não configurado: %s", error)
        return (
            False,
            "O cadastro por e-mail está temporariamente indisponível. Tente novamente mais tarde.",
            503,
        )

    codigo = f"{secrets.randbelow(1_000_000):06d}"
    codigo_hash = registration_code_hash(email, codigo)
    expira_em = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
    conn = get_db()
    conn.execute("BEGIN IMMEDIATE")
    if conn.execute("SELECT id FROM usuarios WHERE lower(email) = ?", (email,)).fetchone():
        conn.close()
        return False, "Este e-mail já está cadastrado.", 409
    conn.execute(
        "DELETE FROM cadastros_pendentes WHERE expira_em <= ?",
        (datetime.now(timezone.utc).isoformat(),),
    )
    conn.execute(
        """
        INSERT OR REPLACE INTO cadastros_pendentes
            (email, nome, senha, codigo_hash, tentativas, expira_em)
        VALUES (?, ?, ?, ?, 0, ?)
        """,
        (email, nome, generate_password_hash(senha), codigo_hash, expira_em),
    )
    conn.commit()
    conn.close()

    using_http_provider = settings[2] in {"brevo", "google_script"}
    dev_show_code = (
        not using_http_provider
        and not app.config.get("TESTING")
        and (os.getenv("DEV_SHOW_VERIFICATION_CODE") or "").strip().lower() in {"1", "true", "yes"}
    )
    if smtp_uses_placeholders(settings) or dev_show_code:
        app.logger.warning("[DEV] Modo local ativo. Código de confirmação para %s: %s", email, codigo)
        session["cadastro_pendente_dev_codigo"] = codigo
        return True, "", 202

    session.pop("cadastro_pendente_dev_codigo", None)
    try:
        send_registration_code_email(email, codigo, settings)
    except (OSError, smtplib.SMTPException, HTTPError, URLError):
        app.logger.exception("Falha ao enviar código de confirmação de cadastro.")
        conn = get_db()
        conn.execute(
            "DELETE FROM cadastros_pendentes WHERE email = ? AND codigo_hash = ?",
            (email, codigo_hash),
        )
        conn.commit()
        conn.close()
        return (
            False,
            "Não foi possível enviar o código agora. Confira o e-mail e tente novamente mais tarde.",
            503,
        )

    return True, "", 202


def verify_registration_code(email: str, code: str) -> tuple[bool, str, bool, int]:
    conn = get_db()
    conn.execute("BEGIN IMMEDIATE")
    pending = conn.execute(
        "SELECT * FROM cadastros_pendentes WHERE email = ?",
        (email,),
    ).fetchone()
    if not pending:
        conn.close()
        return False, "Não há confirmação pendente para este e-mail.", False, 404

    if datetime.fromisoformat(pending["expira_em"]) <= datetime.now(timezone.utc):
        conn.execute("DELETE FROM cadastros_pendentes WHERE email = ?", (email,))
        conn.commit()
        conn.close()
        return False, "O código expirou. Faça seu cadastro novamente para receber outro.", False, 400

    code_is_valid = (
        len(code) == 6
        and all("0" <= character <= "9" for character in code)
        and secrets.compare_digest(pending["codigo_hash"], registration_code_hash(email, code))
    )
    if not code_is_valid:
        attempts = pending["tentativas"] + 1
        if attempts >= 5:
            conn.execute("DELETE FROM cadastros_pendentes WHERE email = ?", (email,))
            conn.commit()
            conn.close()
            return (
                False,
                "Limite de tentativas atingido. Faça seu cadastro novamente para receber outro código.",
                False,
                429,
            )

        conn.execute(
            "UPDATE cadastros_pendentes SET tentativas = ? WHERE email = ?",
            (attempts, email),
        )
        conn.commit()
        conn.close()
        return False, "O código informado está incorreto.", True, 400

    if conn.execute("SELECT id FROM usuarios WHERE lower(email) = ?", (email,)).fetchone():
        conn.execute("DELETE FROM cadastros_pendentes WHERE email = ?", (email,))
        conn.commit()
        conn.close()
        return False, "Este e-mail já está cadastrado. Faça login para acessar sua conta.", False, 409

    conn.execute(
        """
        INSERT INTO usuarios (nome, email, senha, provedor)
        VALUES (?, ?, ?, ?)
        """,
        (pending["nome"], email, pending["senha"], "local"),
    )
    conn.execute("DELETE FROM cadastros_pendentes WHERE email = ?", (email,))
    conn.commit()
    conn.close()
    if should_mirror_to_supabase():
        sync_user_to_supabase(
            nome=pending["nome"],
            email=email,
            senha=pending["senha"],
            provedor="local",
        )
    return True, "E-mail confirmado! Conta criada com sucesso.", False, 201


def password_reset_token_row(token: str, conn):
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    row = conn.execute(
        """
        SELECT r.id, r.usuario_id, r.expira_em, u.email
        FROM redefinicoes_senha r
        JOIN usuarios u ON u.id = r.usuario_id
        WHERE r.token_hash = ?
        """,
        (token_hash,),
    ).fetchone()
    if not row:
        return None
    if datetime.fromisoformat(row["expira_em"]) <= datetime.now(timezone.utc):
        conn.execute("DELETE FROM redefinicoes_senha WHERE id = ?", (row["id"],))
        conn.commit()
        return None
    return row


init_db()


tentativas_login = {}


@app.route("/", methods=["GET", "POST"])
@app.route("/login", methods=["GET", "POST"])
def login():
    if "usuario_id" in session:
        return redirect(url_for("tela_app"))

    if request.method == "POST":
        email = (request.form.get("usuario") or "").strip().lower()
        senha = request.form.get("senha") or ""
        lembrar = request.form.get("lembrar") == "on"

        chave = (request.remote_addr, email)
        agora = datetime.now(timezone.utc)
        erros = [t for t in tentativas_login.get(chave, []) if agora - t < timedelta(minutes=15)]

        if len(erros) >= 5:
            return render_template(
                "login.html",
                erro="Muitas tentativas. Aguarde 15 minutos e tente novamente.",
                email_digitado=email,
            ), 429

        conn = get_db()
        usuario = conn.execute("SELECT * FROM usuarios WHERE lower(email) = ?", (email,)).fetchone()

        if usuario and verify_and_upgrade_password(usuario, senha, conn):
            tentativas_login.pop(chave, None)
            conn.execute(
                "INSERT INTO historico_login (usuario_id, metodo) VALUES (?, ?)",
                (usuario["id"], "E-mail e Senha"),
            )
            conn.commit()
            conn.close()

            session.clear()
            session.permanent = lembrar
            session["usuario_id"] = usuario["id"]
            session["usuario_nome"] = usuario["nome"]
            session["usuario_email"] = usuario["email"]

            if should_mirror_to_supabase():
                sync_login_to_supabase(usuario["email"], "E-mail e Senha")

            if not usuario["nivel_programacao"]:
                return redirect(url_for("onboarding"))

            return redirect(url_for("tela_app"))

        conn.close()
        tentativas_login[chave] = erros + [agora]
        return render_template(
            "login.html",
            erro="E-mail ou senha incorretos. Verifique seus dados e tente novamente.",
            email_digitado=email,
        )

    return render_template("login.html")


@app.route("/cadastro", methods=["GET", "POST"])
def cadastro():
    if "usuario_id" in session:
        return redirect(url_for("tela_app"))

    if request.method == "POST":
        nome = (request.form.get("nome") or "").strip()
        email = (request.form.get("email") or "").strip().lower()
        senha = request.form.get("senha") or ""
        confirmar_senha = request.form.get("confirmar_senha") or ""

        erro = registration_input_error(nome, email, senha, confirmar_senha)
        if erro:
            return render_template(
                "cadastro.html",
                erro=erro,
                nome_digitado=nome,
                email_digitado=email,
            ), 400

        criado, erro, status = create_pending_registration(nome, email, senha)
        if not criado:
            return render_template(
                "cadastro.html",
                erro=erro,
                nome_digitado=nome,
                email_digitado=email,
            ), status

        session["cadastro_pendente_email"] = email
        return redirect(url_for("verificar_email"))

    return render_template("cadastro.html")


@app.route("/api/cadastro", methods=["POST"])
def api_cadastro():
    if not request.is_json:
        return jsonify(error="Envie os dados do cadastro como JSON."), 400
    try:
        data = request.get_json()
    except BadRequest:
        return jsonify(error="O JSON do cadastro é inválido."), 400
    if not isinstance(data, dict):
        return jsonify(error="Os dados do cadastro são inválidos."), 400

    nome = data.get("nome")
    email = data.get("email")
    senha = data.get("senha")
    confirmar_senha = data.get("confirmar_senha")
    if (
        not isinstance(nome, str)
        or not isinstance(email, str)
        or not isinstance(senha, str)
        or not isinstance(confirmar_senha, str)
    ):
        return jsonify(error="Os dados do cadastro são inválidos."), 400
    nome = nome.strip()
    email = email.strip().lower()

    erro = registration_input_error(nome, email, senha, confirmar_senha)
    if erro:
        return jsonify(error=erro), 400

    criado, erro, status = create_pending_registration(nome, email, senha)
    if not criado:
        return jsonify(error=erro), status
    return jsonify(message="Código de confirmação enviado.", email=email), status


@app.route("/api/verificar-email", methods=["POST"])
def api_verificar_email():
    if not request.is_json:
        return jsonify(error="Envie os dados de confirmação como JSON."), 400
    try:
        data = request.get_json()
    except BadRequest:
        return jsonify(error="O JSON de confirmação é inválido."), 400
    if not isinstance(data, dict):
        return jsonify(error="Os dados de confirmação são inválidos."), 400

    email = data.get("email")
    codigo = data.get("codigo")
    if not isinstance(email, str) or not isinstance(codigo, str):
        return jsonify(error="Os dados de confirmação são inválidos."), 400
    email = email.strip().lower()
    codigo = codigo.strip()
    if not email or "@" not in email or any(character in email for character in "\r\n"):
        return jsonify(error="Informe um e-mail válido."), 400

    confirmado, erro, _, status = verify_registration_code(email, codigo)
    if not confirmado:
        return jsonify(error=erro), status
    return jsonify(message=erro), status


@app.route("/verificar-email", methods=["GET", "POST"])
def verificar_email():
    email = session.get("cadastro_pendente_email")
    if not email:
        return redirect(url_for("cadastro"))

    csrf_token = get_csrf_token()
    dev_codigo = session.get("cadastro_pendente_dev_codigo")
    if request.method == "POST":
        if not valid_csrf_token():
            return render_template(
                "verificar_email.html",
                erro="Sua sessão expirou. Atualize a página e tente novamente.",
                email=email,
                csrf_token=csrf_token,
                dev_codigo=dev_codigo,
            ), 400

        codigo = (request.form.get("codigo") or "").strip()
        confirmado, erro, pode_tentar_novamente, status = verify_registration_code(email, codigo)
        if not confirmado and pode_tentar_novamente:
            return render_template(
                "verificar_email.html",
                erro=erro,
                email=email,
                csrf_token=csrf_token,
                dev_codigo=dev_codigo,
            ), status

        if not confirmado:
            session.pop("cadastro_pendente_email", None)
            session.pop("cadastro_pendente_dev_codigo", None)
            if status == 409:
                return render_template(
                    "login.html",
                    erro=erro,
                    email_digitado=email,
                ), status
            return render_template(
                "cadastro.html",
                erro=erro,
                email_digitado=email,
            ), status

        session.pop("cadastro_pendente_email", None)
        session.pop("cadastro_pendente_dev_codigo", None)
        return render_template(
            "login.html",
            sucesso=erro,
            email_digitado=email,
        )

    conn = get_db()
    pending = conn.execute(
        "SELECT email, expira_em FROM cadastros_pendentes WHERE email = ?",
        (email,),
    ).fetchone()
    if pending and datetime.fromisoformat(pending["expira_em"]) <= datetime.now(timezone.utc):
        conn.execute("DELETE FROM cadastros_pendentes WHERE email = ?", (email,))
        conn.commit()
        pending = None
    conn.close()
    if not pending:
        session.pop("cadastro_pendente_email", None)
        session.pop("cadastro_pendente_dev_codigo", None)
        return render_template(
            "cadastro.html",
            erro="Não há confirmação pendente ou o código expirou. Faça seu cadastro novamente.",
            email_digitado=email,
        ), 400
    return render_template(
        "verificar_email.html",
        email=email,
        csrf_token=csrf_token,
        dev_codigo=dev_codigo,
    )


@app.route("/recuperar-senha", methods=["GET", "POST"])
def recuperar_senha():
    token = (request.values.get("token") or "").strip()
    csrf_token = get_csrf_token()

    if request.method == "POST":
        if not valid_csrf_token():
            return render_template(
                "recuperar_senha.html",
                erro="Sua sessão expirou. Atualize a página e tente novamente.",
                token=token,
                csrf_token=csrf_token,
            ), 400

        if token:
            nova_senha = request.form.get("nova_senha") or ""
            confirmar_senha = request.form.get("confirmar_senha") or ""
            if len(nova_senha) < 8:
                return render_template(
                    "recuperar_senha.html",
                    erro="A nova senha deve ter pelo menos 8 caracteres.",
                    token=token,
                    csrf_token=csrf_token,
                )
            if nova_senha != confirmar_senha:
                return render_template(
                    "recuperar_senha.html",
                    erro="As senhas não coincidem.",
                    token=token,
                    csrf_token=csrf_token,
                )

            conn = get_db()
            reset = password_reset_token_row(token, conn)
            if not reset:
                conn.close()
                return render_template(
                    "recuperar_senha.html",
                    erro="Este link de redefinição é inválido ou expirou. Solicite outro.",
                    csrf_token=csrf_token,
                ), 400

            conn.execute(
                "UPDATE usuarios SET senha = ? WHERE id = ?",
                (generate_password_hash(nova_senha), reset["usuario_id"]),
            )
            conn.execute(
                "DELETE FROM redefinicoes_senha WHERE usuario_id = ?",
                (reset["usuario_id"],),
            )
            conn.commit()
            conn.close()
            return render_template(
                "login.html",
                sucesso="Senha redefinida. Entre com sua nova senha.",
                email_digitado=reset["email"],
            )

        email = (request.form.get("email") or "").strip().lower()
        if not email:
            return render_template(
                "recuperar_senha.html",
                erro="Informe o e-mail da sua conta.",
                csrf_token=csrf_token,
            ), 400

        try:
            settings = password_reset_settings()
        except RuntimeError as error:
            app.logger.error("Recuperação de senha não configurada: %s", error)
            return render_template(
                "recuperar_senha.html",
                erro="A recuperação está temporariamente indisponível. Tente novamente mais tarde.",
                email_digitado=email,
                csrf_token=csrf_token,
            ), 503

        conn = get_db()
        usuario = conn.execute(
            "SELECT id FROM usuarios WHERE lower(email) = ?",
            (email,),
        ).fetchone()
        if usuario:
            token = secrets.token_urlsafe(32)
            token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
            expira_em = (datetime.now(timezone.utc) + timedelta(minutes=30)).isoformat()
            conn.execute(
                "DELETE FROM redefinicoes_senha WHERE usuario_id = ?",
                (usuario["id"],),
            )
            conn.execute(
                """
                INSERT INTO redefinicoes_senha (usuario_id, token_hash, expira_em)
                VALUES (?, ?, ?)
                """,
                (usuario["id"], token_hash, expira_em),
            )
            conn.commit()
        conn.close()

        dev_reset_url = None
        if usuario:
            reset_url = f"{settings[0]}{url_for('recuperar_senha')}?token={token}"
            using_http_provider = settings[3] in {"brevo", "google_script"}
            dev_show_code = (
                not using_http_provider
                and not app.config.get("TESTING")
                and (os.getenv("DEV_SHOW_VERIFICATION_CODE") or "").strip().lower() in {"1", "true", "yes"}
            )
            if smtp_uses_placeholders(settings[1:]) or dev_show_code:
                app.logger.warning("[DEV] Modo local ativo. Link de redefinição para %s: %s", email, reset_url)
                dev_reset_url = reset_url
            else:
                try:
                    send_password_reset_email(email, reset_url, settings)
                except (OSError, smtplib.SMTPException, HTTPError, URLError):
                    app.logger.exception("Falha ao enviar e-mail de redefinição de senha.")
                    conn = get_db()
                    conn.execute(
                        "DELETE FROM redefinicoes_senha WHERE token_hash = ?",
                        (token_hash,),
                    )
                    conn.commit()
                    conn.close()
                    return render_template(
                        "recuperar_senha.html",
                        erro="Não foi possível enviar o e-mail agora. Tente novamente mais tarde.",
                        email_digitado=email,
                        csrf_token=csrf_token,
                    ), 503

        return render_template(
            "recuperar_senha.html",
            mensagem="Se o e-mail estiver cadastrado, enviaremos um link para redefinir a senha.",
            dev_reset_url=dev_reset_url,
            csrf_token=csrf_token,
        )

    if token:
        conn = get_db()
        reset = password_reset_token_row(token, conn)
        conn.close()
        if not reset:
            return render_template(
                "recuperar_senha.html",
                erro="Este link de redefinição é inválido ou expirou. Solicite outro.",
                csrf_token=csrf_token,
            ), 400

    return render_template(
        "recuperar_senha.html",
        token=token,
        csrf_token=csrf_token,
    )


@app.route("/home")
def home():
    if "usuario_id" not in session:
        return redirect(url_for("login"))

    conn = get_db()
    usuario = conn.execute(
        "SELECT nome, email, data_cadastro FROM usuarios WHERE id = ?",
        (session["usuario_id"],),
    ).fetchone()

    if not usuario:
        conn.close()
        session.clear()
        return redirect(url_for("login"))

    total_logins = conn.execute(
        "SELECT COUNT(*) FROM historico_login WHERE usuario_id = ?",
        (session["usuario_id"],),
    ).fetchone()[0]

    ultimos_acessos = conn.execute(
        """
        SELECT metodo, data_login
        FROM historico_login
        WHERE usuario_id = ?
        ORDER BY id DESC
        LIMIT 4
        """,
        (session["usuario_id"],),
    ).fetchall()
    conn.close()

    acessos_formatados = [
        {"metodo": row["metodo"] or "E-mail e Senha", "data": format_timestamp(row["data_login"])}
        for row in ultimos_acessos
    ]

    return render_template(
        "home.html",
        nome=usuario["nome"],
        email=usuario["email"],
        data_cadastro=format_timestamp(usuario["data_cadastro"]),
        total_logins=total_logins,
        acessos=acessos_formatados,
    )


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


@app.route("/onboarding", methods=["GET", "POST"])
def onboarding():
    if "usuario_id" not in session:
        return redirect(url_for("login"))

    conn = get_db()
    usuario = conn.execute(
        "SELECT nome, nivel_programacao FROM usuarios WHERE id = ?",
        (session["usuario_id"],),
    ).fetchone()

    if not usuario:
        conn.close()
        session.clear()
        return redirect(url_for("login"))

    if request.method == "POST":
        nivel = (request.form.get("nivel_programacao") or "").strip()
        if nivel:
            conn.execute(
                "UPDATE usuarios SET nivel_programacao = ? WHERE id = ?",
                (nivel, session["usuario_id"]),
            )
            conn.commit()
            conn.close()
            return redirect(url_for("tela_app"))

    conn.close()
    nome = (usuario["nome"] or "Aprendiz").strip()
    primeiro_nome = nome.split()[0]

    return render_template(
        "onboarding.html",
        primeiro_nome=primeiro_nome,
        nivel_atual=usuario["nivel_programacao"],
    )


@app.route("/app")
def tela_app():
    if "usuario_id" not in session:
        return redirect(url_for("login"))

    conn = get_db()
    usuario = conn.execute(
        "SELECT nome, email, nivel_programacao, bio, github_url, instagram_url, data_cadastro FROM usuarios WHERE id = ?",
        (session["usuario_id"],),
    ).fetchone()
    conn.close()

    if not usuario:
        session.clear()
        return redirect(url_for("login"))

    if not usuario["nivel_programacao"]:
        return redirect(url_for("onboarding"))

    nome = (usuario["nome"] or "Aprendiz").strip()
    primeiro_nome = nome.split()[0]
    inicial = primeiro_nome[0].upper()

    return render_template(
        "index.html",
        nome=nome,
        primeiro_nome=primeiro_nome,
        inicial=inicial,
        email=usuario["email"],
        nivel_programacao=usuario["nivel_programacao"],
        bio=usuario["bio"] or "",
        github_url=usuario["github_url"] or "",
        instagram_url=usuario["instagram_url"] or "",
        data_cadastro=format_timestamp(usuario["data_cadastro"]),
        usuario_id=session["usuario_id"],
        csrf_token=get_csrf_token(),
    )


@app.route("/api/supabase/status")
def api_supabase_status():
    return jsonify(check_supabase_connection())


@app.route("/api/gamification", methods=["GET", "POST"])
def api_gamification():
    usuario_id = session.get("usuario_id")
    if not usuario_id:
        return jsonify(error="Entre na sua conta para acessar o ranking."), 401

    conn = get_db()
    usuario = conn.execute("SELECT id FROM usuarios WHERE id = ?", (usuario_id,)).fetchone()
    if not usuario:
        conn.close()
        session.clear()
        return jsonify(error="Sua sessão expirou. Entre novamente."), 401

    if request.method == "POST":
        expected_token = session.get("_csrf_token", "")
        submitted_token = request.headers.get("X-CSRF-Token", "")
        if not expected_token or not secrets.compare_digest(expected_token, submitted_token):
            conn.close()
            return jsonify(error="Sua sessão expirou. Atualize a página e tente novamente."), 400

        data = request.get_json(silent=True)
        if not isinstance(data, dict) or type(data.get("opt_in")) is not bool:
            conn.close()
            return jsonify(error="Dados de participação inválidos."), 400

        xp = data.get("xp")
        lessons_completed = data.get("lessons_completed")
        streak = data.get("streak")
        if (
            type(xp) is not int or not 0 <= xp <= 1000000
            or type(lessons_completed) is not int or not 0 <= lessons_completed <= 10000
            or type(streak) is not int or not 0 <= streak <= 3650
        ):
            conn.close()
            return jsonify(error="Os valores de progresso estão fora dos limites permitidos."), 400

        conn.execute(
            """
            INSERT INTO progresso_gamificacao
                (usuario_id, xp, licoes_concluidas, sequencia, ranking_opt_in)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(usuario_id) DO UPDATE SET
                xp = excluded.xp,
                licoes_concluidas = excluded.licoes_concluidas,
                sequencia = excluded.sequencia,
                ranking_opt_in = excluded.ranking_opt_in,
                atualizado_em = CURRENT_TIMESTAMP
            """,
            (usuario_id, xp, lessons_completed, streak, int(data["opt_in"])),
        )
        conn.commit()
        conn.close()
        if should_mirror_to_supabase() and session.get("usuario_email"):
            sync_gamification_to_supabase(
                session["usuario_email"],
                xp,
                lessons_completed,
                streak,
                data["opt_in"],
            )
        return jsonify(ok=True, opt_in=data["opt_in"])

    user_progress = conn.execute(
        "SELECT ranking_opt_in FROM progresso_gamificacao WHERE usuario_id = ?",
        (usuario_id,),
    ).fetchone()
    rows = conn.execute(
        """
        SELECT u.id, u.nome, p.xp, p.licoes_concluidas
        FROM progresso_gamificacao p
        JOIN usuarios u ON u.id = p.usuario_id
        WHERE p.ranking_opt_in = 1
        ORDER BY p.xp DESC, p.licoes_concluidas DESC, p.atualizado_em ASC, u.id ASC
        """
    ).fetchall()
    ranking = [
        {
            "rank": index + 1,
            "name": row["nome"].strip().split()[0] or "Estudante",
            "xp": row["xp"],
            "lessons_completed": row["licoes_concluidas"],
        }
        for index, row in enumerate(rows)
    ]
    current_rank = next((entry["rank"] for entry in ranking if rows[entry["rank"] - 1]["id"] == usuario_id), None)
    conn.close()
    return jsonify(
        opt_in=bool(user_progress and user_progress["ranking_opt_in"]),
        current_rank=current_rank,
        participants=len(ranking),
        ranking=ranking[:10],
    )


@app.route("/perfil/alterar-nome", methods=["POST"])
def atualizar_nome():
    if "usuario_id" not in session:
        return redirect(url_for("login"))

    if not valid_csrf_token():
        return redirect(url_for("tela_app", erro_nome="token"))

    novo_nome = " ".join((request.form.get("nome") or "").split())
    if not 2 <= len(novo_nome) <= 60:
        return redirect(url_for("tela_app", erro_nome="invalido"))

    conn = get_db()
    cursor = conn.execute(
        "UPDATE usuarios SET nome = ? WHERE id = ?",
        (novo_nome, session["usuario_id"]),
    )
    if cursor.rowcount != 1:
        conn.close()
        session.clear()
        return redirect(url_for("login"))

    conn.commit()
    conn.close()
    session["usuario_nome"] = novo_nome
    if should_mirror_to_supabase() and session.get("usuario_email"):
        sync_user_to_supabase(nome=novo_nome, email=session["usuario_email"])
    return redirect(url_for("tela_app", nome_atualizado="1"))


def normalize_social_url(raw: str, domain: str) -> str:
    value = (raw or "").strip()
    if not value:
        return ""
    if value.startswith("@"):
        handle = value.lstrip("@").strip("/")
        return f"https://{domain}/{handle}" if handle else ""
    if not value.startswith(("https://", "http://")):
        if domain in value:
            return f"https://{value.lstrip('/')}"
        return f"https://{domain}/{value.lstrip('/')}"
    return value[:200]


@app.route("/perfil/atualizar-detalhes", methods=["POST"])
def atualizar_detalhes_perfil():
    if "usuario_id" not in session:
        return jsonify(error="Sessão expirada."), 401

    if not valid_csrf_token():
        return jsonify(error="Token de segurança inválido. Recarregue a página."), 400

    bio = " ".join((request.form.get("bio") or "").split())[:240]
    github_url = normalize_social_url(request.form.get("github_url") or "", "github.com")
    instagram_url = normalize_social_url(request.form.get("instagram_url") or "", "instagram.com")

    conn = get_db()
    conn.execute(
        "UPDATE usuarios SET bio = ?, github_url = ?, instagram_url = ? WHERE id = ?",
        (bio, github_url, instagram_url, session["usuario_id"]),
    )
    conn.commit()
    conn.close()
    if should_mirror_to_supabase() and session.get("usuario_email"):
        sync_user_to_supabase(
            nome=session.get("usuario_nome") or "",
            email=session["usuario_email"],
            bio=bio,
            github_url=github_url,
            instagram_url=instagram_url,
        )

    if request.headers.get("X-Requested-With") == "fetch":
        return jsonify(ok=True, bio=bio, github_url=github_url, instagram_url=instagram_url)
    return redirect(url_for("tela_app"))


@app.route("/api/licoes/<lesson_id>/comentarios", methods=["GET", "POST"])
def api_lesson_comments(lesson_id: str):
    usuario_id = session.get("usuario_id")
    if not usuario_id:
        return jsonify(error="Entre na sua conta para ver ou enviar dúvidas."), 401

    safe_lesson_id = "".join(c for c in lesson_id if c.isalnum() or c in "-_")[:60]
    if not safe_lesson_id:
        return jsonify(error="Lição inválida."), 400

    conn = get_db()
    if request.method == "POST":
        expected_token = session.get("_csrf_token", "")
        submitted_token = request.headers.get("X-CSRF-Token", "")
        if not expected_token or not secrets.compare_digest(expected_token, submitted_token):
            conn.close()
            return jsonify(error="Sessão expirada. Atualize a página."), 400

        data = request.get_json(silent=True) or {}
        texto = " ".join(str(data.get("texto") or "").split())
        if not 1 <= len(texto) <= 500:
            conn.close()
            return jsonify(error="Escreva um comentário entre 1 e 500 caracteres."), 400

        cur = conn.execute(
            "INSERT INTO comentarios_licao (lesson_id, usuario_id, texto) VALUES (?, ?, ?)",
            (safe_lesson_id, usuario_id, texto),
        )
        conn.commit()
        new_id = cur.lastrowid
        row = conn.execute(
            """
            SELECT c.id, c.texto, c.criado_em, u.nome AS autor, c.usuario_id
            FROM comentarios_licao c
            JOIN usuarios u ON u.id = c.usuario_id
            WHERE c.id = ?
            """,
            (new_id,),
        ).fetchone()
        conn.close()
        return jsonify(
            comment={
                "id": row["id"],
                "autor": row["autor"],
                "texto": row["texto"],
                "criado_em": format_timestamp(row["criado_em"]),
                "mine": row["usuario_id"] == usuario_id,
            }
        ), 201

    rows = conn.execute(
        """
        SELECT c.id, c.texto, c.criado_em, u.nome AS autor, c.usuario_id
        FROM comentarios_licao c
        JOIN usuarios u ON u.id = c.usuario_id
        WHERE c.lesson_id = ?
        ORDER BY c.id DESC
        LIMIT 30
        """,
        (safe_lesson_id,),
    ).fetchall()
    conn.close()
    return jsonify(
        comments=[
            {
                "id": r["id"],
                "autor": r["autor"],
                "texto": r["texto"],
                "criado_em": format_timestamp(r["criado_em"]),
                "mine": r["usuario_id"] == usuario_id,
            }
            for r in rows
        ]
    )


def community_action_allowed() -> bool:
    if valid_csrf_token():
        return True
    flash("Sua sessão expirou. Atualize a página e tente novamente.", "error")
    return False


@app.route("/comunidade")
def comunidade():
    if "usuario_id" not in session:
        return redirect(url_for("login"))

    usuario_id = session["usuario_id"]
    conn = get_db()
    usuario = conn.execute(
        "SELECT id, nome, nivel_programacao FROM usuarios WHERE id = ?",
        (usuario_id,),
    ).fetchone()
    if not usuario:
        conn.close()
        session.clear()
        return redirect(url_for("login"))

    perfil_id = request.args.get("perfil", type=int)
    perfil_aba = request.args.get("aba", "portfolio")
    if perfil_aba not in {"publicacoes", "portfolio"}:
        perfil_aba = "portfolio"

    meus_projetos = conn.execute(
        "SELECT id, titulo, descricao, tecnologias, url, publico, criado_em "
        "FROM projetos WHERE usuario_id = ? ORDER BY id DESC",
        (usuario_id,),
    ).fetchall()
    projetos_publicos = conn.execute(
        """
        SELECT p.id, p.usuario_id, p.titulo, p.descricao, p.tecnologias, p.url, p.criado_em,
               u.nome AS autor_nome
        FROM projetos p JOIN usuarios u ON u.id = p.usuario_id
        WHERE p.publico = 1
        ORDER BY p.id DESC
        LIMIT 12
        """
    ).fetchall()

    publicacoes_sql = """
        SELECT p.id, p.usuario_id, p.texto, p.criado_em, u.nome AS autor_nome,
               (SELECT COUNT(*) FROM curtidas c WHERE c.publicacao_id = p.id) AS total_curtidas,
               (SELECT COUNT(*) FROM comentarios cm WHERE cm.publicacao_id = p.id) AS total_comentarios,
               EXISTS(
                   SELECT 1 FROM curtidas c
                   WHERE c.publicacao_id = p.id AND c.usuario_id = ?
               ) AS curtiu
        FROM publicacoes p JOIN usuarios u ON u.id = p.usuario_id
    """
    publicacoes_params = [usuario_id]
    if perfil_id is not None:
        publicacoes_sql += " WHERE p.usuario_id = ?"
        publicacoes_params.append(perfil_id)
    publicacoes_sql += " ORDER BY p.id DESC LIMIT 30"
    publicacoes = conn.execute(publicacoes_sql, publicacoes_params).fetchall()

    comentarios_por_publicacao = {}
    if publicacoes:
        publicacao_ids = [item["id"] for item in publicacoes]
        placeholders = ",".join("?" for _ in publicacao_ids)
        comentarios = conn.execute(
            f"""
            SELECT cm.id, cm.publicacao_id, cm.texto, cm.criado_em,
                   u.id AS autor_id, u.nome AS autor_nome
            FROM comentarios cm JOIN usuarios u ON u.id = cm.usuario_id
            WHERE cm.publicacao_id IN ({placeholders})
            ORDER BY cm.id DESC
            LIMIT 150
            """,
            publicacao_ids,
        ).fetchall()
        for comentario in comentarios:
            comentarios_por_publicacao.setdefault(comentario["publicacao_id"], []).append(dict(comentario))

    feed = []
    for publicacao in publicacoes:
        item = dict(publicacao)
        item["comentarios"] = list(reversed(comentarios_por_publicacao.get(item["id"], [])))
        feed.append(item)

    estudantes = conn.execute(
        """
        SELECT u.id, u.nome, u.nivel_programacao,
               EXISTS(
                   SELECT 1 FROM seguidores s
                   WHERE s.seguidor_id = ? AND s.seguido_id = u.id
               ) AS seguindo,
               a.id AS amizade_id, a.status AS amizade_status,
               a.solicitante_id AS amizade_solicitante_id
        FROM usuarios u
        LEFT JOIN amizades a
          ON (a.solicitante_id = ? AND a.destinatario_id = u.id)
          OR (a.solicitante_id = u.id AND a.destinatario_id = ?)
        WHERE u.id != ?
        ORDER BY u.id DESC
        LIMIT 20
        """,
        (usuario_id, usuario_id, usuario_id, usuario_id),
    ).fetchall()
    pedidos_amizade = conn.execute(
        """
        SELECT a.id, u.id AS usuario_id, u.nome AS usuario_nome
        FROM amizades a JOIN usuarios u ON u.id = a.solicitante_id
        WHERE a.destinatario_id = ? AND a.status = 'pending'
        ORDER BY a.id DESC
        """,
        (usuario_id,),
    ).fetchall()
    amizades = conn.execute(
        """
        SELECT u.id AS usuario_id, u.nome AS usuario_nome
        FROM amizades a
        JOIN usuarios u
          ON u.id = CASE WHEN a.solicitante_id = ? THEN a.destinatario_id ELSE a.solicitante_id END
        WHERE a.status = 'accepted'
          AND (a.solicitante_id = ? OR a.destinatario_id = ?)
        ORDER BY a.id DESC
        LIMIT 12
        """,
        (usuario_id, usuario_id, usuario_id),
    ).fetchall()
    grupos = conn.execute(
        """
        SELECT g.id, g.nome, g.descricao, g.criador_id, criador.nome AS criador_nome,
               COUNT(m.id) AS total_membros,
               MAX(CASE WHEN m.usuario_id = ? THEN 1 ELSE 0 END) AS participando
        FROM grupos_estudo g
        JOIN usuarios criador ON criador.id = g.criador_id
        LEFT JOIN membros_grupo m ON m.grupo_id = g.id
        GROUP BY g.id, criador.nome
        ORDER BY g.id DESC
        LIMIT 20
        """,
        (usuario_id,),
    ).fetchall()

    perfil = None
    projetos_perfil = []
    if perfil_id is not None:
        perfil_row = conn.execute(
            "SELECT id, nome, nivel_programacao FROM usuarios WHERE id = ?",
            (perfil_id,),
        ).fetchone()
        if not perfil_row:
            conn.close()
            abort(404)

        perfil = dict(perfil_row)
        if perfil_id == usuario_id:
            projetos_perfil = meus_projetos
        else:
            projetos_perfil = conn.execute(
                """
                SELECT id, titulo, descricao, tecnologias, url, publico, criado_em
                FROM projetos
                WHERE usuario_id = ? AND publico = 1
                ORDER BY id DESC
                """,
                (perfil_id,),
            ).fetchall()
            relacao = conn.execute(
                """
                SELECT id, status, solicitante_id
                FROM amizades
                WHERE (solicitante_id = ? AND destinatario_id = ?)
                   OR (solicitante_id = ? AND destinatario_id = ?)
                LIMIT 1
                """,
                (usuario_id, perfil_id, perfil_id, usuario_id),
            ).fetchone()
            perfil.update({
                "seguindo": conn.execute(
                    "SELECT 1 FROM seguidores WHERE seguidor_id = ? AND seguido_id = ?",
                    (usuario_id, perfil_id),
                ).fetchone() is not None,
                "amizade_id": relacao["id"] if relacao else None,
                "amizade_status": relacao["status"] if relacao else None,
                "amizade_solicitante_id": relacao["solicitante_id"] if relacao else None,
            })

    conn.close()
    return render_template(
        "comunidade.html",
        usuario=usuario,
        csrf_token=get_csrf_token(),
        meus_projetos=meus_projetos,
        projetos_publicos=projetos_publicos,
        feed=feed,
        estudantes=estudantes,
        pedidos_amizade=pedidos_amizade,
        amizades=amizades,
        grupos=grupos,
        perfil=perfil,
        perfil_aba=perfil_aba,
        projetos_perfil=projetos_perfil,
    )


@app.route("/comunidade/publicacoes/criar", methods=["POST"])
def criar_publicacao():
    if "usuario_id" not in session:
        return redirect(url_for("login"))
    if not community_action_allowed():
        return redirect(url_for("comunidade"))

    texto = (request.form.get("texto") or "").strip()
    if not texto or len(texto) > 1000:
        flash("A publicação deve ter entre 1 e 1.000 caracteres.", "error")
        return redirect(url_for("comunidade"))

    conn = get_db()
    conn.execute(
        "INSERT INTO publicacoes (usuario_id, texto) VALUES (?, ?)",
        (session["usuario_id"], texto),
    )
    conn.commit()
    conn.close()
    flash("Publicação compartilhada com a comunidade.", "success")
    return redirect(url_for("comunidade"))


@app.route("/comunidade/publicacoes/<int:publicacao_id>/curtir", methods=["POST"])
def curtir_publicacao(publicacao_id):
    if "usuario_id" not in session:
        return redirect(url_for("login"))
    if not community_action_allowed():
        return redirect(url_for("comunidade"))

    conn = get_db()
    existe = conn.execute("SELECT id FROM publicacoes WHERE id = ?", (publicacao_id,)).fetchone()
    if not existe:
        conn.close()
        abort(404)
    curtida = conn.execute(
        "SELECT id FROM curtidas WHERE publicacao_id = ? AND usuario_id = ?",
        (publicacao_id, session["usuario_id"]),
    ).fetchone()
    if curtida:
        conn.execute("DELETE FROM curtidas WHERE id = ?", (curtida["id"],))
    else:
        conn.execute(
            "INSERT OR IGNORE INTO curtidas (publicacao_id, usuario_id) VALUES (?, ?)",
            (publicacao_id, session["usuario_id"]),
        )
    conn.commit()
    conn.close()
    return redirect(url_for("comunidade", _anchor=f"publicacao-{publicacao_id}"))


@app.route("/comunidade/publicacoes/<int:publicacao_id>/comentar", methods=["POST"])
def comentar_publicacao(publicacao_id):
    if "usuario_id" not in session:
        return redirect(url_for("login"))
    if not community_action_allowed():
        return redirect(url_for("comunidade"))

    texto = (request.form.get("texto") or "").strip()
    if not texto or len(texto) > 500:
        flash("O comentário deve ter entre 1 e 500 caracteres.", "error")
        return redirect(url_for("comunidade", _anchor=f"publicacao-{publicacao_id}"))

    conn = get_db()
    existe = conn.execute("SELECT id FROM publicacoes WHERE id = ?", (publicacao_id,)).fetchone()
    if not existe:
        conn.close()
        abort(404)
    conn.execute(
        "INSERT INTO comentarios (publicacao_id, usuario_id, texto) VALUES (?, ?, ?)",
        (publicacao_id, session["usuario_id"], texto),
    )
    conn.commit()
    conn.close()
    flash("Comentário publicado.", "success")
    return redirect(url_for("comunidade", _anchor=f"publicacao-{publicacao_id}"))


@app.route("/comunidade/projetos/criar", methods=["POST"])
def criar_projeto():
    if "usuario_id" not in session:
        return redirect(url_for("login"))
    if not community_action_allowed():
        return redirect(url_for("comunidade"))

    titulo = " ".join((request.form.get("titulo") or "").split())
    descricao = (request.form.get("descricao") or "").strip()
    tecnologias = " ".join((request.form.get("tecnologias") or "").split())
    url_projeto = (request.form.get("url") or "").strip()
    publico = int(request.form.get("publico") == "on")
    try:
        parsed_url = urlparse(url_projeto) if url_projeto else None
        url_valida = (
            not url_projeto
            or (
                parsed_url.scheme in {"http", "https"}
                and bool(parsed_url.netloc)
                and parsed_url.username is None
                and parsed_url.password is None
            )
        )
    except ValueError:
        url_valida = False
    if (
        not 2 <= len(titulo) <= 80
        or not 2 <= len(descricao) <= 1000
        or len(tecnologias) > 200
        or len(url_projeto) > 300
        or not url_valida
    ):
        flash("Confira os campos do projeto e use um link HTTP ou HTTPS válido.", "error")
        return redirect(url_for("comunidade"))

    conn = get_db()
    conn.execute(
        """
        INSERT INTO projetos (usuario_id, titulo, descricao, tecnologias, url, publico)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (session["usuario_id"], titulo, descricao, tecnologias, url_projeto, publico),
    )
    conn.commit()
    conn.close()
    flash(
        "Projeto publicado no portfólio." if publico else "Projeto salvo como privado.",
        "success",
    )
    return redirect(url_for("comunidade"))


@app.route("/comunidade/projetos/<int:projeto_id>/visibilidade", methods=["POST"])
def alterar_visibilidade_projeto(projeto_id):
    if "usuario_id" not in session:
        return redirect(url_for("login"))
    if not community_action_allowed():
        return redirect(url_for("comunidade"))

    publico = int(request.form.get("publico") == "1")
    conn = get_db()
    cursor = conn.execute(
        "UPDATE projetos SET publico = ? WHERE id = ? AND usuario_id = ?",
        (publico, projeto_id, session["usuario_id"]),
    )
    conn.commit()
    conn.close()
    if cursor.rowcount != 1:
        abort(404)
    flash("Projeto publicado." if publico else "Projeto voltou a ser privado.", "success")
    return redirect(url_for("comunidade", perfil=session["usuario_id"]))


@app.route("/comunidade/projetos/<int:projeto_id>/excluir", methods=["POST"])
def excluir_projeto(projeto_id):
    if "usuario_id" not in session:
        return redirect(url_for("login"))
    if not community_action_allowed():
        return redirect(url_for("comunidade"))

    conn = get_db()
    cursor = conn.execute(
        "DELETE FROM projetos WHERE id = ? AND usuario_id = ?",
        (projeto_id, session["usuario_id"]),
    )
    conn.commit()
    conn.close()
    if cursor.rowcount != 1:
        abort(404)
    flash("Projeto removido do seu portfólio.", "success")
    return redirect(url_for("comunidade", perfil=session["usuario_id"]))


@app.route("/comunidade/usuarios/<int:outro_usuario_id>/seguir", methods=["POST"])
def alternar_seguir(outro_usuario_id):
    if "usuario_id" not in session:
        return redirect(url_for("login"))
    if not community_action_allowed():
        return redirect(url_for("comunidade"))
    usuario_id = session["usuario_id"]
    if outro_usuario_id == usuario_id:
        abort(400)

    conn = get_db()
    existe = conn.execute("SELECT id FROM usuarios WHERE id = ?", (outro_usuario_id,)).fetchone()
    if not existe:
        conn.close()
        abort(404)
    seguindo = conn.execute(
        "SELECT id FROM seguidores WHERE seguidor_id = ? AND seguido_id = ?",
        (usuario_id, outro_usuario_id),
    ).fetchone()
    if seguindo:
        conn.execute("DELETE FROM seguidores WHERE id = ?", (seguindo["id"],))
        mensagem = "Você deixou de seguir esse programador."
    else:
        cursor = conn.execute(
            "INSERT OR IGNORE INTO seguidores (seguidor_id, seguido_id) VALUES (?, ?)",
            (usuario_id, outro_usuario_id),
        )
        mensagem = "Agora você está seguindo esse programador." if cursor.rowcount else "Você já segue esse programador."
    conn.commit()
    conn.close()
    flash(mensagem, "success")
    return redirect(url_for("comunidade", perfil=outro_usuario_id))


@app.route("/comunidade/usuarios/<int:outro_usuario_id>/amizade", methods=["POST"])
def solicitar_amizade(outro_usuario_id):
    if "usuario_id" not in session:
        return redirect(url_for("login"))
    if not community_action_allowed():
        return redirect(url_for("comunidade"))
    usuario_id = session["usuario_id"]
    if outro_usuario_id == usuario_id:
        abort(400)

    conn = get_db()
    existe = conn.execute("SELECT id FROM usuarios WHERE id = ?", (outro_usuario_id,)).fetchone()
    if not existe:
        conn.close()
        abort(404)
    relacao = conn.execute(
        """
        SELECT id, solicitante_id, destinatario_id, status
        FROM amizades
        WHERE (solicitante_id = ? AND destinatario_id = ?)
           OR (solicitante_id = ? AND destinatario_id = ?)
        LIMIT 1
        """,
        (usuario_id, outro_usuario_id, outro_usuario_id, usuario_id),
    ).fetchone()
    if not relacao:
        cursor = conn.execute(
            "INSERT OR IGNORE INTO amizades (solicitante_id, destinatario_id) VALUES (?, ?)",
            (usuario_id, outro_usuario_id),
        )
        if cursor.rowcount:
            mensagem = "Pedido de amizade enviado."
        else:
            relacao = conn.execute(
                """
                SELECT id, solicitante_id, destinatario_id, status
                FROM amizades
                WHERE (solicitante_id = ? AND destinatario_id = ?)
                   OR (solicitante_id = ? AND destinatario_id = ?)
                LIMIT 1
                """,
                (usuario_id, outro_usuario_id, outro_usuario_id, usuario_id),
            ).fetchone()
            if not relacao:
                conn.close()
                abort(409)
    if relacao:
        if relacao["status"] == "accepted":
            mensagem = "Vocês já são amigos."
        elif relacao["destinatario_id"] == usuario_id:
            conn.execute("UPDATE amizades SET status = 'accepted' WHERE id = ?", (relacao["id"],))
            mensagem = "Pedido aceito. Vocês agora são amigos."
        else:
            mensagem = "Seu pedido de amizade ainda está pendente."
    conn.commit()
    conn.close()
    flash(mensagem, "success")
    return redirect(url_for("comunidade", perfil=outro_usuario_id))


@app.route("/comunidade/amizades/<int:amizade_id>/<string:acao>", methods=["POST"])
def responder_amizade(amizade_id, acao):
    if "usuario_id" not in session:
        return redirect(url_for("login"))
    if not community_action_allowed():
        return redirect(url_for("comunidade"))
    if acao not in {"aceitar", "recusar", "cancelar", "remover"}:
        abort(404)

    conn = get_db()
    if acao == "aceitar":
        cursor = conn.execute(
            """
            UPDATE amizades SET status = 'accepted'
            WHERE id = ? AND destinatario_id = ? AND status = 'pending'
            """,
            (amizade_id, session["usuario_id"]),
        )
    elif acao == "recusar":
        cursor = conn.execute(
            "DELETE FROM amizades WHERE id = ? AND destinatario_id = ? AND status = 'pending'",
            (amizade_id, session["usuario_id"]),
        )
    elif acao == "cancelar":
        cursor = conn.execute(
            "DELETE FROM amizades WHERE id = ? AND solicitante_id = ? AND status = 'pending'",
            (amizade_id, session["usuario_id"]),
        )
    else:
        cursor = conn.execute(
            """
            DELETE FROM amizades
            WHERE id = ? AND status = 'accepted'
              AND (solicitante_id = ? OR destinatario_id = ?)
            """,
            (amizade_id, session["usuario_id"], session["usuario_id"]),
        )
    conn.commit()
    conn.close()
    if cursor.rowcount != 1:
        abort(404)
    mensagens = {
        "aceitar": "Pedido aceito. Vocês agora são amigos.",
        "recusar": "Pedido de amizade recusado.",
        "cancelar": "Pedido de amizade cancelado.",
        "remover": "Amizade removida.",
    }
    flash(mensagens[acao], "success")
    return redirect(url_for("comunidade"))


@app.route("/comunidade/grupos/criar", methods=["POST"])
def criar_grupo():
    if "usuario_id" not in session:
        return redirect(url_for("login"))
    if not community_action_allowed():
        return redirect(url_for("comunidade"))

    nome = " ".join((request.form.get("nome") or "").split())
    descricao = (request.form.get("descricao") or "").strip()
    if not 3 <= len(nome) <= 80 or not 2 <= len(descricao) <= 500:
        flash("O grupo precisa de um nome e uma descrição válidos.", "error")
        return redirect(url_for("comunidade"))

    conn = get_db()
    cursor = conn.execute(
        "INSERT INTO grupos_estudo (criador_id, nome, descricao) VALUES (?, ?, ?)",
        (session["usuario_id"], nome, descricao),
    )
    grupo_id = cursor.lastrowid
    conn.execute(
        "INSERT INTO membros_grupo (grupo_id, usuario_id, papel) VALUES (?, ?, 'organizador')",
        (grupo_id, session["usuario_id"]),
    )
    conn.commit()
    conn.close()
    flash("Grupo criado. Você é o organizador.", "success")
    return redirect(url_for("comunidade"))


@app.route("/comunidade/grupos/<int:grupo_id>/<string:acao>", methods=["POST"])
def alterar_participacao_grupo(grupo_id, acao):
    if "usuario_id" not in session:
        return redirect(url_for("login"))
    if not community_action_allowed():
        return redirect(url_for("comunidade"))
    if acao not in {"participar", "sair"}:
        abort(404)

    conn = get_db()
    grupo = conn.execute(
        "SELECT criador_id FROM grupos_estudo WHERE id = ?",
        (grupo_id,),
    ).fetchone()
    if not grupo:
        conn.close()
        abort(404)
    if acao == "participar":
        conn.execute(
            "INSERT OR IGNORE INTO membros_grupo (grupo_id, usuario_id) VALUES (?, ?)",
            (grupo_id, session["usuario_id"]),
        )
        mensagem = "Você entrou no grupo de estudos."
    else:
        if grupo["criador_id"] == session["usuario_id"]:
            conn.close()
            flash("Como organizador, você não pode sair do próprio grupo.", "error")
            return redirect(url_for("comunidade"))
        conn.execute(
            "DELETE FROM membros_grupo WHERE grupo_id = ? AND usuario_id = ?",
            (grupo_id, session["usuario_id"]),
        )
        mensagem = "Você saiu do grupo de estudos."
    conn.commit()
    conn.close()
    flash(mensagem, "success")
    return redirect(url_for("comunidade"))


@app.route("/manifest.json")
def manifest():
    response = make_response(send_from_directory("static", "manifest.json"))
    response.headers["Content-Type"] = "application/manifest+json"
    return response


@app.route("/sw.js")
def service_worker():
    response = make_response(send_from_directory("static", "sw.js"))
    response.headers["Content-Type"] = "application/javascript"
    response.headers["Service-Worker-Allowed"] = "/"
    return response


if __name__ == "__main__":
    debug = (os.getenv("FLASK_DEBUG") or "").strip().lower() in {"1", "true", "yes"}
    app.run(host=os.getenv("FLASK_HOST", "127.0.0.1"), port=5000, debug=debug)



