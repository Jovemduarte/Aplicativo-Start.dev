"""Camada unificada de banco de dados com suporte a PostgreSQL e fallback SQLite.

Se DATABASE_URL começar com 'postgres://' ou 'postgresql://', conecta via
psycopg (v3) ou psycopg2. Caso contrário, utiliza SQLite local (banco.db).
"""

import os
import re
import sqlite3
from pathlib import Path

_ID_TABLES = (
    "usuarios",
    "historico_login",
    "projetos",
    "publicacoes",
    "comentarios",
    "grupos_estudo",
    "comentarios_licao",
    "redefinicoes_senha",
    "password_resets",
)


def is_postgres_url(url: str | None) -> bool:
    if not url:
        return False
    lowered = url.strip().lower()
    return lowered.startswith(("postgres://", "postgresql://"))


def normalize_postgres_url(url: str) -> str:
    cleaned = url.strip()
    if cleaned.startswith("postgres://"):
        return "postgresql://" + cleaned[len("postgres://"):]
    return cleaned


def _replace_qmark_placeholders(sql: str) -> str:
    """Converte placeholders '?' do SQLite para '%s' do PostgreSQL fora de strings."""
    out = []
    in_single = False
    in_double = False
    i = 0
    length = len(sql)
    while i < length:
        ch = sql[i]
        if ch == "'" and not in_double:
            out.append(ch)
            if in_single and i + 1 < length and sql[i + 1] == "'":
                out.append("'")
                i += 2
                continue
            in_single = not in_single
        elif ch == '"' and not in_single:
            out.append(ch)
            in_double = not in_double
        elif ch == "?" and not in_single and not in_double:
            out.append("%s")
        else:
            out.append(ch)
        i += 1
    return "".join(out)


def translate_sqlite_to_postgres(sql: str) -> tuple[str, bool]:
    """Adapta consultas SQL simples escritas em dialeto SQLite para PostgreSQL.

    Retorna (sql_adaptado, espera_returning_id).
    """
    stripped = sql.strip()
    if stripped.upper().startswith("PRAGMA "):
        return "", False
    if stripped.upper() == "BEGIN IMMEDIATE":
        return "BEGIN", False

    adapted = stripped
    # INSERT OR REPLACE específico para cadastros_pendentes
    if re.match(r"^INSERT\s+OR\s+REPLACE\s+INTO\s+cadastros_pendentes\b", adapted, re.IGNORECASE):
        adapted = re.sub(
            r"^INSERT\s+OR\s+REPLACE\s+INTO\s+cadastros_pendentes\b",
            "INSERT INTO cadastros_pendentes",
            adapted,
            flags=re.IGNORECASE,
        ).rstrip(";")
        adapted += (
            " ON CONFLICT (email) DO UPDATE SET "
            "nome = EXCLUDED.nome, senha = EXCLUDED.senha, "
            "codigo_hash = EXCLUDED.codigo_hash, tentativas = EXCLUDED.tentativas, "
            "expira_em = EXCLUDED.expira_em"
        )
    elif re.match(r"^INSERT\s+OR\s+IGNORE\s+INTO\b", adapted, re.IGNORECASE):
        adapted = re.sub(
            r"^INSERT\s+OR\s+IGNORE\s+INTO\b",
            "INSERT INTO",
            adapted,
            flags=re.IGNORECASE,
        ).rstrip(";")
        adapted += " ON CONFLICT DO NOTHING"

    expects_returning = False
    insert_match = re.match(r"^INSERT\s+INTO\s+([A-Za-z_]\w*)\b", adapted, re.IGNORECASE)
    if (
        insert_match
        and insert_match.group(1).lower() in _ID_TABLES
        and "RETURNING " not in adapted.upper()
    ):
        adapted = adapted.rstrip(";") + " RETURNING id"
        expects_returning = True

    return _replace_qmark_placeholders(adapted), expects_returning


class _HybridRow:
    """Linha compatível tanto com row['coluna'] quanto com row[0]."""

    def __init__(self, columns: list[str], values: tuple):
        self._columns = columns
        self._values = tuple(values)
        self._map = dict(zip(columns, values))

    def __getitem__(self, key):
        if isinstance(key, int):
            return self._values[key]
        return self._map[key]

    def get(self, key, default=None):
        return self._map.get(key, default)

    def keys(self):
        return self._columns

    def __iter__(self):
        return iter(self._values)

    def __len__(self):
        return len(self._values)

    def __contains__(self, key):
        return key in self._map

    def __repr__(self):
        return repr(self._map)


