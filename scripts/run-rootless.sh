#!/usr/bin/env bash
# ==============================================================================
# 灵磐 (LingPan) 生产级多环境安全启动脚本
# 支持环境: local | test | reg | stage | production
# ==============================================================================

set -eo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${BLUE}==================================================================${NC}"
echo -e "${BLUE}         灵磐 (LingPan) - 企业智能体平台多环境启动调度器            ${NC}"
echo -e "${BLUE}==================================================================${NC}"

# 1. 安全门禁：严禁以 root 权限运行
if [ "$EUID" -eq 0 ]; then
    echo -e "${RED}❌ [安全阻断] 灵磐严禁使用 root / sudo 权限直接启动！${NC}"
    echo -e "请切换至专用服务账号后重试，执行: ${CYAN}su - lingpan${NC}"
    exit 1
fi

# 2. 专用服务账号门禁 (必须为 lingpan 专用账号，允许通过 IGNORE_USER_CHECK=1 跳过本地调试)
EXPECTED_USER="lingpan"
CURRENT_USER=$(whoami)

if [ "$CURRENT_USER" != "$EXPECTED_USER" ] && [ "${IGNORE_USER_CHECK:-0}" != "1" ]; then
    # 如果系统存在 lingpan 用户，且当前用户不是 lingpan
    if id "$EXPECTED_USER" >/dev/null 2>&1; then
        echo -e "${RED}❌ [账号门禁] 灵磐生产规范要求仅允许以专用服务用户 '${EXPECTED_USER}' 启动！${NC}"
        echo -e "${RED}原因说明：以不同非 root 用户启动会导致持久化数据卷 (Postgres/Redis) UID 权限冲突锁死，并在 Rootless 模式下导致守护进程分裂。${NC}"
        echo -e "请切换用户后重新启动："
        echo -e "  $ ${CYAN}su - lingpan${NC}"
        echo -e "  $ $0 $1 $2"
        echo -e "${YELLOW}(本地个人开发机临时调试若无 lingpan 用户，可设置 IGNORE_USER_CHECK=1 绕过)${NC}"
        exit 1
    else
        echo -e "${YELLOW}ℹ [开发提示] 当前系统未检测到专用账号 '${EXPECTED_USER}'，当前用户: ${CURRENT_USER}。${NC}"
        echo -e "${YELLOW}生产环境请严格执行: sudo useradd -u 10001 -m -s /bin/bash lingpan${NC}"
    fi
fi

# 2. 解析参数
ENV_ARG="${1:-local}"
ACTION="${2:-up -d}"

# 支持的环境校验
VALID_ENVS=("local" "test" "reg" "stage" "production")
ENV_VALID=false
for e in "${VALID_ENVS[@]}"; do
    if [ "$ENV_ARG" == "$e" ]; then
        ENV_VALID=true
        break
    fi
done

if [ "$ENV_VALID" = false ]; then
    echo -e "${RED}❌ [错误] 无效的目标环境: '$ENV_ARG'${NC}"
    echo -e "可用环境选项: ${CYAN}local | test | reg | stage | production${NC}"
    echo -e "用法示例: $0 <环境> [compose命令]"
    echo -e "  - 本地启动:     $0 local"
    echo -e "  - 测试环境:     $0 test"
    echo -e "  - 回归环境:     $0 reg"
    echo -e "  - 预发环境:     $0 stage"
    echo -e "  - 生产启动:     $0 production"
    echo -e "  - 停止环境:     $0 local down"
    exit 1
fi

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$PROJECT_ROOT/deploy/environments/.env.${ENV_ARG}"
COMPOSE_DIR="$PROJECT_ROOT/deploy/docker-compose"

if [ ! -f "$ENV_FILE" ]; then
    echo -e "${RED}❌ [错误] 未找到环境配置文件: $ENV_FILE${NC}"
    exit 1
fi

echo -e "${GREEN}✓ [通过] 选定运行环境: ${CYAN}${ENV_ARG}${NC}"
echo -e "${GREEN}✓ [通过] 加载环境配置: ${ENV_FILE}${NC}"

# 3. 检查并适配 Rootless Docker Socket
ROOTLESS_SOCKET="unix://${XDG_RUNTIME_DIR:-/run/user/$(id -u)}/docker.sock"
if [ -S "${XDG_RUNTIME_DIR:-/run/user/$(id -u)}/docker.sock" ]; then
    export DOCKER_HOST="$ROOTLESS_SOCKET"
fi

cd "$COMPOSE_DIR"

# 4. 组装 compose 文件（如果是 stage/production，叠加生产加固配置）
COMPOSE_FILES="-f docker-compose.yml"
if [ "$ENV_ARG" == "production" ] || [ "$ENV_ARG" == "stage" ]; then
    if [ -f "docker-compose.prod.yml" ]; then
        COMPOSE_FILES="-f docker-compose.yml -f docker-compose.prod.yml"
        echo -e "${GREEN}✓ [通过] 叠加应用生产高可用限制: docker-compose.prod.yml${NC}"
    fi
fi

# 5. 向量数据库部署策略：默认仅启动 Qdrant，配置 VECTOR_DB=milvus 时才激活 Milvus Profile
TARGET_VECTOR_DB=$(grep -E "^VECTOR_DB=" "$ENV_FILE" 2>/dev/null | cut -d'=' -f2 | tr -d ' "\r\n' || echo "qdrant")
PROFILE_ARGS=""
if [ "$TARGET_VECTOR_DB" == "milvus" ]; then
    PROFILE_ARGS="--profile milvus"
    echo -e "${GREEN}✓ [向量库按需] 配置选定: ${CYAN}Milvus${NC} (已激活 --profile milvus)${NC}"
else
    echo -e "${GREEN}✓ [向量库按需] 默认选定: ${CYAN}Qdrant${NC} (未启动 Milvus，节省内存)${NC}"
fi

echo -e "\n${BLUE}正在调度 Docker 编排 ($ACTION)...${NC}"
docker compose --env-file "$ENV_FILE" $COMPOSE_FILES $PROFILE_ARGS $ACTION

echo ""
echo -e "${GREEN}==================================================================${NC}"
echo -e "${GREEN}✓ 灵磐 (${ENV_ARG}) 环境执行完成！${NC}"
echo -e "  - 访问端口: 8080 (可在 .env.${ENV_ARG} 中调整)"
echo -e "  - 停止该环境命令: $0 ${ENV_ARG} down"
echo -e "${GREEN}==================================================================${NC}"
