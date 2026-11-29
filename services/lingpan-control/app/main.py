from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1.endpoints import blueprints

app = FastAPI(
    title="LingPan Control Plane (灵磐控制面)",
    description="管理智能体元数据、工作空间、蓝图版本发布、资产库与租户治理",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health_check():
    return {"status": "ok", "service": settings.PROJECT_NAME}

app.include_router(blueprints.router, prefix=f"{settings.API_V1_STR}/blueprints", tags=["blueprints"])
