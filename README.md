# 灵磐 (LingPan) - 企业深度应用智能体构建和运行平台

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
[![Architecture](https://img.shields.io/badge/architecture-Microservices%20%2B%20AgentScope%202.0-green.svg)](docs/LingPan_Detailed_Design.md)
[![AgentScope](https://img.shields.io/badge/agentscope-2.0.12-orange.svg)](https://github.com/modelscope/agentscope)
[![Next.js](https://img.shields.io/badge/frontend-Next.js%2014%20%2B%20React%20Flow-black.svg)](https://nextjs.org)

**灵磐（LingPan）** 是一款面向中大型企业及 ISV 开发者的**企业深度应用智能体构建和运行平台（Enterprise Deep-Agent Build & Runtime Platform / AgentOps）**。

平台以 **“深度业务穿透 + 低代码/高代码混合构建 + 原生多智能体协同运行 + 企业级安全治理”** 为核心竞争力，解决开源原型框架难以承载生产级深度业务、传统浅层工作流平台无法深入异构企业系统与复杂协同的痛点。

---

## 核心特性

- 🎨 **现代化可视化编排画布（Studio Canvas）**：基于 Next.js 14 与 React Flow 构建，支持拖拽定义多智能体拓扑（Supervisor、Analyst、Python Sandbox、Tool 节点）；
- ⚙️ **双向蓝图契约（Blueprint DSL）**：标准化 `apiVersion: lingpan/v1alpha1` 声明语法，画布所见即所得，一键发布至控制面，代码与可视化双向同步；
- 🚀 **AgentScope 2.0.12 生产级调度**：执行面基于阿里开源的最新 AgentScope 2.0.12 框架，完全无状态化设计，支持根据长连接与 CPU 指标弹性扩缩容；
- 🛡️ **企业级 HITL 人机协同审批网关**：智能拦截高危动作（写库、删除、发布），基于协程信号量安全挂起（Suspend），支持人工审批通过后毫秒级唤醒恢复（Resume）；
- 🧠 **上下文防溢出与滑窗记忆（Memory Sliding Window）**：支持在节点直接配置 `contextWindow` 上下文大小限制（16k/32k/64k/128k），在达到阈值前动态滑窗剔除历史信息，杜绝 Context Overflow；
- 🔗 **深度工具生态穿透**：原生接入 Model Context Protocol (MCP) 客户端，集成 Python 隔离安全代码执行沙箱；
- 🗄️ **双向量数据库按需架构**：SPI 适配层无缝支持 **Qdrant** 与 **Milvus**，默认部署轻量 Qdrant，配置解耦按需一键切换；
- 📊 **全链路可观测性与审计（Observability & Audit）**：对标 OpenTelemetry 与 Langfuse 规范，提供甘特图级调用链跟踪（Trace）、精准 Token 统计与成本核算。

---

## 模块组织架构

```text
lingpan/
├── apps/
│   └── lingpan-web/           # 管理控制台 (Next.js 14 + React Flow + Tailwind + shadcn)
├── services/
│   ├── lingpan-control/       # 控制面服务 (FastAPI, 蓝图 DSL, 租户管理)
│   ├── lingpan-runtime/       # 执行面核心 (AgentScope 2.0.12 多智能体引擎, SSE 推流)
│   ├── lingpan-worker/        # 异步任务节点 (切片/评测)
│   └── lingpan-sandbox/       # 隔离代码沙箱 (原生加固 / 非特权 UID 10001 断网运行)
├── packages/
│   └── schema/                # 跨端契约包 (TypeScript Types, Pydantic Models, DSL 规范)
├── deploy/
│   ├── environments/          # 多环境配置矩阵 (.env.local / .env.test / .env.reg / .env.stage / .env.production)
│   └── docker-compose/        # 生产就绪型全栈容器编排与 Nginx 反向代理
└── docs/                      # 架构、高可用与建设里程碑设计文档
```

---

## 一键容器化部署 (Docker Compose 生产推荐)

灵磐已提供完整的全栈一键编排方案，包含 **接入网关（Nginx SSE 不缓冲）、前端控制台、控制面服务、执行面引擎、安全沙箱、PostgreSQL 16、Redis 7 以及按需向量数据库（Qdrant / Milvus）**。

### 1. 极速一键部署 (推荐)
工程内置了具备 **专用服务账号门禁 (lingpan)**、**Root 误触安全熔断** 与 **多环境动态调度** 的生产级管理脚本：

```bash
# 生产基线：切换至平台专用服务账号 (固定 UID 10001)
su - lingpan

# 1. 本地全栈一键拉起 (默认拉起轻量 Qdrant 向量库)
./scripts/run-rootless.sh local

# 2. 其它环境一键部署 (支持 test / reg / stage / production)
./scripts/run-rootless.sh test          # 自动化测试环境
./scripts/run-rootless.sh reg           # QA 回归环境
./scripts/run-rootless.sh stage         # 预发布环境 (自动附加 cgroups 资源限额)
./scripts/run-rootless.sh production    # 生产正式环境 (自动附加 cgroups 资源限额)

# 3. 停止全栈服务
./scripts/run-rootless.sh local down
```

> **安全与运维账号约束**：  
> 1. **专用服务用户规范**：平台严格要求以统一的 `lingpan` 账号（UID 10001）运行。严禁用不同非 root 个人用户随意启动，杜绝持久化卷 (Postgres/Redis) UID 权限锁死和 Rootless Docker 守护进程分裂；  
> 2. **Root 熔断拦截**：若运维误使用 `sudo` 或在 `root` 下执行，脚本会自动触发**安全阻断**，防止宿主机卷属主被污染。

---

### 2. 宿主机服务账号一次性配置 (生产环境)
在目标 Linux 宿主机上，初始化创建专用用户并配置 Rootless 守护进程：
```bash
# 1. 创建固定 UID/GID 为 10001 的专用账号并开启驻留
sudo groupadd -g 10001 lingpan
sudo useradd -u 10001 -g lingpan -m -s /bin/bash -d /home/lingpan lingpan
sudo loginctl enable-linger lingpan

# 2. 切换账号并拉起 Rootless Docker 服务
su - lingpan
dockerd-rootless-setuptool.sh install
systemctl --user enable --now docker
```

---

### 3. 手动 Docker Compose 一键启动

若偏好原生命令，**同样必须先切换至专用服务用户 `lingpan`** 并确保连接 Rootless Docker Socket，再进入 `deploy/docker-compose` 目录拉起（严禁使用 `root` 或其他个人账号直接执行）：

```bash
# 1. 切换至专用服务账号并确认 Rootless Socket
su - lingpan
export XDG_RUNTIME_DIR=/run/user/$(id -u)
export DOCKER_HOST=unix://$XDG_RUNTIME_DIR/docker.sock

cd deploy/docker-compose

# 2. 默认拉起全栈核心矩阵 (包含 Qdrant)
docker compose --env-file ../environments/.env.local up -d

# 3. 查看各容器健康运行状态
docker compose ps
```

#### 按需切换/部署 Milvus 向量数据库：
系统通过 Docker Compose Profiles 实现了向量存储解耦，默认只启动轻量的 Qdrant 单容器以极度节省内存。若需切换/拉起分布式企业级 Milvus：
```bash
# 启动时追加 --profile milvus 参数
docker compose --env-file ../environments/.env.local --profile milvus up -d
# 或直接在 deploy/environments/.env.local 中设置 VECTOR_DB=milvus
```

---

### 4. 验证与访问端点

全栈拉起后，统一通过接入网关进行访问与调度：

| 组件 / 触点 | 访问地址 | 说明 |
| :--- | :--- | :--- |
| **Studio 编排画布与工作台** | `http://localhost:8080` | Next.js 14 + React Flow 现代化编排与调试控制台 |
| **控制面 API 文档** | `http://localhost:8080/api/control/docs` | Swagger OpenAPI 文档 (蓝图校验、版本发布) |
| **执行面 SSE 流式端点** | `http://localhost:8080/api/runtime/chat` | AgentScope 2.0.12 多 Agent 协同与零缓冲长连接推流 |
| **Qdrant 向量控制台** | `http://localhost:6333/dashboard` | 默认轻量向量数据库 Web 仪表盘 |

---

## 本地源码调试与混合开发 (Hybrid Dev)

若需要修改后端或前端源码进行热重载开发：

### 1. 仅启动后端基础依赖中间件
```bash
cd deploy/docker-compose
docker compose --env-file ../environments/.env.local up -d postgres redis qdrant
```

### 2. 本地启动控制面微服务 (`lingpan-control`)
```bash
cd services/lingpan-control
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000 --reload
```

### 3. 本地启动执行面核心引擎 (`lingpan-runtime`)
```bash
cd services/lingpan-runtime
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8001 --reload
```

### 4. 本地启动前端 Studio 控制台 (`lingpan-web`)
```bash
pnpm install
pnpm dev:web
# 访问 http://localhost:3000 进行画布与流式前端开发
```

---

## 文档索引

- 📘 [项目建设里程碑与交付清单](docs/PROJECT_MILESTONES.md)
- 📐 [详细系统设计文档 (System Detailed Design)](docs/LingPan_Detailed_Design.md)
- 📈 [万级并发高可用架构演进方案 (High Concurrency Architecture)](docs/LingPan_High_Concurrency_Architecture.md)
- 🌐 [多环境分层部署与配置规范 (Multi-Environment Guide)](docs/MULTI_ENVIRONMENT_DEPLOYMENT.md)
- 🛡️ [Rootless Docker 安全加固指南](docs/ROOTLESS_DOCKER_DEPLOYMENT.md)
- 🤖 [智能体角色行为准则与提示词规范 (AGENTS.md)](AGENTS.md)
