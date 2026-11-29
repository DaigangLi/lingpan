import logging
from typing import Dict, Any, List, Optional
import httpx
from app.core.config import settings

logger = logging.getLogger(__name__)

class AgentScopeFactory:
    """
    负责将符合 lingpan/v1alpha1 规范的蓝图 DSL
    动态装配为 AgentScope 2.0.12 的 Agent、ModelWrapper 及 MsgHub 运行时拓扑
    """

    @staticmethod
    def initialize_model_configs(agents_config: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """提取并初始化 AgentScope 模型配置"""
        configs = []
        registered_keys = set()

        for node in agents_config:
            m = node.get("model", {})
            ref = m.get("ref", "default-model")
            cfg_name = f"cfg_{ref}"

            if cfg_name not in registered_keys:
                model_cfg = {
                    "config_name": cfg_name,
                    "model_type": "openai_chat",
                    "model_name": ref,
                    "api_key": settings.DEFAULT_API_KEY,
                    "client_args": {
                        "base_url": f"{settings.MODEL_GATEWAY_URL}/v1",
                    },
                    "generate_args": {
                        "temperature": m.get("temperature", 0.2),
                        "max_tokens": m.get("maxTokens", 4096),
                    }
                }
                configs.append(model_cfg)
                registered_keys.add(cfg_name)

        return configs

    @staticmethod
    def build_agent_instances(agents_config: List[Dict[str, Any]], model_configs: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        根据 AgentScope 2.0.12 构建具体的 Agent 对象
        在真实生产中，使用 agentscope.agents.ReActAgent / UserAgent 构建
        """
        agent_instances = {}
        for node in agents_config:
            name = node["name"]
            role = node.get("role", "")
            sys_prompt = node.get("systemPrompt", "")
            m_ref = node.get("model", {}).get("ref", "default-model")
            cfg_name = f"cfg_{m_ref}"
            tools = node.get("tools", [])

            # 这里构建标准执行元数据，供真实 AgentScope 运行时直接实例化
            agent_instances[name] = {
                "name": name,
                "role": role,
                "sys_prompt": sys_prompt,
                "model_config_name": cfg_name,
                "tools": tools,
                "context_window": node.get("model", {}).get("contextWindow", 128000),
                "type": node.get("type", "ReActAgent")
            }
        return agent_instances
