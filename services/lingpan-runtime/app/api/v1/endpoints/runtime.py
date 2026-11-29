from fastapi import APIRouter, HTTPException, Request, Body
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Dict, Any, Optional
import httpx
import asyncio

from app.core.config import settings
from app.engine.parser import BlueprintParser
from app.engine.events import StreamEventQueue
from app.engine.orchestrator import AgentScopeOrchestrator

router = APIRouter()

class RunRequest(BaseModel):
    agent_id: str
    version: str = "1.0.0"
    session_id: str
    user_input: str
    stream: bool = True
    blueprint_override: Optional[Dict[str, Any]] = None

@router.post("/chat")
async def run_chat(request: RunRequest):
    """
    核心 SSE 流式对话端点：
    1. 拉取或读取传入的 DSL 蓝图
    2. 基于 AgentScope 2.0.12 编排器驱动执行
    3. 通过异步 StreamEventQueue 保证 SSE 零延迟长连接推流
    """
    blueprint = request.blueprint_override
    if not blueprint:
        # 从 lingpan-control 拉取已发布的蓝图
        url = f"{settings.CONTROL_PLANE_URL}/api/v1/blueprints/{request.agent_id}/version/{request.version}"
        try:
            async with httpx.AsyncClient() as client:
                res = await client.get(url, timeout=5.0)
                if res.status_code == 200:
                    blueprint = res.json()
        except Exception:
            pass

    # 默认兜底蓝图
    if not blueprint:
        blueprint = {
            "apiVersion": "lingpan/v1alpha1",
            "kind": "AgentBlueprint",
            "metadata": {"id": request.agent_id, "version": request.version, "workspaceId": "default"},
            "spec": {
                "topology": "multi_agent_hub",
                "memory": {"shortTerm": {"provider": "redis", "maxTurns": 20}},
                "agents": [
                    {
                        "name": "supervisor",
                        "role": "任务规划与调度总监",
                        "type": "ReActAgent",
                        "model": {"ref": "deepseek-v3", "contextWindow": 65536, "maxTokens": 4096},
                        "systemPrompt": "负责拆解用户任务并协调专业 Agent。"
                    },
                    {
                        "name": "data_analyst",
                        "role": "SQL 数据分析专家",
                        "type": "ReActAgent",
                        "model": {"ref": "qwen-coder-plus", "contextWindow": 32768},
                        "systemPrompt": "负责数据查询与分析。",
                        "tools": [{"type": "mcp", "serverRef": "mcp_sales_db"}]
                    }
                ],
                "orchestration": {"entryAgent": "supervisor", "maxRounds": 10}
            }
        }

    exec_ctx = BlueprintParser.parse(blueprint)
    event_queue = StreamEventQueue()
    orchestrator = AgentScopeOrchestrator(exec_ctx, event_queue)

    # 启动后台异步编排任务
    asyncio.create_task(orchestrator.run(request.session_id, request.user_input))

    # 返回长连接 SSE 迭代器
    return StreamingResponse(
        event_queue,
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )
