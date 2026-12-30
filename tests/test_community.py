import os
import hashlib
import re
import sys
import tempfile
import unittest
from urllib.parse import parse_qs, urlsplit
from unittest.mock import patch

from werkzeug.security import check_password_hash


REPOSITORY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMPORT_DATABASE = tempfile.TemporaryDirectory()
ORIGINAL_DIRECTORY = os.getcwd()
os.environ["DATABASE_URL"] = "sqlite://test"
sys.path.insert(0, REPOSITORY)
os.chdir(IMPORT_DATABASE.name)
import app as application
os.chdir(ORIGINAL_DIRECTORY)


class CommunityTestCase(unittest.TestCase):
    def setUp(self):
        self.database_directory = tempfile.TemporaryDirectory()
        self.previous_database_path = application.DB_PATH
        application.DB_PATH = os.path.join(self.database_directory.name, "community.sqlite3")
        application.init_db()
        application.app.config.update(TESTING=True)

        conn = application.get_db()
        self.ada_id = conn.execute(
            "INSERT INTO usuarios (nome, email, senha, nivel_programacao) VALUES (?, ?, ?, ?)",
            ("Ada Aluna", "ada@example.invalid", "test", "Iniciante"),
        ).lastrowid
        self.linus_id = conn.execute(
            "INSERT INTO usuarios (nome, email, senha, nivel_programacao) VALUES (?, ?, ?, ?)",
            ("Linus Estudante", "linus@example.invalid", "test", "Intermediário"),
        ).lastrowid
        conn.commit()
        conn.close()

    def tearDown(self):
        application.DB_PATH = self.previous_database_path
        self.database_directory.cleanup()

    def signed_in_client(self, user_id):
        client = application.app.test_client()
        with client.session_transaction() as user_session:
            user_session["usuario_id"] = user_id
        page = client.get("/comunidade")
        self.assertEqual(page.status_code, 200)
        token = re.search(rb'name="csrf_token" value="([^"]+)"', page.data).group(1).decode()
        return client, token

    def test_learning_page_identifies_the_signed_in_user(self):
        for user_id in (self.ada_id, self.linus_id):
            client = application.app.test_client()
            with client.session_transaction() as user_session:
                user_session["usuario_id"] = user_id

            response = client.get("/app")

            self.assertEqual(response.status_code, 200)
            self.assertIn(f'data-user-id="{user_id}"'.encode(), response.data)
            self.assertIn(b'id="lesson-search-input"', response.data)
            self.assertIn(b'id="review-card-title"', response.data)
            self.assertIn(b'https://doi.org/10.1037/0033-2909.132.3.354', response.data)
            self.assertIn(b'type="module"', response.data)

    def test_mobile_launch_screen_is_rendered_on_login_and_learning_pages(self):
        login_page = application.app.test_client().get("/")
        self.assertIn(b'id="app-launch-screen"', login_page.data)
        self.assertIn(b"launch-screen.js", login_page.data)

        client = application.app.test_client()
        with client.session_transaction() as user_session:
            user_session["usuario_id"] = self.ada_id

        learning_page = client.get("/app")
        self.assertEqual(learning_page.status_code, 200)
        self.assertIn(b'id="app-launch-screen"', learning_page.data)
        self.assertIn(b"launch-screen.css", learning_page.data)

    def test_password_cannot_be_reset_by_knowing_only_the_email(self):
        client = application.app.test_client()
        page = client.get("/recuperar-senha")
        csrf = re.search(rb'name="csrf_token" value="([^"]+)"', page.data).group(1).decode()

        with patch.dict(os.environ, {}, clear=True):
            response = client.post(
                "/recuperar-senha",
                data={
                    "email": "ada@example.invalid",
                    "nova_senha": "attacker-password",
                    "confirmar_senha": "attacker-password",
                    "csrf_token": csrf,
                },
            )

        self.assertEqual(response.status_code, 503)
        conn = application.get_db()
        self.assertEqual(
            conn.execute("SELECT senha FROM usuarios WHERE id = ?", (self.ada_id,)).fetchone()[0],
            "test",
        )
        conn.close()

    def test_password_reset_requires_and_consumes_one_time_email_token(self):
        client = application.app.test_client()
        page = client.get("/recuperar-senha")
        csrf = re.search(rb'name="csrf_token" value="([^"]+)"', page.data).group(1).decode()
        smtp_settings = {
            "PUBLIC_APP_URL": "https://startdev.example",
            "SMTP_HOST": "smtp.example.invalid",
            "SMTP_PORT": "587",
            "SMTP_USERNAME": "sender@example.invalid",
            "SMTP_PASSWORD": "test-password",
            "SMTP_SENDER": "sender@example.invalid",
        }

        with patch.dict(os.environ, smtp_settings):
            with patch.object(application, "send_password_reset_email") as send_email:
                response = client.post(
                    "/recuperar-senha",
                    data={"email": "ada@example.invalid", "csrf_token": csrf},
                )

        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Se o e-mail estiver cadastrado", response.data)
        reset_url = send_email.call_args.args[1]
        token = parse_qs(urlsplit(reset_url).query)["token"][0]
        conn = application.get_db()
        stored_hash = conn.execute(
            "SELECT token_hash FROM redefinicoes_senha WHERE usuario_id = ?",
            (self.ada_id,),
        ).fetchone()["token_hash"]
        conn.close()
        self.assertEqual(stored_hash, hashlib.sha256(token.encode()).hexdigest())

        reset_page = client.get(f"/recuperar-senha?token={token}")
        reset_csrf = re.search(rb'name="csrf_token" value="([^"]+)"', reset_page.data).group(1).decode()
        response = client.post(
            "/recuperar-senha",
            data={
                "token": token,
                "csrf_token": reset_csrf,
                "nova_senha": "nova-senha-segura",
                "confirmar_senha": "nova-senha-segura",
            },
        )
        self.assertEqual(response.status_code, 200)
        conn = application.get_db()
        password_hash = conn.execute(
            "SELECT senha FROM usuarios WHERE id = ?",
            (self.ada_id,),
        ).fetchone()["senha"]
        self.assertTrue(check_password_hash(password_hash, "nova-senha-segura"))
        self.assertEqual(
            conn.execute(
                "SELECT COUNT(*) FROM redefinicoes_senha WHERE usuario_id = ?",
                (self.ada_id,),
            ).fetchone()[0],
            0,
        )
        conn.close()
        self.assertEqual(client.get(f"/recuperar-senha?token={token}").status_code, 400)

    def test_expired_password_reset_link_is_rejected_and_removed(self):
        client = application.app.test_client()
        page = client.get("/recuperar-senha")
        csrf = re.search(rb'name="csrf_token" value="([^"]+)"', page.data).group(1).decode()
        smtp_settings = {
            "PUBLIC_APP_URL": "https://startdev.example",
            "SMTP_HOST": "smtp.example.invalid",
            "SMTP_PORT": "587",
            "SMTP_USERNAME": "sender@example.invalid",
            "SMTP_PASSWORD": "test-password",
            "SMTP_SENDER": "sender@example.invalid",
        }

        with patch.dict(os.environ, smtp_settings):
            with patch.object(application, "send_password_reset_email") as send_email:
                client.post(
                    "/recuperar-senha",
                    data={"email": "ada@example.invalid", "csrf_token": csrf},
                )

        token = parse_qs(urlsplit(send_email.call_args.args[1]).query)["token"][0]
        conn = application.get_db()
        conn.execute(
            "UPDATE redefinicoes_senha SET expira_em = ? WHERE usuario_id = ?",
            ("2000-01-01T00:00:00+00:00", self.ada_id),
        )
        conn.commit()
        conn.close()

        response = client.get(f"/recuperar-senha?token={token}")

        self.assertEqual(response.status_code, 400)
        conn = application.get_db()
        self.assertEqual(
            conn.execute(
                "SELECT COUNT(*) FROM redefinicoes_senha WHERE usuario_id = ?",
                (self.ada_id,),
            ).fetchone()[0],
            0,
        )
        conn.close()

    def test_projects_are_private_until_published(self):
        ada, ada_csrf = self.signed_in_client(self.ada_id)
        linus, _ = self.signed_in_client(self.linus_id)

        ada.post(
            "/comunidade/projetos/criar",
            data={
                "titulo": "Rascunho privado",
                "descricao": "Um projeto ainda em construção",
                "csrf_token": ada_csrf,
            },
        )
        conn = application.get_db()
        private_project_id = conn.execute(
            "SELECT id FROM projetos WHERE titulo = 'Rascunho privado'"
        ).fetchone()["id"]
        conn.close()
        response = linus.get("/comunidade")
        self.assertNotIn(b"Rascunho privado", response.data)
        ada.post(
            f"/comunidade/projetos/{private_project_id}/visibilidade",
            data={"publico": "1", "csrf_token": ada_csrf},
        )
        self.assertIn(b"Rascunho privado", linus.get("/comunidade").data)
        ada.post(
            f"/comunidade/projetos/{private_project_id}/visibilidade",
            data={"publico": "0", "csrf_token": ada_csrf},
        )
        self.assertNotIn(b"Rascunho privado", linus.get("/comunidade").data)

        ada.post(
            "/comunidade/projetos/criar",
            data={
                "titulo": "Site compartilhado",
                "descricao": "Meu primeiro projeto publicado",
                "tecnologias": "HTML, CSS",
                "publico": "on",
                "csrf_token": ada_csrf,
            },
        )
        response = linus.get(f"/comunidade?perfil={self.ada_id}")
        self.assertIn(b"Se\xc3\xa7\xc3\xb5es do perfil", response.data)
        self.assertIn(b"Projetos de Ada Aluna", response.data)
        self.assertIn(b"Site compartilhado", response.data)
        self.assertNotIn(b"Rascunho privado", response.data)
        response = ada.get(f"/comunidade?perfil={self.ada_id}&aba=portfolio")
        self.assertIn(b"Site compartilhado", response.data)
        self.assertIn(b"Rascunho privado", response.data)
        self.assertIn(b"Privado", response.data)

    def test_posts_follow_friendships_and_study_groups(self):
        ada, ada_csrf = self.signed_in_client(self.ada_id)
        linus, linus_csrf = self.signed_in_client(self.linus_id)

        ada.post(
            "/comunidade/publicacoes/criar",
            data={"texto": "Uma dica para estudar Python", "csrf_token": ada_csrf},
        )
        linus.post(
            "/comunidade/publicacoes/criar",
            data={"texto": "Uma publicação de Linus", "csrf_token": linus_csrf},
        )
        profile_posts = linus.get(
            f"/comunidade?perfil={self.ada_id}&aba=publicacoes"
        )
        self.assertIn(b"Publica\xc3\xa7\xc3\xb5es de Ada Aluna", profile_posts.data)
        self.assertIn(b"Uma dica para estudar Python", profile_posts.data)
        self.assertNotIn(b"Uma publica\xc3\xa7\xc3\xa3o de Linus", profile_posts.data)
        conn = application.get_db()
        post_id = conn.execute("SELECT id FROM publicacoes").fetchone()["id"]
        conn.close()

        linus.post(
            f"/comunidade/publicacoes/{post_id}/curtir",
            data={"csrf_token": linus_csrf},
        )
        linus.post(
            f"/comunidade/publicacoes/{post_id}/comentar",
            data={"texto": "Obrigado pela dica!", "csrf_token": linus_csrf},
        )
        response = linus.get("/comunidade")
        self.assertIn(b"Curtido", response.data)
        self.assertIn(b"Obrigado pela dica!", response.data)

        linus.post(
            f"/comunidade/usuarios/{self.ada_id}/seguir",
            data={"csrf_token": linus_csrf},
        )
        linus.post(
            f"/comunidade/usuarios/{self.ada_id}/amizade",
            data={"csrf_token": linus_csrf},
        )
        self.assertIn(b"Pedido enviado", linus.get("/comunidade").data)
        self.assertIn(b"Pedidos recebidos", ada.get("/comunidade").data)

        conn = application.get_db()
        friendship_id = conn.execute("SELECT id FROM amizades").fetchone()["id"]
        conn.close()
        ada.post(
            f"/comunidade/amizades/{friendship_id}/aceitar",
            data={"csrf_token": ada_csrf},
        )
        self.assertIn(b"Amigos", linus.get("/comunidade").data)

        ada.post(
            "/comunidade/grupos/criar",
            data={
                "nome": "Clube de Python",
                "descricao": "Estudar e praticar em conjunto",
                "csrf_token": ada_csrf,
            },
        )
        conn = application.get_db()
        group_id = conn.execute("SELECT id FROM grupos_estudo").fetchone()["id"]
        conn.close()
        linus.post(
            f"/comunidade/grupos/{group_id}/participar",
            data={"csrf_token": linus_csrf},
        )

        conn = application.get_db()
        self.assertEqual(
            conn.execute(
                "SELECT COUNT(*) FROM curtidas WHERE publicacao_id = ? AND usuario_id = ?",
                (post_id, self.linus_id),
            ).fetchone()[0],
            1,
        )
        self.assertEqual(
            conn.execute(
                "SELECT COUNT(*) FROM comentarios WHERE publicacao_id = ?",
                (post_id,),
            ).fetchone()[0],
            1,
        )
        self.assertEqual(
            conn.execute(
                "SELECT COUNT(*) FROM seguidores WHERE seguidor_id = ? AND seguido_id = ?",
                (self.linus_id, self.ada_id),
            ).fetchone()[0],
            1,
        )
        self.assertEqual(
            conn.execute("SELECT status FROM amizades WHERE id = ?", (friendship_id,)).fetchone()[0],
            "accepted",
        )
        self.assertEqual(
            conn.execute(
                "SELECT COUNT(*) FROM membros_grupo WHERE grupo_id = ? AND usuario_id = ?",
                (group_id, self.linus_id),
            ).fetchone()[0],
            1,
        )
        conn.close()
        linus.post(
            f"/comunidade/grupos/{group_id}/sair",
            data={"csrf_token": linus_csrf},
        )
        conn = application.get_db()
        self.assertEqual(
            conn.execute(
                "SELECT COUNT(*) FROM membros_grupo WHERE grupo_id = ? AND usuario_id = ?",
                (group_id, self.linus_id),
            ).fetchone()[0],
            0,
        )
        conn.close()

    def test_csrf_validation_and_project_ownership(self):
        ada, ada_csrf = self.signed_in_client(self.ada_id)
        linus, linus_csrf = self.signed_in_client(self.linus_id)
        response = ada.post(
            "/comunidade/projetos/criar",
            data={
                "titulo": "Projeto protegido",
                "descricao": "Somente a autora pode alterar",
                "publico": "on",
                "csrf_token": ada_csrf,
            },
        )
        self.assertEqual(response.status_code, 302)

        conn = application.get_db()
        project_id = conn.execute("SELECT id FROM projetos").fetchone()["id"]
        conn.close()
        response = linus.post(
            f"/comunidade/projetos/{project_id}/visibilidade",
            data={"publico": "0", "csrf_token": linus_csrf},
        )
        self.assertEqual(response.status_code, 404)
        response = linus.post(
            f"/comunidade/projetos/{project_id}/excluir",
            data={"csrf_token": linus_csrf},
        )
        self.assertEqual(response.status_code, 404)

        response = ada.post(
            "/comunidade/publicacoes/criar",
            data={"texto": "Não autorizado sem token"},
        )
        self.assertEqual(response.status_code, 302)
        conn = application.get_db()
        self.assertEqual(conn.execute("SELECT COUNT(*) FROM publicacoes").fetchone()[0], 0)
        self.assertEqual(conn.execute("SELECT publico FROM projetos WHERE id = ?", (project_id,)).fetchone()[0], 1)
        conn.close()

        ada.post(
            f"/comunidade/projetos/{project_id}/visibilidade",
            data={"publico": "0", "csrf_token": ada_csrf},
        )
        self.assertNotIn(b"Projeto protegido", linus.get("/comunidade").data)
        ada.post(
            f"/comunidade/projetos/{project_id}/visibilidade",
            data={"publico": "1", "csrf_token": ada_csrf},
        )
        self.assertIn(b"Projeto protegido", linus.get("/comunidade").data)
        ada.post(
            f"/comunidade/projetos/{project_id}/excluir",
            data={"csrf_token": ada_csrf},
        )
        conn = application.get_db()
        self.assertEqual(conn.execute("SELECT COUNT(*) FROM projetos").fetchone()[0], 0)
        conn.close()

        response = ada.post(
            "/comunidade/projetos/criar",
            data={
                "titulo": "Link inseguro",
                "descricao": "Não aceitar esquemas executáveis",
                "url": "javascript:alert(1)",
                "csrf_token": ada_csrf,
            },
            follow_redirects=True,
        )
        self.assertIn(b"HTTP ou HTTPS", response.data)


    def test_follow_and_friend_requests_can_be_reversed(self):
        ada, ada_csrf = self.signed_in_client(self.ada_id)
        linus, linus_csrf = self.signed_in_client(self.linus_id)

        linus.post(
            f"/comunidade/usuarios/{self.ada_id}/seguir",
            data={"csrf_token": linus_csrf},
        )
        linus.post(
            f"/comunidade/usuarios/{self.ada_id}/seguir",
            data={"csrf_token": linus_csrf},
        )
        conn = application.get_db()
        self.assertEqual(conn.execute("SELECT COUNT(*) FROM seguidores").fetchone()[0], 0)
        conn.close()

        ada.post(
            f"/comunidade/usuarios/{self.linus_id}/amizade",
            data={"csrf_token": ada_csrf},
        )
        conn = application.get_db()
        friendship_id = conn.execute("SELECT id FROM amizades").fetchone()["id"]
        conn.close()
        linus.post(
            f"/comunidade/amizades/{friendship_id}/recusar",
            data={"csrf_token": linus_csrf},
        )
        conn = application.get_db()
        self.assertEqual(conn.execute("SELECT COUNT(*) FROM amizades").fetchone()[0], 0)
        conn.close()

        linus.post(
            f"/comunidade/usuarios/{self.ada_id}/amizade",
            data={"csrf_token": linus_csrf},
        )
        conn = application.get_db()
        friendship_id = conn.execute("SELECT id FROM amizades").fetchone()["id"]
        conn.close()
        linus.post(
            f"/comunidade/amizades/{friendship_id}/cancelar",
            data={"csrf_token": linus_csrf},
        )
        conn = application.get_db()
        self.assertEqual(conn.execute("SELECT COUNT(*) FROM amizades").fetchone()[0], 0)
        conn.close()

        linus.post(
            f"/comunidade/usuarios/{self.ada_id}/amizade",
            data={"csrf_token": linus_csrf},
        )
        conn = application.get_db()
        friendship_id = conn.execute("SELECT id FROM amizades").fetchone()["id"]
        conn.close()
        ada.post(
            f"/comunidade/amizades/{friendship_id}/aceitar",
            data={"csrf_token": ada_csrf},
        )
        linus.post(
            f"/comunidade/amizades/{friendship_id}/remover",
            data={"csrf_token": linus_csrf},
        )
        conn = application.get_db()
        self.assertEqual(conn.execute("SELECT COUNT(*) FROM amizades").fetchone()[0], 0)
        conn.close()

        ada.post(
            f"/comunidade/usuarios/{self.linus_id}/amizade",
            data={"csrf_token": ada_csrf},
        )
        linus.post(
            f"/comunidade/usuarios/{self.ada_id}/amizade",
            data={"csrf_token": linus_csrf},
        )
        conn = application.get_db()
        self.assertEqual(conn.execute("SELECT COUNT(*) FROM amizades").fetchone()[0], 1)
        self.assertEqual(conn.execute("SELECT status FROM amizades").fetchone()[0], "accepted")
        conn.close()

if __name__ == "__main__":
    unittest.main()
