import os
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

supabase = create_client(
    os.getenv("https://xjmrpexcbasugzhwjdbw.supabase.co"),
    os.getenv("sb_publishable_HnPSr8R6gYPL5wWnVxF80w_Ak0w7jAj")
)