FROM docker.1ms.run/library/python:3.11-slim

# 1. 安装基础依赖
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

# 2. 安装常用数据分析依赖
RUN pip install --no-cache-dir \
    pandas numpy matplotlib seaborn requests openpyxl

# 3. 创建专属非特权沙箱用户 (UID 10001)
RUN groupadd -g 10001 sandboxgroup && \
    useradd -u 10001 -g sandboxgroup -m -s /bin/bash sandboxuser

# 4. 规范工作目录并限制权限
WORKDIR /workspace
RUN chown -R sandboxuser:sandboxgroup /workspace

# 5. 永久切换至普通受限用户（彻底脱离 root）
USER 10001:10001

CMD ["python3", "-c", "import time; time.sleep(infinity)"]
