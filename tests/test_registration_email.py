import os
import re
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch


REPOSITORY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMPORT_DATABASE = tempfile.TemporaryDirectory()
ORIGINAL_DIRECTORY = os.getcwd()
os.environ["DATABASE_URL"] = "sqlite://test"
sys.path.insert(0, REPOSITORY)
os.chdir(IMPORT_DATABASE.name)
import app as application
os.chdir(ORIGINAL_DIRECTORY)


class RegistrationEmailTestCase(unittest.TestCase):
    def setUp(self):
        self.database_directory = tempfile.TemporaryDirectory()
        self.previous_database_path = application.DB_PATH
        application.DB_PATH = os.path.join(self.database_directory.name, "registration.sqlite3")
        application.init_db()
        application.app.config.update(TESTING=True)
        self.client = application.app.test_client()

    def tearDown(self):
        application.DB_PATH = self.previous_database_path
        self.database_directory.cleanup()

    def start_registration(self):
        with patch.object(
            application,
            "smtp_settings",
            return_value=("smtp.example.invalid", 587, "sender", "password", "sender@example.invalid"),
        ), patch.object(application, "send_registration_code_email") as send_email:
            response = self.client.post(
                "/cadastro",
                data={
                    "nome": "Ada Lovelace",
                    "email": "ada@example.invalid",
                    "senha": "senha-segura-123",
                    "confirmar_senha": "senha-segura-123",
                },
                follow_redirects=True,
            )

        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Confirme seu e-mail", response.data)
        csrf = re.search(rb'name="csrf_token" value="([^"]+)"', response.data).group(1).decode()
        return send_email.call_args.args[1], csrf

    def test_account_is_created_only_after_correct_email_code(self):
        code, csrf = self.start_registration()
        conn = application.get_db()
        self.assertIsNone(conn.execute("SELECT id FROM usuarios WHERE email = ?", ("ada@example.invalid",)).fetchone())
        self.assertEqual(
            conn.execute("SELECT tentativas FROM cadastros_pendentes WHERE email = ?", ("ada@example.invalid",)).fetchone()["tentativas"],
            0,
        )
        conn.close()

        response = self.client.post(
            "/verificar-email",
            data={"codigo": "000000" if code != "000000" else "000001", "csrf_token": csrf},
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn(b"O c\xc3\xb3digo informado est\xc3\xa1 incorreto.", response.data)

        response = self.client.post(
            "/verificar-email",
            data={"codigo": code, "csrf_token": csrf},
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"E-mail confirmado", response.data)

        conn = application.get_db()
        self.assertIsNotNone(conn.execute("SELECT id FROM usuarios WHERE email = ?", ("ada@example.invalid",)).fetchone())
        self.assertIsNone(conn.execute("SELECT email FROM cadastros_pendentes WHERE email = ?", ("ada@example.invalid",)).fetchone())
        conn.close()

    def test_expired_code_is_rejected_without_creating_account(self):
        code, csrf = self.start_registration()
        expired_at = (datetime.now(timezone.utc) - timedelta(minutes=1)).isoformat()
        conn = application.get_db()
        conn.execute(
            "UPDATE cadastros_pendentes SET expira_em = ? WHERE email = ?",
            (expired_at, "ada@example.invalid"),
        )
        conn.commit()
        conn.close()

        response = self.client.post(
            "/verificar-email",
            data={"codigo": code, "csrf_token": csrf},
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn(b"O c\xc3\xb3digo expirou", response.data)

        conn = application.get_db()
        self.assertIsNone(conn.execute("SELECT id FROM usuarios WHERE email = ?", ("ada@example.invalid",)).fetchone())
        conn.close()

    def test_five_incorrect_codes_remove_pending_registration(self):
        code, csrf = self.start_registration()
        wrong_code = "999999" if code != "999999" else "999998"
        for attempt in range(5):
            response = self.client.post(
                "/verificar-email",
                data={"codigo": wrong_code, "csrf_token": csrf},
            )
            self.assertEqual(response.status_code, 429 if attempt == 4 else 400)

        self.assertIn(b"Limite de tentativas atingido", response.data)
        conn = application.get_db()
        self.assertIsNone(conn.execute("SELECT id FROM usuarios WHERE email = ?", ("ada@example.invalid",)).fetchone())
        self.assertIsNone(conn.execute("SELECT email FROM cadastros_pendentes WHERE email = ?", ("ada@example.invalid",)).fetchone())
        conn.close()

    def test_failed_email_delivery_does_not_leave_pending_account(self):
        with patch.object(
            application,
            "smtp_settings",
            return_value=("smtp.example.invalid", 587, "sender", "password", "sender@example.invalid"),
        ), patch.object(
            application,
            "send_registration_code_email",
            side_effect=application.smtplib.SMTPException("delivery failed"),
        ):
            response = self.client.post(
                "/cadastro",
                data={
                    "nome": "Ada Lovelace",
                    "email": "ada@example.invalid",
                    "senha": "senha-segura-123",
                    "confirmar_senha": "senha-segura-123",
                },
            )

        self.assertEqual(response.status_code, 503)
        conn = application.get_db()
        self.assertIsNone(conn.execute("SELECT id FROM usuarios WHERE email = ?", ("ada@example.invalid",)).fetchone())
        self.assertIsNone(conn.execute("SELECT email FROM cadastros_pendentes WHERE email = ?", ("ada@example.invalid",)).fetchone())
        conn.close()

    def test_native_api_sends_and_verifies_registration_code(self):
        with patch.object(
            application,
            "smtp_settings",
            return_value=("smtp.example.invalid", 587, "sender", "password", "sender@example.invalid"),
        ), patch.object(application, "send_registration_code_email") as send_email:
            response = self.client.post(
                "/api/cadastro",
                json={
                    "nome": "Ada Lovelace",
                    "email": "ada@example.invalid",
                    "senha": "senha-segura-123",
                    "confirmar_senha": "senha-segura-123",
                },
            )

        self.assertEqual(response.status_code, 202)
        code = send_email.call_args.args[1]
        conn = application.get_db()
        self.assertIsNone(conn.execute("SELECT id FROM usuarios WHERE email = ?", ("ada@example.invalid",)).fetchone())
        conn.close()

        response = self.client.post(
            "/api/verificar-email",
            json={"email": "ada@example.invalid", "codigo": code},
        )
        self.assertEqual(response.status_code, 201)
        self.assertIn("E-mail confirmado", response.get_json()["message"])

        conn = application.get_db()
        self.assertIsNotNone(conn.execute("SELECT id FROM usuarios WHERE email = ?", ("ada@example.invalid",)).fetchone())
        conn.close()

    def test_native_api_rejects_non_string_registration_fields(self):
        response = self.client.post(
            "/api/cadastro",
            json={
                "nome": {"value": "Ada"},
                "email": "ada@example.invalid",
                "senha": "senha-segura-123",
                "confirmar_senha": "senha-segura-123",
            },
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("inválidos", response.get_json()["error"])


if __name__ == "__main__":
    unittest.main()
