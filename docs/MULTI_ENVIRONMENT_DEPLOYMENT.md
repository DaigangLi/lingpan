# 灵磐（LingPan）多环境部署与配置治理规范 (Multi-Environment Guide)

本文档面向 SRE、DevOps 及系统工程师，定义灵磐平台在 **`local` (本地)**、**`test` (测试)**、**`reg` (回归)**、**`stage` (预发)** 与 **`production` (生产)** 五套环境下的配置分层与启动规范。

---

## 一、 五环境矩阵定义与用途

| 环境标识 | 环境全称 | 核心目标 | 资源配置形态 | 敏感配置来源 |
| :--- | :--- | :--- | :--- | :--- |
| **`local`** | Local Development | 开发者本地联调、新功能敏捷拼装 | 单机 Docker / 轻量单副本 / DEBUG 日志 | 本地 `.env.local` 模版 |
| **`test`** | Automated Test / CI | 跑单元测试与端到端自动化回归 | 独立 CI Runner / 快速销毁 / Mock 模型 | `.env.test` 或 CI 环境变量 |
| **`reg`** | Regression QA | QA 功能验证、多智能体蓝图验收 | 稳定测试机集群 / 挂载测试数据库 | `.env.reg` |
| **`stage`** | Staging / Pre-release | 预发布压测、1:1 模拟生产网络拓扑 | 预发 Kubernetes / 真实模型切片 | `.env.stage` / 密钥管理系统 |
| **`production`** | Production | 生产正式对外、万级并发高可用运行 | K8s 多副本 / HPA 伸缩 / 读写分离 / 物理集群 | 严禁明文，由 Vault / KMS 动态注入 |

---

## 二、 目录结构与配置分层

```text
lingpan/
├── deploy/
│   ├── environments/                 # 统一多环境配置目录
│   │   ├── .env.local                # 本地环境配置 (可直接修改)
│   │   ├── .env.test                 # CI 测试环境配置
│   │   ├── .env.reg                  # QA 回归环境配置
│   │   ├── .env.stage                # 预发环境配置
│   │   └── .env.production           # 生产环境模板 (敏感字段禁止入 Git)
│   └── docker-compose/
│       ├── docker-compose.yml        # 基础服务拓扑模版
│       └── docker-compose.prod.yml   # 生产/预发叠加配置 (cgroups 资源硬限制与双副本)
└── scripts/
    └── run-rootless.sh               # 多环境一键安全调度脚本
```

---

## 三、 多环境一键启动命令

脚本内嵌了 **非 root 安全检测（防误触）** 与 **多环境动态参数注入**：

```bash
# 1. 启动本地开发环境 (默认)
./scripts/run-rootless.sh local

# 2. 启动自动化测试环境
./scripts/run-rootless.sh test

# 3. 启动 QA 回归环境
./scripts/run-rootless.sh reg

# 4. 启动预发环境 (自动合并 docker-compose.prod.yml 配额限制)
./scripts/run-rootless.sh stage

# 5. 启动生产正式环境 (严格遵循 Rootless 与资源配额)
./scripts/run-rootless.sh production

# 停止指定环境的服务
./scripts/run-rootless.sh local down
./scripts/run-rootless.sh production down
```

---

## 四、 生产环境敏感凭据规范

在部署 `production` 环境时：
1. 绝对**禁止将带真实密码的 `.env.production` 提交至代码仓库**；
2. 推荐使用外部配置中心或 CI 流水线注入变量：
   ```bash
   # CI/CD 流水线拉起生产环境示例
   export POSTGRES_PASSWORD=$(vault kv get -field=pg_pwd secret/lingpan)
   export SECRET_KEY=$(vault kv get -field=jwt_key secret/lingpan)
   ./scripts/run-rootless.sh production
   ```
