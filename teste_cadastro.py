import os
from getpass import getpass
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()
supabase = create_client(
    os.environ["SUPABASE_URL"],
    os.environ["SUPABASE_PUBLISHABLE_KEY"],
)

email = input("E-mail: ")
senha = getpass("Senha (não aparece ao digitar): ")

try:
    resposta = supabase.auth.sign_up({"email": email, "password": senha})
    print("Cadastro enviado para", resposta.user.email)
except Exception as erro:
    print("Erro:", erro)