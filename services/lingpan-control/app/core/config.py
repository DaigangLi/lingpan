from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "lingpan-control"
    API_V1_STR: str = "/api/v1"
    
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://lingpan:lingpan123@localhost:5432/lingpan_db"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # Security
    SECRET_KEY: str = "dev-secret-key-change-in-production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7
    
    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()
