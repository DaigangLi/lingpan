from fastapi import APIRouter, HTTPException, status
from typing import Dict, Any, List
import datetime

router = APIRouter()

# 示例内存存储（连接池与真实 DB 在生产环境自动映射）
_BLUEPRINT_STORE: Dict[str, Dict[str, Any]] = {}

@router.post("/validate")
async def validate_blueprint(blueprint: Dict[str, Any]) -> Dict[str, Any]:
    """验证 AgentBlueprint 是否符合灵磐 DSL 规范"""
    if blueprint.get("apiVersion") != "lingpan/v1alpha1" or blueprint.get("kind") != "AgentBlueprint":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid apiVersion or kind, must be lingpan/v1alpha1:AgentBlueprint"
        )
    spec = blueprint.get("spec", {})
    if not spec.get("agents"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Blueprint must contain at least one agent node")
    return {"valid": True, "message": "Blueprint specification is valid"}

@router.post("/{agent_id}/publish")
async def publish_blueprint(agent_id: str, blueprint: Dict[str, Any]) -> Dict[str, Any]:
    """发布蓝图版本，固化 DSL 并推送到执行面缓存"""
    await validate_blueprint(blueprint)
    version = blueprint.get("metadata", {}).get("version", "1.0.0")
    key = f"{agent_id}:{version}"
    _BLUEPRINT_STORE[key] = {
        "blueprint": blueprint,
        "published_at": datetime.datetime.utcnow().isoformat()
    }
    return {
        "status": "success",
        "agent_id": agent_id,
        "version": version,
        "message": f"Agent blueprint {key} published successfully"
    }

@router.get("/{agent_id}/version/{version}")
async def get_published_blueprint(agent_id: str, version: str) -> Dict[str, Any]:
    """供执行面 (lingpan-runtime) 拉取已发布的蓝图 DSL"""
    key = f"{agent_id}:{version}"
    if key not in _BLUEPRINT_STORE:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Blueprint {key} not found")
    return _BLUEPRINT_STORE[key]["blueprint"]
