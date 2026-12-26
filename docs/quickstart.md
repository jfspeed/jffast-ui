# 前端快速开始

面向第一次运行 jffast-ui 的开发者：起好后端，装依赖，启动前端，登录验证。

## 前提

- Node.js `^22.22.1 || ^24.0.0 || >=26.0.0`（推荐 24 LTS，`.nvmrc` 固定为 24），npm 10.x+。
- 后端 jffast 已在 `http://localhost:7200` 运行，context-path 为 `/jffast-api`。后端不在本机、或后端接的是已有共用的 MySQL / Redis 时，前端不用改代码，按下方「连接已有 / 非本机后端」配置代理即可。数据库初始化、后端启动与全栈 Docker 一键编排见后端仓快速开始：<https://github.com/jfspeed/jffast/blob/main/docs/quickstart.md>。

## 三步启动

```bash
nvm use        # 读取 .nvmrc，切到 Node 24
npm ci         # 按 package-lock.json 安装依赖
npm run dev    # 启动 Vite 开发服务器
```

打开 <http://localhost:7201>。默认登录账号 `admin` / `test1234`（公开测试填充值，登录后请立即修改；后端可用 `JFFAST_INIT_PASSWORD` 覆盖初始口令）。

> **Windows 用户**：`nvm use` 读取 `.nvmrc` 是 nvm-sh（macOS / Linux / WSL）的能力；nvm-windows 不读 `.nvmrc`，请改为 `nvm use 24`。其余命令（`npm ci`、`npm run dev`）在 PowerShell / CMD 下可直接使用。

`npm run dev` 会自动打开浏览器；7201 被占用时 Vite 直接报错退出（`strictPort`），不会自动换端口。

## 代理与 RSA 公钥

- 前端请求前缀 `/jffast-api` 由 Vite 代理转发到 `http://localhost:7200`（`VITE_API_URL` / `VITE_PROXY_TARGET`，见 `.env.development` 与 `vite.config.ts`），站内通知 WebSocket 走同一代理。
- 登录密码使用 RSA 公钥加密；开发态公钥由后端 `GET /sys/rsaPublicKey` 动态下发，前端无需配置。

## 连接已有 / 非本机后端

后端已由别人起好（或后端接的是已搭好的共用 MySQL / Redis），只是地址不是 `http://localhost:7200` 时，**不要改仓库里受 Git 管理的 `.env.development`**；在本仓根新建不入库的 `.env.development.local`（Vite 中优先级高于 `.env.development`）覆盖代理目标：

```bash
cat > .env.development.local <<'EOF'
VITE_API_URL=/jffast-api
VITE_PROXY_TARGET=http://192.168.1.10:7200
EOF
npm run dev
```

Windows PowerShell 写法：

```powershell
@'
VITE_API_URL=/jffast-api
VITE_PROXY_TARGET=http://192.168.1.10:7200
'@ | Set-Content .env.development.local -Encoding ascii
npm run dev
```

- `VITE_PROXY_TARGET`：后端地址（协议 + 主机 + 端口，不要带 `/jffast-api`）。
- `VITE_API_URL`：浏览器请求前缀，默认 `/jffast-api`，**必须与后端 context-path（`/${app.name}-api`）一致**；后端没改 context-path 就保持这一行不变。
- 前端 dev server 仍在本机 `7201` 启动并代理到后端，浏览器直接访问 `http://localhost:7201`，不存在跨域问题。
- 接 **Cloud 微服务网关**：前缀是 `/api`、地址填部署好的网关端口，用 `cloud` mode 的 `.env.cloud`（`--mode cloud` 会加载它）：

```bash
cat > .env.cloud <<'EOF'
VITE_API_URL=/api
VITE_PROXY_TARGET=http://localhost:<网关端口>
EOF
npx vite --mode cloud --port 7211
```

> 开发态（development / cloud）登录公钥由后端动态下发，不需要配置 `VITE_RSA_PUBLIC_KEY`；只有生产构建 `npm run build` 才需要注入与后端成对的公钥。前端只认上面的代理地址，后端连着哪套 MySQL / Redis 与前端无关。

## 常见问题

1. **`npm ci` 报 `EBADENGINE` 或 engine 校验失败**：Node 版本不符。执行 `nvm use`（或手动切到 24 LTS）后重试。`.npmrc` 开启了 `engine-strict`，版本不满足时安装会直接失败。
2. **登录失败**：先确认后端已启动且数据库已初始化；再确认前后端 RSA 密钥成对。开发态公钥由后端自动下发，后端更换密钥对后重启后端并刷新页面即可。
3. **登录后没有菜单、接口 404**：通常是后端未启动，或代理前缀与后端 context-path 不一致。默认两边都是 `/jffast-api`；确认 `VITE_API_URL` 与后端 `server.servlet.context-path`（`/${app.name}-api`）对应。
4. **7201 端口被占用**：`strictPort` 下 Vite 直接退出。释放占用端口，或临时换端口 `npm run dev -- --port 7211`（cloud mode 用 `npx vite --mode cloud --port 7211`），或修改 `vite.config.ts` 中 `server.port`。
5. **从其他机器用局域网 IP 访问**：dev server 监听 `0.0.0.0`，可直接用 `http://<本机 IP>:7201` 打开；页面请求经 Vite 代理转发，无需额外配置跨域。

## 常用命令

| 命令                 | 作用                                            |
| -------------------- | ----------------------------------------------- |
| `npm run dev`        | 启动开发服务器（自动打开浏览器）                |
| `npm run build`      | 生产构建（`--mode release`，必须注入 RSA 公钥） |
| `npm run build:test` | 测试环境构建（`--mode test`，不校验 RSA 公钥）  |
| `npm run lint`       | ESLint 检查，0 warning                          |
| `npm test`           | Vitest 单元测试                                 |
| `npm run test:e2e`   | Playwright 端到端冒烟测试                       |

## 生产构建与部署

```bash
VITE_RSA_PUBLIC_KEY=<与后端私钥成对的公钥> npm run build   # 产物在 dist/
```

Windows PowerShell 不支持 `VAR=value cmd` 前缀语法，改为先设环境变量再构建：

```powershell
$env:VITE_RSA_PUBLIC_KEY = '<与后端私钥成对的公钥>'; npm run build
```

生产构建必须注入 `VITE_RSA_PUBLIC_KEY`，缺失或不是合法 RSA 公钥（Base64 编码的 X.509 SPKI DER）时构建失败。容器化部署、nginx 反代与运行时变量见 [README.md 的部署章节](../README.md)。

## 下一步

- 目录结构、请求链路、权限、i18n 与常见问题：[docs/README.md](./README.md)。
- 编码规范、CRUD 工厂、组件/Hooks 准入与测试约定：[前端开发指南](./前端开发指南.md)。
- 后端数据库初始化、启动与全栈 Docker 编排：<https://github.com/jfspeed/jffast/blob/main/docs/quickstart.md>。
