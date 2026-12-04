# 灵光晤 后端运维文档

> ## ⚠️ V5 变更说明（2026-12-02）
> - `ideas` 表已删除（迁移 `20261202000000_remove_ideas`）；接口 `/cards/:id/ideas`、`/ideas/:id` 已移除。
> - `/warehouse/stats` 返回体改为 `{counts:{total,trash}}`；验收时不再看 `ideaCount` 字段。
> - 后端源码部署流程不变：本地 `scp -r src/*` → 服务器 `./node_modules/.bin/tsc -p tsconfig.json` → kill 旧 PID → `nohup node dist/main.js > app.log 2>&1 &` → `/health` 验证。

> ## ⚠️ V6 变更说明（2026-12-04）
> - **daily 模块整体删除**：`src/daily/` 四个文件、`/today` 与 `/today/refresh` 接口、`node-cron` 依赖全部移除；不再有 08:00 定时任务与当日组。
> - **现行逻辑**：仓库满 5 张即可在「今日卡片」页随机显示一组 5 张；点「再来一组」无限次纯随机换组，刷过的卡片也可能再次出现。
> - `daily_groups` 表保留（历史数据不丢），代码不再读写；`GET/PUT /config` 接口保留但前端不再调用，设置页已删「时间范围」。
> - 部署验收改为 `/health` 返回 200；下方正文凡出现 `daily.service.ts` / `/today` / 定时任务处均为 V4 历史描述，以本声明为准。

> ## ⚠️ V7 变更说明（2026-12-04）
> - **恢复「想法记录」**：`ideas` 表由迁移 `20261204000000_add_ideas` 重建；`src/ideas/` 模块与 4 个接口（GET/POST `/cards/:id/ideas`、PATCH/DELETE `/ideas/:id`）恢复。
> - **部署必须执行迁移**：后端编译/重启前先 `npx prisma migrate deploy`，否则想法相关接口会因表不存在报错。
> - **今日卡片删除体验**：删除当前卡片后仅在原槽位从右侧补一张新卡，不重洗整组、不改变其他卡片翻面状态。
> - `20261202000000_remove_ideas` 仍保留历史迁移；V7 通过后续 add 迁移重建表，不可删除任一迁移文件。

> ## ⚠️ V8 变更说明（2026-12-04）
> - **产品术语更新**：写卡片页正文称「灵光」，后续追加内容称「回响」；「今日卡片」改称「今日回响」，「卡片仓库」改称「灵光仓库」。
> - 仅前端文案与弹层尺寸调整；后端接口、数据库字段与部署流程不变。

> 最后核对：2026-11-30。所有命令在本地终端执行，通过 `ssh ubuntu@43.143.64.161` 连接服务器。

## 1. 线上架构

| 项 | 值 |
|---|---|
| 域名 | `https://api.xueqintong.cn`（解析到 `43.143.64.161`） |
| 前端 | 微信小程序，代码在 `lingguangwu-app`，`API_BASE` 指向上面域名 |
| 后端目录 | `/opt/lingguangwu-server`（属主 ubuntu） |
| 运行方式 | systemd 服务 `lingguangwu.service` |
| 启动命令 | `/usr/local/bin/node dist/main.js` |
| 监听端口 | `3001`（`src/main.ts` 为 `process.env.PORT || 3001`，可用环境变量覆盖；docker-compose.yml 的 3002 为容器场景） |
| 反向代理 | NGINX：80→443，`api.xueqintong.cn` → `127.0.0.1:3001` |
| HTTPS 证书 | `/etc/letsencrypt/live/xueqintong.cn/`（certbot 自动续期） |
| 数据库 | Docker 容器 `lingguangwu-db`（postgres:16-alpine），端口 5432 |
| 环境配置 | `/opt/lingguangwu-server/.env`（DATABASE_URL / JWT_SECRET / WECHAT_APPID / WECHAT_SECRET） |
| 定时任务 | 无（daily 模块与 node-cron 已移除，按需随机） |

> 同机还跑着别的站点（班级打卡 3000、BookNotes Digest 8000），改 NGINX 时注意别动到其他 `server` 块。

## 2. 常用运维命令

```bash
# 连接服务器
ssh ubuntu@43.143.64.161

# 服务状态 / 日志
sudo systemctl status lingguangwu.service --no-pager
sudo journalctl -u lingguangwu.service -f --no-pager      # 实时日志
sudo journalctl -u lingguangwu.service -n 100 --no-pager  # 最近100行

# 重启 / 停止 / 启动
sudo systemctl restart lingguangwu.service
sudo systemctl stop lingguangwu.service
sudo systemctl start lingguangwu.service

# NGINX
sudo nginx -t && sudo systemctl reload nginx

# 数据库容器
sudo docker ps --filter name=lingguangwu-db
sudo docker restart lingguangwu-db
# 进库（密码见服务器 .env 的 DATABASE_URL）
sudo docker exec -it lingguangwu-db psql -U lgw -d lingguangwu
```

## 3. 部署后端代码（标准流程）

项目目录**没有 git 仓库**，不要指望服务器上 `git pull`。从本地传改动的源文件上去编译：

```bash
# 在本地项目根目录执行（传你改过的源文件；.env / node_modules / dist 不要传）
scp lingguangwu-server/src/cards/cards.service.ts \
    ubuntu@43.143.64.161:/opt/lingguangwu-server/src/cards/cards.service.ts

# 登录服务器编译并重启
ssh ubuntu@43.143.64.161
cd /opt/lingguangwu-server
npm run build          # tsc 编译到 dist/
sudo systemctl restart lingguangwu.service
sudo systemctl status lingguangwu.service --no-pager
```

验证：

```bash
curl -s https://api.xueqintong.cn/health
```

看到 `{"status":"ok"}` 即服务正常；再到小程序「今日卡片」页确认能随机出一组 5 张。

## 4. 部署注意事项

- **先备份再动**：改文件前 `cp xxx.ts xxx.ts.bak`，编译失败或起不来可回滚源文件再 `npm run build && sudo systemctl restart ...`。
- **`.env` 绝不能覆盖**：本地 `.env` 与服务器可能不同，部署只传 `src/` 下改动的 `.ts` 文件。
- **`.env` / `JWT_SECRET` / `WECHAT_SECRET` 绝不提交 git**（GitHub 仓库 `aurora-echo-miniapp`，基线 tag `v1.0.0`）。
- **前端改动不上服务器**：`lingguangwu-app` 的代码在微信开发者工具重新编译、上传体验版/提交审核即可。
- **数据库 schema 变更**：如果改了 `prisma/schema.prisma`，编译后还要 `npx prisma migrate deploy`（或按 prisma 目录里的 SQL 手动执行），再重启服务。

## 5. 常见故障排查

| 现象 | 排查 |
|---|---|
| 接口 502 / 连不上 | `sudo systemctl status lingguangwu.service`；`curl http://127.0.0.1:3001/health`；确认 NGINX `proxy_pass` 指向 3001 |
| 服务反复重启 | `sudo journalctl -u lingguangwu.service -n 100 --no-pager` 看启动报错；多半是 `.env` 缺项或数据库连接失败 |
| 数据库连不上 | `sudo docker ps --filter name=lingguangwu-db` 看容器是否 Up；核对 `.env` 的 `DATABASE_URL` |
| HTTPS 证书过期 | `sudo certbot certificates`；`sudo certbot renew` 后 `sudo systemctl reload nginx` |
| 改了代码没生效 | 确认执行了 `npm run build` 且 `sudo systemctl restart lingguangwu.service`；`src/main.ts` 端口写死 3001，别改 docker-compose 的 3002 |