class _PostgresCursor:
    def __init__(self, raw_cursor):
        self._cursor = raw_cursor
        self.lastrowid = None

    @property
    def rowcount(self):
        return self._cursor.rowcount

    def _wrap_row(self, row):
        if row is None:
            return None
        columns = [desc[0] for desc in (self._cursor.description or ())]
        if isinstance(row, dict):
            return _HybridRow(columns, tuple(row.get(col) for col in columns))
        return _HybridRow(columns, tuple(row))

    def fetchone(self):
        return self._wrap_row(self._cursor.fetchone())

    def fetchall(self):
        rows = self._cursor.fetchall()
        columns = [desc[0] for desc in (self._cursor.description or ())]
        out = []
        for row in rows:
            if isinstance(row, dict):
                out.append(_HybridRow(columns, tuple(row.get(col) for col in columns)))
            else:
                out.append(_HybridRow(columns, tuple(row)))
        return out

    def execute(self, sql: str, params=()):
        pg_sql, expects_returning = translate_sqlite_to_postgres(sql)
        if not pg_sql:
            self.lastrowid = None
            return self
        self._cursor.execute(pg_sql, params or ())
        if expects_returning:
            row = self._cursor.fetchone()
            if row is not None:
                self.lastrowid = row["id"] if isinstance(row, dict) else row[0]
        return self

    def executemany(self, sql: str, seq_of_params):
        pg_sql, _ = translate_sqlite_to_postgres(sql)
        if not pg_sql:
            return self
        self._cursor.executemany(pg_sql, seq_of_params)
        return self


class PostgresConnection:
    """Wrapper fino que expõe a interface de sqlite3.Connection sobre PostgreSQL."""

    is_postgres = True

    def __init__(self, raw_conn):
        self._conn = raw_conn

    def cursor(self):
        return _PostgresCursor(self._conn.cursor())

    def execute(self, sql: str, params=()):
        cur = self.cursor()
        cur.execute(sql, params)
        return cur

    def executescript(self, script: str):
        cur = self._conn.cursor()
        for statement in script.split(";"):
            stmt = statement.strip()
            if stmt:
                cur.execute(stmt)
        return cur

    def commit(self):
        self._conn.commit()

    def rollback(self):
        self._conn.rollback()

    def close(self):
        self._conn.close()


def _connect_postgres(url: str) -> PostgresConnection:
    dsn = normalize_postgres_url(url)
    try:
        import psycopg  # type: ignore

        raw = psycopg.connect(dsn)
        return PostgresConnection(raw)
    except ImportError:
        pass

    try:
        import psycopg2  # type: ignore

        raw = psycopg2.connect(dsn)
        return PostgresConnection(raw)
    except ImportError as error:
        raise RuntimeError(
            "Driver PostgreSQL não encontrado. Instale com: pip install \"psycopg[binary]>=3.2.0\""
        ) from error


