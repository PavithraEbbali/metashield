from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    openmetadata_url: str = "http://localhost:8585"
    openmetadata_auth_token: str = ""
    slack_webhook_url: str = ""
    llm_api_key: str = ""

    class Config:
        env_file = ".env"

settings = Settings()