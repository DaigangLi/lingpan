# 企业深度应用智能体构建和运行平台（灵磐 / LingPan）详细设计文档

> **文档版本**：v1.0  
> **适用对象**：产品团队、系统架构师、后端/AI 工程团队、安全合规团队、运维团队  
> **核心底座**：AgentScope (Python) + FastAPI + LiteLLM + MCP + OpenTelemetry/Langfuse + Docker/K8s  

---

## 1. 产品定位与商业化策略

### 1.1 商业产品定位与命名
* **产品中文名称**：**灵磐**
* **产品英文名称**：**LingPan**
* **寓意解析**：“灵”取自**灵动敏捷**——支持多角色协同、低代码可视化敏捷编排与沙箱快速扩展；“磐”取自**稳如磐石**——提供企业深度应用所需的生产级高可用运行时、全链路合规审计与坚固安全护栏。
* **核心定位**：**灵磐（LingPan）** 是一款面向中大型企业及 ISV 开发者的**企业深度应用智能体构建和运行平台（Enterprise Deep-Agent Build & Runtime Platform / AgentOps）**。  
平台以 **“深度业务穿透 + 低代码/高代码混合构建 + 原生多智能体协同运行 + 企业级安全治理”** 为核心竞争力，解决开源原型框架难以承载生产级深度业务、传统浅层工作流平台无法深入异构企业系统与复杂协同的痛点。

### 1.2 目标用户画像
| 角色 | 核心诉求 | 平台核心触点 |
| :--- | :--- | :--- |
| **业务编排师 / 产品经理** | 无需编写复杂代码，通过拖拉拽快速拼搭业务智能体、配置 Prompt 与知识库 | Studio 可视化画布、组件市场、Prompt 调试台 |
| **AI / 后端工程师** | 深度定制复杂工具、接入内部微服务/MCP、进行自动化回归评测与灰度发布 | Python 沙箱 IDE、MCP 注册中心、Eval 评测中心、OpenAI 兼容 API |
| **企业安全与合规官** | 防止数据泄露与提示词注入、高危操作人工审批、全链路操作不可篡改审计 | 安全护栏策略、RBAC/ABAC 权限矩阵、HITL 审批流、审计日志 |
| **平台运维工程师 (SRE)** | 一键私有化部署、资源隔离、弹性扩缩容、Token 成本与耗时监控 | Docker/Helm 部署包、Prometheus/Grafana、Langfuse 链路追踪 |

### 1.3 商业化版本矩阵（演进规划）
* **社区/基础版（MVP）**：单租户、Docker Compose 一键部署、单/多智能体基础编排、内置基础工具与 MCP 接入、基础对话日志。
* **专业版（Pro）**：多工作空间、标准 RBAC、Python 沙箱代码工具、RAG 混合检索、Langfuse 全链路可观测、自动化评测集。
* **企业版（Enterprise）**：多租户硬隔离、ABAC 细粒度工具级权限、SSO/LDAP/企微钉钉集成、HITL 人工审批挂起、PII 脱敏与安全护栏、K8s 高可用与独立沙箱节点池、国密/等保合规审计。

---

## 2. 总体架构与分架构设计

### 2.1 总体五层架构图

