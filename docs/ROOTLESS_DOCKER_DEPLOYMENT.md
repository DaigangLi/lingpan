# 灵磐（LingPan）Rootless Docker 生产级部署与加固指南

本文档指导运维团队如何在**完全非 root（Rootless）模式**下部署灵磐全栈容器环境，从物理上杜绝容器逃逸与宿主机提权风险。

---

## 一、 为什么选择 Rootless Docker？

在传统 Docker 中，守护进程 `dockerd` 拥有宿主机最高 `root` 权限。若沙箱内运行的大模型生成代码发生逃逸，宿主机将直接被黑客接管。

采用 **Rootless Docker** 模式后：
1. **守护进程运行于用户空间**：`dockerd` 运行在普通用户的独立 User Namespace 中；
2. **彻底消灭特权逃逸**：容器内哪怕是 root，映射到宿主机也只是普通无权用户（如 UID 1000），即使利用 0-day 漏洞逃逸，也无法修改宿主机系统；
3. **文件属主一致性**：挂载卷生成的文件属主为当前登录用户，不再产生权限错乱（`Permission Denied`）。

---

## 二、 宿主机专用服务账号配置（一次性基线）

为彻底避免不同非 root 用户的 UID 差异导致挂载卷（Postgres/Redis）读写权限错乱，以及 Rootless 守护进程命名空间分裂，**平台强制必须统一使用 `lingpan` 专用服务用户（固定 UID 10001）**：

### 1. 创建专用 `lingpan` 用户
```bash
# 创建固定 GID/UID 为 10001 的服务账号
sudo groupadd -g 10001 lingpan
sudo useradd -u 10001 -g lingpan -m -s /bin/bash -d /home/lingpan lingpan

# 允许其常驻运行 Rootless Docker（退出终端后进程不被杀）
sudo loginctl enable-linger lingpan
```

### 2. 检查内核支持与依赖 (Ubuntu / Debian / RHEL)
```bash
sudo apt-get install -y uidmap dbus-user-session slirp4netns
```

### 3. 切换至 `lingpan` 用户安装并拉起 Rootless Docker
```bash
# 切换至专用账号
su - lingpan

# 运行官方无 Root 守护进程安装
dockerd-rootless-setuptool.sh install

# 配置环境变量 (写入 ~/.bashrc)
echo 'export DOCKER_HOST=unix://$XDG_RUNTIME_DIR/docker.sock' >> ~/.bashrc
echo 'export PATH=/usr/bin:$PATH' >> ~/.bashrc
source ~/.bashrc

# 启用 systemd 用户级自启动守护
systemctl --user enable docker
systemctl --user start docker
```

### 3. 验证 Rootless 运行状态
```bash
docker info | grep -i "rootless"
# 输出应包含: rootless: true
```

---

## 三、 灵磐服务一键拉起

Rootless 模式已在工程中开箱即用，所有端口已调整为**免特权高位端口（如网关 8080）**：

```bash
cd deploy/docker-compose

# 使用普通用户直接拉起所有服务
docker compose up -d

# 查看状态
docker compose ps
```

* **访问控制台**：浏览器打开 `http://<宿主机IP>:8080` 进入灵磐 Studio 画布；
* **沙箱安全性**：`lingpan-sandbox` 内部默认使用 `UID 10001`，剥离了全部 Capabilities，并在内存 `tmpfs` 中断网运行，双层隔离固若金汤。