def get_connection(sqlite_path: str | Path = "banco.db", database_url: str | None = None):
    """Abre conexão PostgreSQL (quando DATABASE_URL está configurada) ou SQLite."""
    url = (database_url if database_url is not None else os.getenv("DATABASE_URL") or "").strip()
    if is_postgres_url(url):
        return _connect_postgres(url)

    conn = sqlite3.connect(str(sqlite_path))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_postgres_schema(conn: PostgresConnection) -> None:
    """Cria/atualiza todas as tabelas e índices no PostgreSQL."""
    cur = conn.cursor()
    statements = [
        """
        CREATE TABLE IF NOT EXISTS usuarios (
            id BIGSERIAL PRIMARY KEY,
            nome TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            senha TEXT NOT NULL,
            provedor TEXT DEFAULT 'local',
            nivel_programacao TEXT DEFAULT NULL,
            bio TEXT DEFAULT '',
            github_url TEXT DEFAULT '',
            instagram_url TEXT DEFAULT '',
            data_cadastro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS historico_login (
            id BIGSERIAL PRIMARY KEY,
            usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            metodo TEXT DEFAULT 'local',
            data_login TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS projetos (
            id BIGSERIAL PRIMARY KEY,
            usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            titulo TEXT NOT NULL CHECK(length(trim(titulo)) BETWEEN 2 AND 80),
            descricao TEXT NOT NULL CHECK(length(trim(descricao)) BETWEEN 2 AND 1000),
            tecnologias TEXT NOT NULL DEFAULT '',
            url TEXT NOT NULL DEFAULT '',
            publico INTEGER NOT NULL DEFAULT 0 CHECK(publico IN (0, 1)),
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS publicacoes (
            id BIGSERIAL PRIMARY KEY,
            usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            texto TEXT NOT NULL CHECK(length(trim(texto)) BETWEEN 1 AND 1000),
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS curtidas (
            id BIGSERIAL PRIMARY KEY,
            publicacao_id BIGINT NOT NULL REFERENCES publicacoes(id) ON DELETE CASCADE,
            usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(publicacao_id, usuario_id)
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS comentarios (
            id BIGSERIAL PRIMARY KEY,
            publicacao_id BIGINT NOT NULL REFERENCES publicacoes(id) ON DELETE CASCADE,
            usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            texto TEXT NOT NULL CHECK(length(trim(texto)) BETWEEN 1 AND 500),
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS seguidores (
            id BIGSERIAL PRIMARY KEY,
            seguidor_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            seguido_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CHECK(seguidor_id != seguido_id),
            UNIQUE(seguidor_id, seguido_id)
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS amizades (
            id BIGSERIAL PRIMARY KEY,
            solicitante_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            destinatario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted')),
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CHECK(solicitante_id != destinatario_id),
            UNIQUE(solicitante_id, destinatario_id)
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS grupos_estudo (
            id BIGSERIAL PRIMARY KEY,
            criador_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            nome TEXT NOT NULL CHECK(length(trim(nome)) BETWEEN 3 AND 80),
            descricao TEXT NOT NULL CHECK(length(trim(descricao)) BETWEEN 2 AND 500),
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS membros_grupo (
            id BIGSERIAL PRIMARY KEY,
            grupo_id BIGINT NOT NULL REFERENCES grupos_estudo(id) ON DELETE CASCADE,
            usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            papel TEXT NOT NULL DEFAULT 'membro' CHECK(papel IN ('organizador', 'membro')),
            entrou_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(grupo_id, usuario_id)
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS progresso_gamificacao (
            usuario_id BIGINT PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
            xp INTEGER NOT NULL DEFAULT 0 CHECK(xp BETWEEN 0 AND 1000000),
            licoes_concluidas INTEGER NOT NULL DEFAULT 0 CHECK(licoes_concluidas BETWEEN 0 AND 10000),
            sequencia INTEGER NOT NULL DEFAULT 0 CHECK(sequencia BETWEEN 0 AND 3650),
            ranking_opt_in INTEGER NOT NULL DEFAULT 0 CHECK(ranking_opt_in IN (0, 1)),
            atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS redefinicoes_senha (
            id BIGSERIAL PRIMARY KEY,
            usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            token_hash TEXT NOT NULL UNIQUE,
            expira_em TEXT NOT NULL,
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS cadastros_pendentes (
            email TEXT PRIMARY KEY,
            nome TEXT NOT NULL,
            senha TEXT NOT NULL,
            codigo_hash TEXT NOT NULL,
            tentativas INTEGER NOT NULL DEFAULT 0,
            expira_em TEXT NOT NULL,
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS comentarios_licao (
            id BIGSERIAL PRIMARY KEY,
            lesson_id TEXT NOT NULL,
            usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
            texto TEXT NOT NULL CHECK(length(trim(texto)) BETWEEN 1 AND 500),
            criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS password_resets (
            id BIGSERIAL PRIMARY KEY,
            user_id BIGINT NOT NULL,
            token_hash TEXT NOT NULL,
            expires_at BIGINT NOT NULL,
            used INTEGER NOT NULL DEFAULT 0,
            created_at BIGINT NOT NULL
        )
        """,
        "CREATE INDEX IF NOT EXISTS idx_projetos_publicos ON projetos(publico, criado_em DESC)",
        "CREATE INDEX IF NOT EXISTS idx_publicacoes_recent ON publicacoes(criado_em DESC)",
        "CREATE INDEX IF NOT EXISTS idx_comentarios_publicacao ON comentarios(publicacao_id, id DESC)",
        "CREATE INDEX IF NOT EXISTS idx_comentarios_licao ON comentarios_licao(lesson_id, id DESC)",
        "CREATE INDEX IF NOT EXISTS idx_amizades_destinatario ON amizades(destinatario_id, status)",
        "CREATE UNIQUE INDEX IF NOT EXISTS idx_amizades_pair ON amizades(LEAST(solicitante_id, destinatario_id), GREATEST(solicitante_id, destinatario_id))",
        "CREATE INDEX IF NOT EXISTS idx_membros_grupo ON membros_grupo(grupo_id)",
        "ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS provedor TEXT DEFAULT 'local'",
        "ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS nivel_programacao TEXT DEFAULT NULL",
        "ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT ''",
        "ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS github_url TEXT DEFAULT ''",
        "ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS instagram_url TEXT DEFAULT ''",
        "ALTER TABLE historico_login ADD COLUMN IF NOT EXISTS metodo TEXT DEFAULT 'local'",
    ]
    for stmt in statements:
        cur._cursor.execute(stmt)
    conn.commit()
