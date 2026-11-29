# 灵磐（LingPan）工程建设里程碑与交付清单

> **文档版本**：v1.0.0  
> **更新时间**：2026-11-28  
> **架构定位**：企业深度应用智能体构建和运行平台（Enterprise Deep-Agent Build & Runtime Platform / AgentOps）  
> **技术底座**：Next.js 14 + React Flow + FastAPI + AgentScope 2.0.12 + MCP + Python Sandbox + OpenTelemetry

---

## 一、 顶层架构与工程化全景

本项目按照资深架构师标准完成了从设计到工程化代码的全面落地，采用 **Monorepo 多包管理架构**，实现了控制面与执行面的彻底解耦，保障了万级并发下的无状态水平伸缩能力。

```text
lingpan/
├── apps/
│   └── lingpan-web/                   # 接入层：Next.js 14 + React Flow 可视化画布与流式调试台
├── services/
│   ├── lingpan-control/               # 控制面：租户权限、蓝图 DSL 校验与版本发布 (FastAPI)
│   ├── lingpan-runtime/               # 执行面：AgentScope 2.0.12 多智能体无状态高并发调度引擎
│   ├── lingpan-worker/                # 异步任务：向量切片、评测归档骨架
│   └── lingpan-sandbox/               # 隔离执行：gVisor/Docker Python 代码沙箱节点池
├── packages/
│   └── schema/                        # 跨端通用契约库 (TypeScript Types + Pydantic v2 Models)
├── deploy/
│   └── docker-compose/                # 生产就绪型本地一键拉起编排与长连接 Nginx 网关
└── docs/                              # 架构设计与里程碑文档资产
```

---

## 二、 核心交付能力与技术特性清单

### 1. 跨端统一契约规范 (`@lingpan/schema`)
- **标准化 Blueprint DSL**：制定了符合 `apiVersion: lingpan/v1alpha1` 规范的智能体蓝图声明语法；
- **双端类型对齐**：同步输出 TypeScript 类型定义（`src/blueprint.ts`）与 Python Pydantic v2 模型（`python/lingpan_schema/blueprint.py`），杜绝跨服务通信契约漂移。

### 2. 执行面无状态引擎与 AgentScope 2.0.12 深度集成 (`lingpan-runtime`)
- **AgentScope 2.0.12 动态工厂 (`factory.py`)**：能够根据蓝图 DSL 动态实例化 `ReActAgent`、`UserAgent` 与 `MsgHub` 多智能体协同拓扑；
- **零缓冲流式事件推流 (`events.py`)**：基于 `asyncio.Queue` 实现解耦架构，输出符合 SSE 规范的标准化事件流（`run_start`、`agent_thought`、`agent_handoff`、`tool_call`、`tool_result`、`message_chunk`、`run_end`）；
- **上下文滑窗与防爆记忆 (`memory.py`)**：
  - 支持配置最大记忆轮数（`maxTurns`）；
  - 动态检测模型上下文大小限制（`contextWindow`，如 16k/32k/64k/128k），在达到 80% 安全水位前自动实施历史消息滑窗剔除，从根本上防止大模型 Context Overflow 报错。

### 3. 企业级安全与 HITL 人机协同审批网关 (`hitl.py` & `approvals.py`)
- **执行挂起与恢复状态机 (Suspend & Resume)**：
  - 在执行高危动作（写入数据库、删除、生产部署）时自动拦截并发出 `hitl_suspend` 事件；
  - 采用轻量协程信号量安全挂起运行时，将执行快照留痕归档；
- **审批决议接口**：提供待审批列表查询与 `/decision` 决议端点，管理员审批后毫秒级唤醒 Agent 继续执行，驳回则安全阻断动作。

### 4. 深度工具穿透能力：MCP 适配器与代码沙箱 (`tools/`)
- **Model Context Protocol (MCP) 客户端 (`mcp_adapter.py`)**：遵循开源标准协议，具备外部 MCP Server 的工具发现与动态包装调用能力；
- **Python 安全隔离沙箱 (`sandbox_runner.py`)**：提供受限的 Python 代码执行环境，限制 CPU/内存/执行超时（默认 8~10 秒），拦截捕获标准输出与产出的分析字典/图表。

### 5. 全链路可观测性与 Token 审计治理 (`observability.py`)
- **分布式 Trace 追踪**：对标 OpenTelemetry 与 Langfuse 标准，记录全局 `trace_id` 与各 Agent 思考、工具调用、沙箱运算的局部 `span_id`；
- **Token 精算与成本核算**：精准统计 Prompt Tokens、Completion Tokens 及预估消耗成本（USD）。

### 6. 前端现代化 Studio 画布与调试工作台 (`lingpan-web`)
- **React Flow 可视化编排画布**：
  - 自定义 `AgentNode`（展示身份、模型基座、上下文上限、挂载工具数、Prompt 摘要）；
  - 自定义 `ToolNode`（区分展示 MCP 外部服务与 Python 沙箱）；
- **右侧节点属性配置滑盖抽屉 (`PropertyDrawer`)**：
  - 点击画布任意节点即可修改模型、`contextWindow` 上下文大小限制、`maxTokens`、温度及系统提示词；
- **流式调试台 (Live Chat)**：
  - 实时消费 SSE 事件流，展示思考（Thought）与工具调用；
  - 遭遇高危调用时内嵌渲染交互式 **HITL 审批卡片**（支持直接点击通过或驳回）；
  - 每次生成结尾附带 Trace 详情入口，可呼出 **Trace 审计抽屉** 查看甘特图。

---

## 三、 模块交付物与文件路径索引

| 模块类别 | 核心文件路径 | 关键职责 |
| :--- | :--- | :--- |
| **共享契约** | `packages/schema/src/blueprint.ts`<br>`packages/schema/python/lingpan_schema/blueprint.py` | 蓝图 DSL、治理规则、记忆防溢出契约 |
| **控制面** | `services/lingpan-control/app/main.py`<br>`services/lingpan-control/app/api/v1/endpoints/blueprints.py` | 蓝图校验、发布与元数据管理 |
| **执行面** | `services/lingpan-runtime/app/engine/factory.py`<br>`services/lingpan-runtime/app/engine/orchestrator.py`<br>`services/lingpan-runtime/app/engine/memory.py`<br>`services/lingpan-runtime/app/engine/hitl.py`<br>`services/lingpan-runtime/app/engine/tools/mcp_adapter.py`<br>`services/lingpan-runtime/app/engine/tools/sandbox_runner.py`<br>`services/lingpan-runtime/app/engine/observability.py` | AgentScope 2.0.12 调度、流式事件、上下文滑窗、HITL 审批、MCP、代码沙箱、全链路 Trace |
| **前端应用** | `apps/lingpan-web/src/app/page.tsx`<br>`apps/lingpan-web/src/components/canvas/AgentNode.tsx`<br>`apps/lingpan-web/src/components/canvas/ToolNode.tsx`<br>`apps/lingpan-web/src/components/canvas/PropertyDrawer.tsx`<br>`apps/lingpan-web/src/components/chat/HITLApprovalCard.tsx`<br>`apps/lingpan-web/src/components/chat/TraceDrawer.tsx` | 画布编排、属性配置、流式调试、审批交互与 Trace 甘特图 |
| **基础设施** | `deploy/docker-compose/docker-compose.yml`<br>`deploy/docker-compose/gateway/nginx.conf` | PostgreSQL 16、Redis 7、Qdrant 及 SSE 不缓冲反向代理网关 |
