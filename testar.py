import os
from dotenv import load_dotenv
from flask import Flask, request
from supabase import create_client

load_dotenv()
app = Flask(__name__)

@app.route("/", methods=["GET", "POST"])
def cadastro():
    if request.method == "POST":
        try:
            cliente = create_client(os.getenv("SUPABASE_URL"), os.getenv("SUPABASE_KEY"))
            cliente.auth.sign_up({
                "email": request.form["email"],
                "password": request.form["senha"]
            })
            return "Cadastro enviado!"
        except Exception as erro:
            return f"Erro: {erro}"

    return """
    <form method="post">
      <input type="email" name="email" placeholder="E-mail" required>
      <input type="password" name="senha" placeholder="Senha" minlength="6" required>
      <button>Cadastrar</button>
    </form>
    """

app.run(debug=True, port=5001)