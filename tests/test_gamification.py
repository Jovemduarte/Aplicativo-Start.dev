import os
import sys
import tempfile
import unittest


REPOSITORY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMPORT_DATABASE = tempfile.TemporaryDirectory()
ORIGINAL_DIRECTORY = os.getcwd()
os.environ["DATABASE_URL"] = "sqlite://test"
sys.path.insert(0, REPOSITORY)
os.chdir(IMPORT_DATABASE.name)
import app as application
os.chdir(ORIGINAL_DIRECTORY)


class GamificationApiTestCase(unittest.TestCase):
    def setUp(self):
        self.database_directory = tempfile.TemporaryDirectory()
        self.previous_database_path = application.DB_PATH
        application.DB_PATH = os.path.join(self.database_directory.name, "gamification.sqlite3")
        application.init_db()
        application.app.config.update(TESTING=True)

        conn = application.get_db()
        self.ada_id = conn.execute(
            "INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)",
            ("Ada Aluna", "ada@example.invalid", "test"),
        ).lastrowid
        self.linus_id = conn.execute(
            "INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)",
            ("Linus Estudante", "linus@example.invalid", "test"),
        ).lastrowid
        conn.commit()
        conn.close()

    def tearDown(self):
        application.DB_PATH = self.previous_database_path
        self.database_directory.cleanup()

    def signed_in_client(self, user_id, csrf="test-csrf-token"):
        client = application.app.test_client()
        with client.session_transaction() as user_session:
            user_session["usuario_id"] = user_id
            user_session["_csrf_token"] = csrf
        return client

    def post_progress(self, client, csrf, **overrides):
        payload = {
            "opt_in": True,
            "xp": 120,
            "lessons_completed": 4,
            "streak": 2,
        }
        payload.update(overrides)
        return client.post(
            "/api/gamification",
            json=payload,
            headers={"X-CSRF-Token": csrf},
        )

    def test_ranking_only_exposes_students_who_opted_in(self):
        ada_client = self.signed_in_client(self.ada_id)
        linus_client = self.signed_in_client(self.linus_id)
        self.assertEqual(self.post_progress(ada_client, "test-csrf-token", xp=300).status_code, 200)
        self.assertEqual(self.post_progress(linus_client, "test-csrf-token", xp=100).status_code, 200)

        ranking = linus_client.get("/api/gamification").get_json()

        self.assertEqual(ranking["current_rank"], 2)
        self.assertEqual([student["name"] for student in ranking["ranking"]], ["Ada", "Linus"])
        self.assertNotIn("email", ranking["ranking"][0])

        self.post_progress(ada_client, "test-csrf-token", opt_in=False, xp=300)
        ranking = linus_client.get("/api/gamification").get_json()
        self.assertEqual([student["name"] for student in ranking["ranking"]], ["Linus"])

    def test_ranking_requires_login_and_csrf_for_updates(self):
        self.assertEqual(application.app.test_client().get("/api/gamification").status_code, 401)

        client = self.signed_in_client(self.ada_id)
        missing_csrf = self.post_progress(client, "incorrect-token")
        self.assertEqual(missing_csrf.status_code, 400)
        self.assertEqual(self.post_progress(client, "test-csrf-token", xp=True).status_code, 400)

    def test_rank_is_private_until_the_student_opts_in(self):
        client = self.signed_in_client(self.ada_id)
        self.assertEqual(self.post_progress(client, "test-csrf-token", opt_in=False).status_code, 200)

        ranking = client.get("/api/gamification").get_json()

        self.assertFalse(ranking["opt_in"])
        self.assertIsNone(ranking["current_rank"])
        self.assertEqual(ranking["participants"], 0)
        self.assertEqual(ranking["ranking"], [])


if __name__ == "__main__":
    unittest.main()
