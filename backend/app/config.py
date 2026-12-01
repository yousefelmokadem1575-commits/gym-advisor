from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    database_url: str = "sqlite:///./gym.db"
    jwt_secret: str = "dev-secret-change-me"
    jwt_hours: int = 24 * 14
    cors_origins: str = "http://localhost:5173"
    llm_api_key: str = ""
    llm_base_url: str = "https://api.openai.com/v1"
    llm_model: str = "gpt-4o-mini"
    usda_api_key: str = ""
    # Password-reset email (SMTP). Leave smtp_host empty in development: the code is then printed in the server log.
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""  # e.g. "Gym Advisor <no-reply@yourdomain.com>"
    smtp_ssl: bool = False  # True for port 465, False uses STARTTLS
    reset_code_minutes: int = 15
    dev_show_reset_code: bool = False  # development only: return the code in the API response when SMTP is not set
    youtube_api_key: str = ""  # optional: enables /exercises/{slug}/videos/refresh (server side only, never sent to the browser)


settings = Settings()
