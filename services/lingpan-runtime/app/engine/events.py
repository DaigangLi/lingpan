import asyncio
import json
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime

logger = logging.getLogger(__name__)

class RuntimeEvent:
    """标准 SSE 事件载荷"""
    def __init__(self, event_type: str, data: Dict[str, Any]):
        self.event_type = event_type
        self.data = data
        if "timestamp" not in self.data:
            self.data["timestamp"] = datetime.utcnow().isoformat()

    def to_sse(self) -> str:
        return f"event: {self.event_type}\ndata: {json.dumps(self.data, ensure_ascii=False)}\n\n"

class StreamEventQueue:
    """每个会话独立的异步事件流队列，支持 AgentScope 异步发布与 SSE 消费"""
    def __init__(self):
        self.queue: asyncio.Queue[Optional[RuntimeEvent]] = asyncio.Queue()

    async def emit(self, event_type: str, **kwargs):
        event = RuntimeEvent(event_type, kwargs)
        await self.queue.put(event)

    async def finish(self):
        """通知流结束"""
        await self.queue.put(None)

    async def __aiter__(self):
        while True:
            event = await self.queue.get()
            if event is None:
                break
            yield event.to_sse()