```mermaid
flowchart TB
    subgraph Client["1. 接入与交互层 (Client Layer)"]
        WebUI["管理控制台 (Next.js / React Flow)"]
        ChatUI["嵌入式对话 Widget / 审批工作台"]
        ExtApp["第三方业务系统 (REST / SSE / SDK)"]
    end

    subgraph Gateway["2. 统一网关层 (API Gateway)"]
        APISIX["APISIX / Kong (API Key 鉴权 / 租户限流 / TLS / 前置WAF)"]
    end

    subgraph ControlPlane["3. 控制面 (Control Plane - 配置、治理与评测)"]
        AuthSvc["租户与权限服务 (IAM / RBAC / ABAC / SSO)"]
        StudioSvc["编排与蓝图服务 (DSL 编译 / 版本 / 灰度)"]
        AssetSvc["资产注册中心 (Model / MCP / Tool / Knowledge)"]
        AuditSvc["安全审计服务 (不可篡改日志 / 计费统计)"]
        EvalSvc["自动化评测服务 (评测集 / LLM-as-a-Judge)"]
    end

    subgraph RuntimePlane["4. 执行面 (Runtime Plane - 无状态高并发运行时)"]
        Orchestrator["运行时调度器 (FastAPI + Run 状态机)"]
        ASCore["AgentScope 引擎 (ReAct / MsgHub / Actor / Memory)"]
        ModelGW["统一模型网关 (LiteLLM / 路由 / 熔断 / Fallback)"]
        GuardSvc["安全护栏引擎 (Prompt 注入检测 / PII 脱敏)"]
        SandboxPool["隔离沙箱池 (gVisor / Docker 容器)"]
    end

    subgraph ObsAndInfra["5. 可观测与基础设施层 (Observability & Infra)"]
        OTel["OpenTelemetry + Langfuse (Trace / Token / 耗时)"]
        Prom["Prometheus + Grafana (系统指标告警)"]
        PG[("PostgreSQL 16 (元数据 / 蓝图 / 审计)")]
        Redis[("Redis 7 (短期记忆 / 会话锁 / 任务队列)")]
        DualVector[("双向量存储底座 (Qdrant 轻量 + Milvus 分布式并存)")]
        S3[("MinIO / S3 (文档原件 / 评测报告)")]
    end

    Client --> Gateway
    Gateway --> ControlPlane
    Gateway --> RuntimePlane
    ControlPlane --> ObsAndInfra
    RuntimePlane --> ObsAndInfra
    ControlPlane -.->|"下发编译后的 DSL 蓝图"| RuntimePlane
```

### 2.2 执行面分架构图（AgentScope Runtime）

执行面完全无状态化（状态外置到 Redis/PG），支持根据并发量水平扩容：

```mermaid
flowchart LR
    Req["请求 (BlueprintID + SessionID + Input)"] --> Cache{"Redis 蓝图缓存?"}
    Cache -->|命中| Parser["DSL 解析器"]
    Cache -->|未命中| Fetch["从控制面拉取 DSL"] --> Parser

    Parser --> Factory["AgentScope 实例化工厂"]
    
    subgraph RuntimeBox["AgentScope 运行时沙盒"]
        GuardIn["输入护栏 (敏感词/注入拦截)"]
        Memory["记忆管理器 (Redis 滑窗 + 向量摘要)"]
        MsgHub["MsgHub 多智能体协同总线"]
        MasterAgent["主控 Agent (ReAct / Router)"]
        WorkerA["领域 Agent A (RAG / 数据查询)"]
        WorkerB["领域 Agent B (代码 / 执行)"]
        Checkpoint["HITL 状态检查点 (挂起/恢复)"]

        GuardIn --> MasterAgent
        MasterAgent <--> Memory
        MasterAgent <--> MsgHub
        WorkerA <--> MsgHub
        WorkerB <--> MsgHub
        MasterAgent -.->|"触发高危工具"| Checkpoint
    end

    Factory --> RuntimeBox
    MasterAgent & WorkerA -->|模型推理| ModelGW["Model Gateway (LiteLLM)"]
    WorkerA -->|OpenAPI / MCP| External["外部业务系统 / MCP Server"]
    WorkerB -->|Python / Shell| Sandbox["gVisor 隔离沙箱"]
    RuntimeBox -->|OTel Span| Langfuse["Langfuse 可观测"]
```

### 2.3 安全与治理分架构图

```mermaid
flowchart TB
    subgraph Access["身份与访问控制"]
        SSO["企业 SSO (OIDC/SAML/LDAP)"] --> IAM["IAM 权限中心"]
        APIKey["应用 API Key (绑定租户与配额)"] --> IAM
        IAM --> RBAC["RBAC (租户->空间->角色)"]
        IAM --> ABAC["ABAC (用户属性+工具标签+环境)"]
    end

    subgraph RuntimeGuard["运行时三道防线"]
        F1["防线 1: 输入护栏 (Prompt Injection 检测 + PII 脱敏)"]
        F2["防线 2: 工具执行隔离 (MCP 权限校验 + gVisor 沙箱无网/白名单)"]
        F3["防线 3: HITL 人工审批 + 输出合规校验"]
        F1 --> F2 --> F3
    end

    subgraph Audit["审计与合规闭环"]
        Log["全量审计事件 (Who/When/Input/ToolArgs/Output/Cost)"]
        Archive["冷热分离归档 (PG 分区表 -> S3 WORM 只读存储)"]
        Log --> Archive
    end

    Access --> RuntimeGuard --> Audit
```

---

## 3. 服务与组件详细拆分

为平衡初期研发效率与后期可维护性，控制面采用**模块化单体（FastAPI 多模块）**，执行面与重计算组件**独立容器化部署**：

