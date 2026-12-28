"""Cliente Supabase server-side para o Start.dev.

As chaves secretas (SUPABASE_SECRET_KEY) são usadas exclusivamente no backend
Flask e nunca devem ser expostas ao navegador.
"""

import logging
import os
from functools import lru_cache

from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

logger = logging.getLogger(__name__)


def _env(name: str) -> str:
    return (os.getenv(name) or "").strip()


def is_supabase_configured() -> bool:
    return bool(_env("SUPABASE_URL") and _env("SUPABASE_PUBLISHABLE_KEY"))


def is_supabase_admin_configured() -> bool:
    return bool(_env("SUPABASE_URL") and _env("SUPABASE_SECRET_KEY"))


@lru_cache(maxsize=1)
def get_supabase_client():
    """Retorna cliente público (publishable key), sujeito às políticas RLS."""
    url = _env("SUPABASE_URL")
    key = _env("SUPABASE_PUBLISHABLE_KEY")
    if not url or not key:
        raise RuntimeError("Configure SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY no arquivo .env.")
    from supabase import create_client

    return create_client(url, key)


@lru_cache(maxsize=1)
def get_supabase_admin():
    """Retorna cliente server-side (secret key) para operações administrativas no banco."""
    url = _env("SUPABASE_URL")
    key = _env("SUPABASE_SECRET_KEY")
    if not url or not key:
        raise RuntimeError("Configure SUPABASE_URL e SUPABASE_SECRET_KEY no arquivo .env.")
    from supabase import create_client

    return create_client(url, key)


def check_supabase_connection() -> dict:
    """Testa a conectividade com o projeto Supabase sem expor chaves."""
    url = _env("SUPABASE_URL")
    configured = is_supabase_configured()
    admin_configured = is_supabase_admin_configured()
    if not configured:
        return {"configured": False, "admin_configured": False, "connected": False, "url": ""}

    try:
        client = get_supabase_admin() if admin_configured else get_supabase_client()
        client.table("usuarios").select("id").limit(1).execute()
        return {
            "configured": True,
            "admin_configured": admin_configured,
            "connected": True,
            "url": url,
        }
    except Exception as error:
        logger.warning("Falha ao verificar conexão com Supabase: %s", error)
        return {
            "configured": True,
            "admin_configured": admin_configured,
            "connected": False,
            "url": url,
            "error": str(error),
        }


def sync_user_to_supabase(
    *,
    nome: str,
    email: str,
    senha: str | None = None,
    provedor: str = "local",
    nivel_programacao: str | None = None,
    bio: str | None = None,
    github_url: str | None = None,
    instagram_url: str | None = None,
) -> None:
    """Espelha criação/atualização de usuário no PostgreSQL do Supabase."""
    if not is_supabase_admin_configured():
        return
    try:
        client = get_supabase_admin()
        existing = (
            client.table("usuarios")
            .select("id")
            .eq("email", email.lower())
            .limit(1)
            .execute()
        )
        payload = {"nome": nome, "email": email.lower(), "provedor": provedor}
        if senha is not None:
            payload["senha"] = senha
        if nivel_programacao is not None:
            payload["nivel_programacao"] = nivel_programacao
        if bio is not None:
            payload["bio"] = bio
        if github_url is not None:
            payload["github_url"] = github_url
        if instagram_url is not None:
            payload["instagram_url"] = instagram_url

        if existing.data:
            payload.pop("email", None)
            client.table("usuarios").update(payload).eq("id", existing.data[0]["id"]).execute()
        elif senha is not None:
            client.table("usuarios").insert(payload).execute()
    except Exception as error:
        logger.warning("Falha ao sincronizar usuário com Supabase: %s", error)


def sync_login_to_supabase(email: str, metodo: str = "E-mail e Senha") -> None:
    """Registra histórico de login no PostgreSQL do Supabase."""
    if not is_supabase_admin_configured():
        return
    try:
        client = get_supabase_admin()
        user_res = (
            client.table("usuarios")
            .select("id")
            .eq("email", email.lower())
            .limit(1)
            .execute()
        )
        if not user_res.data:
            return
        client.table("historico_login").insert(
            {"usuario_id": user_res.data[0]["id"], "metodo": metodo}
        ).execute()
    except Exception as error:
        logger.warning("Falha ao registrar login no Supabase: %s", error)


def sync_gamification_to_supabase(
    email: str,
    xp: int,
    licoes_concluidas: int,
    sequencia: int,
    ranking_opt_in: bool,
) -> None:
    """Sincroniza XP, lições e streak do usuário com o PostgreSQL do Supabase."""
    if not is_supabase_admin_configured():
        return
    try:
        client = get_supabase_admin()
        user_res = (
            client.table("usuarios")
            .select("id")
            .eq("email", email.lower())
            .limit(1)
            .execute()
        )
        if not user_res.data:
            return
        client.table("progresso_gamificacao").upsert(
            {
                "usuario_id": user_res.data[0]["id"],
                "xp": xp,
                "licoes_concluidas": licoes_concluidas,
                "sequencia": sequencia,
                "ranking_opt_in": int(bool(ranking_opt_in)),
            }
        ).execute()
    except Exception as error:
        logger.warning("Falha ao sincronizar gamificação no Supabase: %s", error)
