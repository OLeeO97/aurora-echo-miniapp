# 灵光晤

微信小程序：写下种子想法，每天与过往的卡片重逢。

## 项目结构

```
.
├── lingguangwu-app/      # UniApp + Vue3 小程序前端
├── lingguangwu-server/   # NestJS + Prisma 后端
└── cankanwendang/        # PRD、架构、原型、部署文档
```

## 本地开发

### 后端

```bash
cd lingguangwu-server
cp .env.example .env       # 填入实际环境变量
npm install
npx prisma migrate dev
npm run build
npm start                  # 默认监听 3001
```

### 前端

```bash
cd lingguangwu-app
npm install
npm run dev:mp-weixin
```

用微信开发者工具导入 `dist/dev/mp-weixin`，API 会连 `http://localhost:3001`。

## 环境变量

见 `lingguangwu-server/.env.example`，包含：

| 变量 | 说明 |
|---|---|
| `DATABASE_URL` | PostgreSQL 连接串 |
| `JWT_SECRET` | JWT 签名密钥（`openssl rand -hex 32` 生成） |
| `WECHAT_APPID` | 微信小程序 AppID |
| `WECHAT_SECRET` | 微信小程序 AppSecret |
| `PORT` | 服务端口（默认 3001） |

## 生产构建与部署

```bash
cd lingguangwu-app && npm run build:mp-weixin
```

微信开发者工具导入 `dist/build/mp-weixin` 上传（生产版 API 指向 `https://api.xueqintong.cn`）。

后端部署见 `cankanwendang/DEPLOYMENT.md`。

## 核心规则

- 每天 08:00（Asia/Shanghai）为每位用户生成一组 5 张卡片，当天不变；08:00 前展示昨天的组。
- 仓库满 5 张卡片才解锁推送。