| 组件名称 | 部署形态 | 技术栈 | 核心职责 | 扩缩容策略 |
| :--- | :--- | :--- | :--- | :--- |
| **lingpan-gateway** | 独立网关 | APISIX / Nginx | 统一路由、API Key 鉴权、租户级 QPS/TPM 限流、SSE 长连接保持 | 随入口流量水平扩展 |
| **lingpan-web** | 静态/SSR 容器 | Next.js + React Flow | 可视化智能体画布、资产市场、审计看板、HITL 审批台 | 无状态水平扩展 |
| **lingpan-control** | 控制面服务 | Python + FastAPI | 租户/权限、DSL 编排与版本发布、模型/工具/知识库元数据管理、审计查询 | 无状态水平扩展 |
| **lingpan-runtime** | 执行面服务 | Python + **AgentScope** | 解析 DSL、运行单/多智能体对话、HITL 状态挂起与恢复、SSE 流式输出 | **核心弹性组件**，按 CPU/并发连接数 HPA |
| **lingpan-worker** | 异步任务节点 | Celery / ARQ | 知识库文档切片与向量化、批量自动化评测、审计日志冷归档 | 按 Redis 队列深度自动扩缩容 |
| **lingpan-model-gw** | 模型代理网关 | LiteLLM / 自研代理 | 统一 OpenAI/Claude/通义/vLLM 接口、多 Key 轮询、熔断降级、Token 计数 | 无状态水平扩展 |
| **lingpan-sandbox** | 沙箱执行池 | Docker + gVisor (`runsc`) | 隔离执行用户自定义 Python 脚本、代码解释器，限制 CPU/内存/网络出站 | 独立节点池，按沙箱槽位预热 |

---

## 4. 核心数据模型与 DSL 蓝图规范

### 4.1 核心实体关系（ER 概览）
* `Tenant` (1) ---> (N) `Workspace` (1) ---> (N) `Agent`
* `Agent` (1) ---> (N) `AgentVersion`（存储不可变的 `dsl_json`，支持 `draft` / `published` / `archived`）
* `Workspace` (1) ---> (N) `ModelConfig` / `ToolAsset` / `MCPServer` / `KnowledgeBase`
* `AgentVersion` (1) ---> (N) `Session` (1) ---> (N) `Run`（单次对话执行）---> (N) `AuditEvent` & `HITLApproval`

### 4.2 标准化 Agent 蓝图（Blueprint DSL）示例

平台所有可视化拼装结果均编译为如下结构的 JSON/YAML，AgentScope 运行时直接消费该蓝图：

```yaml
apiVersion: lingpan/v1alpha1
kind: AgentBlueprint
metadata:
  id: "bp_sales_analyst"
  version: "1.2.0"
  workspaceId: "ws_finance_01"
spec:
  topology: "multi_agent_hub" # 可选: single_react | multi_agent_hub | sequential_pipeline
  
  # 1. 全局安全与治理策略
  governance:
    guardrails:
      inputCheck: ["prompt_injection", "pii_masking"]
      outputCheck: ["sensitive_data_leak"]
    hitl:
      enabled: true
      requireApprovalTools: ["sql_write_tool", "send_email_tool"]
      approverRoles: ["finance_manager"]
      timeoutSeconds: 3600

  # 2. 记忆与知识库配置
  memory:
    shortTerm:
      provider: "redis"
      maxTurns: 20
    longTerm:
      enabled: true
      vectorDb: "qdrant"
      collection: "kb_finance_policies"
      topK: 5
      rerank: true

  # 3. 智能体节点定义 (映射为 AgentScope Agent 实例)
  agents:
    - name: "supervisor"
      role: "任务规划与调度总监"
      type: "ReActAgent"
      model:
        ref: "model_deepseek_v3"
        temperature: 0.2
        fallbackRef: "model_qwen_max"
      systemPrompt: "你是财务分析总监，负责拆解用户问题并协调数据分析师与合规官完成任务。"
      tools: []

    - name: "data_analyst"
      role: "SQL 与数据分析师"
      type: "ReActAgent"
      model:
        ref: "model_qwen_coder_plus"
        temperature: 0.1
      systemPrompt: "你负责编写并执行只读 SQL 查询异常订单，严禁修改数据。"
      tools:
        - type: "mcp"
          serverRef: "mcp_postgres_ro"
        - type: "sandbox_python"
          toolRef: "tool_pandas_visualizer"

  # 4. 多智能体协同拓扑 (映射为 AgentScope MsgHub)
  orchestration:
    entryAgent: "supervisor"
    maxRounds: 10
    msgHub:
      participants: ["supervisor", "data_analyst"]
      routingStrategy: "dynamic_mention" # 由模型自主 @ 下一个发言者
```

