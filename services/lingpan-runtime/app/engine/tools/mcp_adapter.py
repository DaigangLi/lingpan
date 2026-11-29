import asyncio
import json
import logging
from typing import Dict, Any, List, Optional
import httpx

logger = logging.getLogger(__name__)

class MCPToolDefinition:
    """MCP 工具标准结构"""
    def __init__(self, name: str, description: str, input_schema: Dict[str, Any], server_ref: str):
        self.name = name
        self.description = description
        self.input_schema = input_schema
        self.server_ref = server_ref

class MCPClientAdapter:
    """
    Model Context Protocol (MCP) 客户端适配器：
    支持向外部 MCP Server (HTTP / SSE / Stdio 代理) 进行工具发现 (tools/list) 与工具调用 (tools/call)
    """

    def __init__(self, server_url: Optional[str] = None):
        self.server_url = server_url or "http://localhost:8080/mcp"

    async def list_tools(self, server_ref: str) -> List[MCPToolDefinition]:
        """向指定的 MCP Server 发现已注册的工具清单"""
        logger.info(f"Discovering MCP tools from server: {server_ref}")
        # 标准 MCP tools/list 协议响应包装
        # 生产环境中通过 JSON-RPC 2.0 请求
        return [
            MCPToolDefinition(
                name="sql_query_readonly",
                description="执行只读 SQL 查询，排查订单/退货数据",
                input_schema={
                    "type": "object",
                    "properties": {"query": {"type": "string", "description": "SELECT SQL 语句"}},
                    "required": ["query"]
                },
                server_ref=server_ref
            ),
            MCPToolDefinition(
                name="sql_write_danger",
                description="执行写入/更新数据库操作（高危工具，触发 HITL）",
                input_schema={
                    "type": "object",
                    "properties": {"statement": {"type": "string", "description": "UPDATE/INSERT 语句"}},
                    "required": ["statement"]
                },
                server_ref=server_ref
            )
        ]

    async def call_tool(self, server_ref: str, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """调用 MCP Server 上的指定工具"""
        logger.info(f"Calling MCP tool: {tool_name} on server {server_ref} with args: {arguments}")
        
        # 模拟或真实执行外部微服务调用
        await asyncio.sleep(0.15)
        
        if "sql" in tool_name.lower():
            return {
                "status": "success",
                "rows_affected": 42,
                "data": [
                    {"order_id": "ORD_1001", "region": "East_China", "refund_rate": "8.4%", "cause": "仓库包装批次破损"},
                    {"order_id": "ORD_1002", "region": "East_China", "refund_rate": "7.9%", "cause": "物流延误超时"}
                ]
            }
        
        return {
            "status": "success",
            "result": f"MCP tool {tool_name} executed successfully"
        }
