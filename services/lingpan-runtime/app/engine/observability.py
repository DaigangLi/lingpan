import time
import uuid
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field

class SpanType:
    ORCHESTRATION = "orchestration"
    AGENT_REASONING = "agent_reasoning"
    TOOL_CALL = "tool_call"
    SANDBOX_EXECUTION = "sandbox_execution"
    GUARDRAIL_CHECK = "guardrail_check"

class TraceSpan(BaseModel):
    span_id: str = Field(default_factory=lambda: f"span_{uuid.uuid4().hex[:8]}")
    name: str
    span_type: str
    parent_span_id: Optional[str] = None
    start_time: float = Field(default_factory=time.time)
    end_time: Optional[float] = None
    duration_ms: Optional[float] = None
    input_data: Optional[Dict[str, Any]] = None
    output_data: Optional[Dict[str, Any]] = None
    prompt_tokens: int = 0
    completion_tokens: int = 0
    total_tokens: int = 0
    error: Optional[str] = None

    def finish(self, output: Optional[Dict[str, Any]] = None, prompt_tokens: int = 0, completion_tokens: int = 0, error: Optional[str] = None):
        self.end_time = time.time()
        self.duration_ms = round((self.end_time - self.start_time) * 1000, 2)
        self.output_data = output
        self.prompt_tokens = prompt_tokens
        self.completion_tokens = completion_tokens
        self.total_tokens = prompt_tokens + completion_tokens
        self.error = error

class RunTrace(BaseModel):
    trace_id: str = Field(default_factory=lambda: f"tr_{uuid.uuid4().hex[:12]}")
    session_id: str
    run_id: str
    agent_id: str
    start_time: float = Field(default_factory=time.time)
    end_time: Optional[float] = None
    total_duration_ms: Optional[float] = None
    spans: List[TraceSpan] = Field(default_factory=list)
    total_prompt_tokens: int = 0
    total_completion_tokens: int = 0
    total_tokens: int = 0
    estimated_cost_usd: float = 0.0

    def start_span(self, name: str, span_type: str, parent_span_id: Optional[str] = None, input_data: Optional[Dict[str, Any]] = None) -> TraceSpan:
        span = TraceSpan(
            name=name,
            span_type=span_type,
            parent_span_id=parent_span_id,
            input_data=input_data
        )
        self.spans.append(span)
        return span

    def finish(self):
        self.end_time = time.time()
        self.total_duration_ms = round((self.end_time - self.start_time) * 1000, 2)
        self.total_prompt_tokens = sum(s.prompt_tokens for s in self.spans)
        self.total_completion_tokens = sum(s.completion_tokens for s in self.spans)
        self.total_tokens = self.total_prompt_tokens + self.total_completion_tokens
        # 预估模型成本 (按百万 Token $0.2 简易核算)
        self.estimated_cost_usd = round((self.total_tokens / 1_000_000) * 0.2, 5)