---

## 5. 核心交互流程图

### 5.1 流程一：智能体创建、评测与灰度发布流程

```mermaid
sequenceDiagram
    autonumber
    actor Dev as AI 工程师/编排师
    participant Studio as Studio 控制台
    participant Control as 控制面服务
    participant Eval as 自动化评测服务
    participant Runtime as 运行时集群

    Dev->>Studio: 拖拉拽拼装 Agent (模型+MCP工具+RAG+护栏)
    Studio->>Control: 保存草稿 (POST /api/v1/agents/{id}/draft)
    Control->>Control: DSL Schema 合法性校验 & 权限检查
    
    Dev->>Studio: 发起发布前自动化回归评测
    Studio->>Eval: 触发评测任务 (关联基准数据集)
    Eval->>Runtime: 批量并发调用草稿版本 Agent
    Runtime-->>Eval: 返回结果与 OTel Trace
    Eval->>Eval: LLM-as-a-Judge 打分 (准确率/幻觉率/工具成功率)
    Eval-->>Studio: 生成评测对比报告 (Pass/Fail)

    alt 评测达标
        Dev->>Studio: 点击发布 (配置 10% 灰度流量)
        Studio->>Control: 发布版本 (POST /api/v1/agents/{id}/publish)
        Control->>Control: 冻结不可变版本快照 -> 写入 Redis 蓝图缓存
        Control-->>Studio: 发布成功，生成/更新 API Endpoint
    end
```

### 5.2 流程二：生产级对话执行 + HITL 挂起恢复 + 审计流程

```mermaid
sequenceDiagram
    autonumber
    actor User as 业务调用方
    participant GW as API 网关
    participant RT as AgentScope 运行时
    participant Guard as 安全护栏
    participant Sandbox as 沙箱 / MCP
    participant Redis as Redis (Checkpoint)
    actor Approver as 审批人
    participant Audit as 审计与 Langfuse

    User->>GW: POST /v1/chat/completions (stream=true)
    GW->>RT: 路由至对应灰度版本运行时
    RT->>Guard: 输入检测 (防注入 & PII 脱敏)
    Guard-->>RT: 通过

    RT->>RT: AgentScope 执行 Thought -> 决定调用高危工具
    RT-->>Audit: 上报 Trace Span

    alt 命中 HITL 策略 (如 sql_write_tool)
        RT->>Redis: 序列化当前 AgentScope 状态栈为 Checkpoint (RunID)
        RT-->>User: SSE 推送事件: event=hitl_required (含 RunID 与待审批参数)
        RT->>Approver: 推送审批卡片 (站内信/企微/Webhook)
        Note over RT,Approver: 运行时释放线程资源，等待异步唤醒
        Approver->>RT: POST /v1/runs/{run_id}/approve (Approved=true)
        RT->>Redis: 加载 Checkpoint 恢复上下文
    end

    RT->>Sandbox: 在 gVisor 沙箱中执行工具 / 调用 MCP
    Sandbox-->>RT: 返回工具执行结果 (Observation)
    RT->>RT: 生成最终回复
    RT->>Guard: 输出内容合规检测
    RT-->>User: SSE 流式输出最终答案 + event=done
    RT->>Audit: 异步落盘全量审计日志 (含审批人/工具入参/Token成本)
```

---

## 6. 核心功能分类与子分类详细清单

