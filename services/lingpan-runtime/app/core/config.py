from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "lingpan-runtime"
    API_V1_STR: str = "/api/v1"
    
    # Control Plane URL
    CONTROL_PLANE_URL: str = "http://localhost:8000"
    
    # Redis Cluster/Sentinel for Session Locks and Short-term Memory
    REDIS_URL: str = "redis://localhost:6379/1"
    
    # Model Gateway (LiteLLM)
    MODEL_GATEWAY_URL: str = "http://localhost:4000"
    DEFAULT_API_KEY: str = "sk-lingpan-internal-key"
    
    # Vector Database Settings (Default: qdrant, can be replaced by milvus via config)
    VECTOR_DB_TYPE: str = "qdrant"
    QDRANT_HOST: str = "qdrant"
    QDRANT_PORT: int = 6333
    MILVUS_HOST: str = "milvus"
    MILVUS_PORT: int = 19530
    
    # Sandbox runner
    SANDBOX_POOL_URL: str = "http://localhost:9000"
    
    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()
