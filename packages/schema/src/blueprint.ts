export type TopologyType = 'single_react' | 'multi_agent_hub' | 'sequential_pipeline';

export interface GuardrailsConfig {
  inputCheck?: ('prompt_injection' | 'pii_masking' | string)[];
  outputCheck?: ('sensitive_data_leak' | string)[];
}

export interface HITLConfig {
  enabled: boolean;
  requireApprovalTools: string[];
  approverRoles: string[];
  timeoutSeconds: number;
}

export interface GovernanceConfig {
  guardrails?: GuardrailsConfig;
  hitl?: HITLConfig;
}

export interface ShortTermMemoryConfig {
  provider: 'redis' | 'in_memory';
  maxTurns: number;
}

export interface LongTermMemoryConfig {
  enabled: boolean;
  vectorDb: 'qdrant' | 'milvus' | 'pgvector';
  collection: string;
  topK: number;
  rerank?: boolean;
}

export interface MemoryConfig {
  shortTerm: ShortTermMemoryConfig;
  longTerm?: LongTermMemoryConfig;
}

export interface ModelRef {
  ref: string;
  temperature?: number;
  maxTokens?: number;
  contextWindow?: number; // 模型上下文窗口最大限制 (如 128000, 32768 等)
  fallbackRef?: string;
}

export type ToolType = 'mcp' | 'sandbox_python' | 'http_api' | 'builtin';

export interface ToolItem {
  type: ToolType;
  serverRef?: string;
  toolRef?: string;
  description?: string;
}

export interface AgentNodeConfig {
  name: string;
  role: string;
  type: 'ReActAgent' | 'UserAgent' | 'CustomAgent';
  model: ModelRef;
  systemPrompt: string;
  tools?: ToolItem[];
}

export interface MsgHubConfig {
  participants: string[];
  routingStrategy: 'dynamic_mention' | 'round_robin' | 'supervisor_directed';
}

export interface OrchestrationConfig {
  entryAgent: string;
  maxRounds: number;
  msgHub?: MsgHubConfig;
}

export interface AgentBlueprintMetadata {
  id: string;
  name?: string;
  version: string;
  workspaceId: string;
  description?: string;
}

export interface AgentBlueprintSpec {
  topology: TopologyType;
  governance?: GovernanceConfig;
  memory: MemoryConfig;
  agents: AgentNodeConfig[];
  orchestration: OrchestrationConfig;
}

export interface AgentBlueprint {
  apiVersion: 'lingpan/v1alpha1';
  kind: 'AgentBlueprint';
  metadata: AgentBlueprintMetadata;
  spec: AgentBlueprintSpec;
}
