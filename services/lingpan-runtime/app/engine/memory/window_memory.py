from typing import List, Dict, Any, Optional
import json
import logging

logger = logging.getLogger(__name__)

class MemoryManager:
    """
    智能体上下文与滑窗记忆管理器：
    1. 基于轮数（maxTurns）和最大上下文（contextWindow）控制短期记忆
    2. 防止 Prompt 膨胀引发大模型上下文窗口截断溢出
    """

    def __init__(self, max_turns: int = 20, context_window: Optional[int] = None):
        self.max_turns = max_turns
        self.context_window = context_window or 128000
        self.history: List[Dict[str, Any]] = []

    def add_message(self, role: str, name: str, content: str, tool_calls: Optional[List[Dict[str, Any]]] = None):
        msg = {
            "role": role,
            "name": name,
            "content": content,
            "tool_calls": tool_calls or []
        }
        self.history.append(msg)
        self._trim_history()

    def _estimate_tokens(self, text: str) -> int:
        """粗略估算 Token 数量（中文字符约 1-1.5 token，英文单词约 1 token）"""
        return int(len(text) * 0.8) + 1

    def _trim_history(self):
        """执行记忆滑窗截断"""
        # 1. 按轮数截断
        if len(self.history) > self.max_turns * 2:
            overflow_count = len(self.history) - (self.max_turns * 2)
            logger.info(f"Trimming {overflow_count} messages exceeding maxTurns ({self.max_turns})")
            self.history = self.history[-self.max_turns * 2:]

        # 2. 按上下文 Token 窗口上限保护（预留 20% 作为 Prompt 和输出缓冲）
        safe_window = int(self.context_window * 0.8)
        current_tokens = sum(self._estimate_tokens(m.get("content", "")) for m in self.history)

        while current_tokens > safe_window and len(self.history) > 2:
            removed = self.history.pop(0)
            removed_tokens = self._estimate_tokens(removed.get("content", ""))
            current_tokens -= removed_tokens
            logger.warning(f"Message pruned due to contextWindow limit ({self.context_window}): {removed.get('name')}")

    def get_messages_for_llm(self) -> List[Dict[str, Any]]:
        return list(self.history)