| 一级分类 | 二级子分类 | 详细功能点 | 优先级 |
| :--- | :--- | :--- | :---: |
| **1. 智能体编排 (Studio)** | **画布与模式** | 支持单智能体（ReAct）、多智能体自由协同（`MsgHub`）、固定流水线（Pipeline）三种模式 | P0 |
| | **DSL 与版本管理** | 可视化画布与 YAML/JSON 双向同步；不可变版本快照、一键回滚、按比例灰度发布 | P0 |
| | **记忆管理** | 短期对话滑窗（Redis）、长对话自动摘要压缩、跨会话长期用户画像记忆 | P1 |
| **2. 资产与技能 (Assets)** | **模型中心 (Model Hub)** | 接入 OpenAI/Claude/通义/DeepSeek/vLLM；支持主备 Fallback、并发限流、成本单价配置 | P0 |
| | **工具与 MCP 生态** | 原生支持 **MCP Server**（SSE/Stdio）热插拔；OpenAPI 3.0 导入；内置常用工具包 | P0 |
| | **自定义代码技能** | 在线 Python 函数编辑器，支持声明入参 Schema，运行时自动路由至 gVisor 沙箱执行 | P1 |
| | **知识库 (RAG)** | 多格式文档解析、自定义切片策略、向量+BM25 混合检索、Rerank 重排、引用溯源 | P0 |
| **3. 安全与权限 (Security)** | **多租户与 RBAC** | 租户 -> 工作空间 -> 成员三级隔离；自定义角色权限矩阵（编排权/发布权/调用权） | P0 |
| | **ABAC 工具级鉴权** | 支持透传业务方 `user_id` 与部门属性，动态校验终端用户是否有权触发特定工具 | P1 |
| | **内容安全护栏** | 提示词注入拦截、敏感词库过滤、PII（手机号/身份证/银行卡）输入输出自动脱敏 | P1 |
| | **HITL 人工审批** | 支持按工具名或参数阈值触发挂起审批，支持 Webhook 通知与超时自动拒绝 | P1 |
| **4. 审计与可观测 (Ops)** | **全链路追踪** | 基于 OTel + Langfuse 展示完整执行树（Thought/Action/Observation）、每步耗时与报错堆栈 | P0 |
| | **合规审计日志** | 不可篡改记录每次请求的发起人、IP、完整上下文、工具入参/出参、HITL 审批记录 | P0 |
| | **成本与配额看板** | 按租户、空间、智能体、模型维度统计 Token 消耗与费用，支持预算超额熔断 | P1 |
| **5. 自动化评测 (Eval)** | **评测集管理** | 支持 JSONL/CSV 导入标准 QA 及预期工具调用序列（Expected Tool Calls） | P1 |
| | **多维自动打分** | 内置规则匹配（正则/JSON Schema）与 LLM-as-a-Judge（准确性、忠实度、相关性） | P1 |
| | **版本回归对比** | 模型切换或 Prompt 调整后，自动对比新旧版本评测得分与 P99 延迟变化 | P2 |

---

## 7. 技术底座与关键架构决策

### 7.1 为什么选择 AgentScope (Python) 作为核心运行时？
1. **原生多智能体原语**：AgentScope 的 `MsgHub` 和 `Pipeline` 抽象天然支持多角色动态通信与广播，无需像传统工作流引擎那样硬编码复杂的循环连线。
2. **分布式 Actor 扩展性**：当未来需要运行耗时数分钟的“长研报生成”或“大规模代码库重构”智能体时，AgentScope 原生支持将不同 Agent 调度到不同物理节点的 Actor 进程中。
3. **Python AI 生态红利**：MCP 官方 SDK、LiteLLM、主流向量库 SDK、Pandas/SciPy 数据处理工具均以 Python 为一等公民，自定义工具开发成本最低。

### 7.2 沙箱隔离方案选型
用户自定义 Python 工具和代码解释器是平台最大的安全风险点，必须与主运行时隔离：
* **开发/测试环境**：采用受限 `Docker` 容器（禁用 `--privileged`、只读根文件系统、`--network=none` 或仅允许访问内网白名单代理、严格限制 `pids-limit` 与内存）。
* **生产环境**：强制使用 **gVisor (`runsc`)** 或 **Firecracker MicroVM** 作为容器运行时，拦截宿主机系统调用，彻底杜绝容器逃逸风险。

### 7.3 模型网关与高可用设计
* 通过 **LiteLLM**（或自研轻量网关）统一封装所有模型调用，对外暴露标准 OpenAI 格式。
* 配置 **主备路由策略**：当主模型（如闭源 API）出现 `429 RateLimit` 或 `5xx` 超时时，自动在 200ms 内切换至备用模型或本地部署的 vLLM 集群，保障生产业务不中断。

---

## 8. 核心 API 接口规范

### 8.1 运行时对话接口（完全兼容 OpenAI SDK）
业务系统只需将 OpenAI SDK 的 `base_url` 指向平台网关即可无缝接入：

```http
POST /v1/chat/completions
Authorization: Bearer sk-lingpan-xxxxxxxxxxxx
Content-Type: application/json

{
  "model": "bp_sales_analyst:1.2.0",
  "messages": [
    {"role": "user", "content": "查询华东区上月异常订单并发送预警邮件给区域经理"}
  ],
  "stream": true,
  "user": "emp_10086",
  "extra_body": {
    "session_id": "sess_20261125_001",
    "variables": {"department": "east_sales"},
    "hitl_callback_url": "https://oa.company.com/api/agent-approval"
  }
}
```

