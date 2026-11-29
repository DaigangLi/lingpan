import asyncio
import json
from typing import AsyncGenerator, Dict, Any

class AgentRunner:
    """
    智能体运行时调度器：
    执行 ReAct / MsgHub 多智能体协同，产生规范的 SSE 事件流
    """

    def __init__(self, execution_context: Dict[str, Any]):
        self.ctx = execution_context

    async def execute_stream(self, session_id: str, user_input: str) -> AsyncGenerator[str, None]:
        entry_agent = self.ctx["entry_agent"]
        agents_map = self.ctx["agents_map"]
        topology = self.ctx["topology"]

        # 1. 产生会话开始事件
        yield f"event: run_start\ndata: {json.dumps({'sessionId': session_id, 'topology': topology, 'entryAgent': entry_agent})}\n\n"
        await asyncio.sleep(0.05)

        # 2. 模拟或调用输入安全护栏
        guardrails = self.ctx.get("guardrails", {})
        if "prompt_injection" in guardrails.get("inputCheck", []):
            yield f"event: guardrail_pass\ndata: {json.dumps({'check': 'prompt_injection', 'status': 'clean'})}\n\n"

        # 3. 产生主控 Agent 思考与调度事件
        yield f"event: agent_thought\ndata: {json.dumps({'agent': entry_agent, 'thought': f'Analyzing user request: {user_input}'})}\n\n"
        await asyncio.sleep(0.1)

        # 4. 如果是多智能体协同 (multi_agent_hub)
        if topology == "multi_agent_hub" and len(agents_map) > 1:
            for name, agent in agents_map.items():
                if name == entry_agent:
                    continue
                yield f"event: agent_handoff\ndata: {json.dumps({'from': entry_agent, 'to': name, 'reason': f'Delegating subtask to specialized {agent.get(\"role\")}'})}\n\n"
                await asyncio.sleep(0.1)
                
                # 模拟工具调用
                tools = agent.get("tools", [])
                if tools:
                    tool = tools[0]
                    yield f"event: tool_call\ndata: {json.dumps({'agent': name, 'tool': tool.get('toolRef') or tool.get('serverRef'), 'type': tool.get('type')})}\n\n"
                    await asyncio.sleep(0.1)
                    yield f"event: tool_result\ndata: {json.dumps({'agent': name, 'output': 'Tool executed successfully'})}\n\n"

        # 5. 模拟 Token 流式打字机输出
        response_chunks = [
            f"已为您通过【{entry_agent}】",
            "协同相关业务智能体完成处理。",
            "相关数据与分析结果已准备就绪。"
        ]
        for chunk in response_chunks:
            yield f"event: message_chunk\ndata: {json.dumps({'content': chunk})}\n\n"
            await asyncio.sleep(0.08)

        # 6. 完成事件
        yield f"event: run_end\ndata: {json.dumps({'status': 'completed', 'totalTokens': 156})}\n\n"
