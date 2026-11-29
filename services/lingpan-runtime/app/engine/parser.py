from typing import Dict, Any, List
import logging

logger = logging.getLogger(__name__)

class BlueprintParser:
    """负责将符合 lingpan/v1alpha1 的 DSL 转换为运行时执行上下文"""

    @staticmethod
    def parse(dsl: Dict[str, Any]) -> Dict[str, Any]:
        spec = dsl.get("spec", {})
        topology = spec.get("topology", "single_react")
        agents = spec.get("agents", [])
        orchestration = spec.get("orchestration", {})
        governance = spec.get("governance", {})
        
        logger.info(f"Parsing blueprint with topology: {topology}, agents count: {len(agents)}")
        
        return {
            "id": dsl.get("metadata", {}).get("id"),
            "version": dsl.get("metadata", {}).get("version"),
            "topology": topology,
            "entry_agent": orchestration.get("entryAgent", agents[0]["name"] if agents else "default"),
            "max_rounds": orchestration.get("maxRounds", 10),
            "agents_map": {a["name"]: a for a in agents},
            "hitl_config": governance.get("hitl", {}),
            "guardrails": governance.get("guardrails", {})
        }