#### 流式响应（SSE）扩展事件规范
在标准 OpenAI `data: {"choices": [...]}` 之外，通过自定义事件类型向前端/调用方透出智能体执行状态：
* `event: agent_thought` —— 透出当前发言的智能体名称与思考过程（可选脱敏）。
* `event: tool_call` —— 透出正在调用的工具名与状态（`running` / `success` / `failed`）。
* `event: hitl_required` —— 触发人工审批，返回 `run_id`、`tool_name`、`arguments` 及审批链接。
* `event: delta` —— 标准模型文本流式输出。
* `event: done` —— 结束标记，附带本次执行的 `trace_id` 与 `usage`（Token 统计）。

### 8.2 运行时控制与 HITL 恢复接口
* `POST /v1/runs/{run_id}/approve`：审批人提交审批结果（`{"approved": true, "comment": "确认执行"}`），唤醒挂起的 AgentScope 执行流。
* `POST /v1/runs/{run_id}/cancel`：主动中止正在运行的长耗时智能体任务。

### 8.3 控制面管理接口（RESTful）
* `POST /api/v1/workspaces/{ws_id}/agents`：创建智能体。
* `PUT /api/v1/agents/{agent_id}/dsl`：更新并校验智能体蓝图 DSL。
* `POST /api/v1/agents/{agent_id}/publish`：发布版本并配置灰度权重。
* `POST /api/v1/workspaces/{ws_id}/mcp-servers`：注册并探测 MCP Server 工具列表。
* `POST /api/v1/workspaces/{ws_id}/evals`：创建并异步执行自动化评测任务。
* `GET /api/v1/workspaces/{ws_id}/audit-logs`：多条件分页检索不可篡改审计日志。

---

## 9. 部署方案与非功能性指标

### 9.1 Docker Compose 部署（中小规模 / 私有化快速交付）
提供开箱即用的 `docker-compose.yml` 编排以下核心容器：

```yaml
services:
  gateway:        # APISIX / Nginx (端口: 80/443)
  web:            # Next.js 控制台 (内部端口: 3000)
  control-api:    # 控制面 FastAPI (内部端口: 8000)
  runtime:        # AgentScope 运行时 (内部端口: 8001, 可 deploy.replicas: 2)
  worker:         # Celery 异步评测与文档解析
  model-gateway:  # LiteLLM 统一模型代理 (内部端口: 4000)
  sandbox-runner: # 隔离沙箱执行服务 (挂载受限 runsc / Docker-in-Docker)
  postgres:       # PostgreSQL 16 (元数据与审计)
  redis:          # Redis 7 (记忆、队列与 Checkpoint)
  qdrant:         # Qdrant 向量数据库
  langfuse:       # 可观测性平台 (内部端口: 3001)
```

### 9.2 Kubernetes 生产级部署（大规模高可用）
* **弹性伸缩（HPA）**：`lingpan-runtime` 配置基于 CPU（70%）与并发 SSE 连接数的 HPA 策略（Min 3 / Max 50）。
* **沙箱节点池隔离**：通过 K8s `Taints/Tolerations` 将 `lingpan-sandbox` 调度至独立的物理隔离节点池，使用 `RuntimeClass: gvisor`，并配置 `NetworkPolicy` 禁止沙箱 Pod 访问内网核心数据库。
* **存储高可用**：PostgreSQL 采用主从高可用（如 CloudNativePG），Redis 采用 Sentinel/Cluster 模式，审计日志定期归档至对象存储（S3/MinIO）。

### 9.3 关键非功能性指标（SLA 目标）
| 指标项 | 目标值 | 保障手段 |
| :--- | :--- | :--- |
| **平台自身额外延迟** | 首字额外开销 `< 80ms`（不含 LLM 与外部工具耗时） | 控制面/执行面解耦、Redis 缓存 DSL 蓝图、全链路异步 I/O |
| **服务可用性** | `99.9%` | 无状态运行时多副本、LiteLLM 自动 Fallback 容灾 |
| **安全隔离度** | 恶意代码逃逸率 `0%` | gVisor 内核级隔离 + 只读文件系统 + 出站网络白名单 |
| **审计完整性** | `100%` 全量留痕 | 网关+运行时双埋点异步落盘，支持 WORM 只读归档 |
