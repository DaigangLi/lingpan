from typing import List, Optional, Literal, Union
from pydantic import BaseModel, Field

class GuardrailsConfig(BaseModel):
    inputCheck: Optional[List[str]] = Field(default_factory=list)
    outputCheck: Optional[List[str]] = Field(default_factory=list)

class HITLConfig(BaseModel):
    enabled: bool = False
    requireApprovalTools: List[str] = Field(default_factory=list)
    approverRoles: List[str] = Field(default_factory=list)
    timeoutSeconds: int = 3600

class GovernanceConfig(BaseModel):
    guardrails: Optional[GuardrailsConfig] = None
    hitl: Optional[HITLConfig] = None

class ShortTermMemoryConfig(BaseModel):
    provider: Literal["redis", "in_memory"] = "redis"
    maxTurns: int = 20

class LongTermMemoryConfig(BaseModel):
    enabled: bool = False
    vectorDb: Literal["qdrant", "milvus", "pgvector"] = "qdrant"
    collection: str = ""
    topK: int = 5
    rerank: bool = False

class MemoryConfig(BaseModel):
    shortTerm: ShortTermMemoryConfig = Field(default_factory=ShortTermMemoryConfig)
    longTerm: Optional[LongTermMemoryConfig] = None

class ModelRef(BaseModel):
    ref: str
    temperature: float = 0.2
    maxTokens: Optional[int] = None
    contextWindow: Optional[int] = Field(default=None, description="模型最大上下文窗口大小（Tokens）")
    fallbackRef: Optional[str] = None

class ToolItem(BaseModel):
    type: Literal["mcp", "sandbox_python", "http_api", "builtin"]
    serverRef: Optional[str] = None
    toolRef: Optional[str] = None
    description: Optional[str] = None

class AgentNodeConfig(BaseModel):
    name: str
    role: str
    type: Literal["ReActAgent", "UserAgent", "CustomAgent"] = "ReActAgent"
    model: ModelRef
    systemPrompt: str
    tools: List[ToolItem] = Field(default_factory=list)

class MsgHubConfig(BaseModel):
    participants: List[str]
    routingStrategy: Literal["dynamic_mention", "round_robin", "supervisor_directed"] = "dynamic_mention"

class OrchestrationConfig(BaseModel):
    entryAgent: str
    maxRounds: int = 10
    msgHub: Optional[MsgHubConfig] = None

class AgentBlueprintMetadata(BaseModel):
    id: str
    name: Optional[str] = None
    version: str = "1.0.0"
    workspaceId: str
    description: Optional[str] = None

class AgentBlueprintSpec(BaseModel):
    topology: Literal["single_react", "multi_agent_hub", "sequential_pipeline"] = "multi_agent_hub"
    governance: Optional[GovernanceConfig] = None
    memory: MemoryConfig = Field(default_factory=MemoryConfig)
    agents: List[AgentNodeConfig]
    orchestration: OrchestrationConfig

class AgentBlueprint(BaseModel):
    apiVersion: Literal["lingpan/v1alpha1"] = "lingpan/v1alpha1"
    kind: Literal["AgentBlueprint"] = "AgentBlueprint"
    metadata: AgentBlueprintMetadata
    spec: AgentBlueprintSpec
