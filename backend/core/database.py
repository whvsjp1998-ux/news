from supabase import create_client, Client
from .config import get_settings

settings = get_settings()

_client: Client | None = None


def get_supabase() -> Client:
    global _client
    if _client is None:
        _client = create_client(settings.supabase_url, settings.supabase_key)
    return _client


def get_service_client() -> Client:
    key = settings.supabase_service_key or settings.supabase_key
    return create_client(settings.supabase_url, key)
