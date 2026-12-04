# 灵光晤 — 系统架构设计文档 V4（平台无关后端 · 前端可替换）

> ## ⚠️ V5 变更说明（2026-12-02）
> **本文正文为 V4 历史架构记录，以下设计与现状不符，请勿按正文实现：**
> - **Idea model / ideas 表 / 4 个 idea API 全部删除**；`prisma/schema.prisma` 已无 Idea，`src/ideas/` 模块已删除。
> - **tier 分类整体删除**：5 份 `deriveTier` 实现全部移除；后端 `/warehouse/stats` 改返回 `{counts:{total,trash}}`（原 `{t0,t1,t2,trash}`）；`/cards` 与 `/today` 返回体不再有 `cardTier/ideaCount/ideas`。
> - 仓库 tab 改为两栏（全部/回收站），tier-mark 组件与三档配色已删。
> 代码现状以 `lingguangwu-app/src` / `lingguangwu-server/src` 为准。

> ## ⚠️ V6 变更说明（2026-12-04）——现行行为以此为准
> **本文正文为 V4 历史架构记录，以下变更优先于正文：**
> - **删除每日定时组**：`src/daily/`（controller/service/module/spec）整体删除，`/today`、`/today/refresh` 接口下线，`node-cron` 依赖移除。不再有 08:00 定时、当日组、08:00 前展示昨天组、兜底生成。
> - **现行随机逻辑**：进入「今日卡片」页时，前端调 `GET /cards` 取全量未删除卡片作候选池；满 5 张即纯随机抽 5 张展示，不足 5 张提示去写满。点「再来一组」无限次纯随机换组，允许卡片重复出现，无当日组回写语义。
> - **`daily_groups` 表保留**（历史数据不丢），代码不再读写；表唯一约束/幂等描述已废弃。
> - **`GET/PUT /config` 接口保留**但前端不再调用；`rangeDays`/`includeToday`/`dedupeDays` 三项配置不再生效，设置页已删「时间范围」。
> - 正文中所有 `node-cron`、`CRON` 时序节点、`daily.service`、`/today`、`候选池摘要`、`当日组引用`、R-1/R-5/R-6 决策均为 V4 历史内容，已废弃。

> ## ⚠️ V7 变更说明（2026-12-04）——现行行为以此为准
> - **恢复 Idea model / ideas 表 / 4 个 idea API**：`prisma/schema.prisma` 重新包含 `model Idea`，`src/ideas/` 模块恢复；迁移 `20261204000000_add_ideas` 在 V5 的 drop 之后重建表。
> - **tier 三档分类仍不恢复**：`/warehouse/stats` 仍返回 `{counts:{total,trash}}`，`/cards` 不返回 `cardTier/ideaCount`，想法不再派生分类。
> - **今日卡片删除为单卡替换**：不调用 `fetchToday()`；仅在被删索引 `splice` 一张候选卡，保持 `groupVersion` 与其他卡片 flip 状态不变。
> - 正文中 Idea / ideas API 相关架构描述自 V7 起重新有效；V5 中「全部删除」口径作废。

> ## ⚠️ V8 变更说明（2026-12-04）——现行术语以此为准
> - **展示层术语**：灵光 = `card.content`；回响 = Idea 记录；今日回响 = 今日卡片页；灵光仓库 = 仓库页。
> - 数据库模型与 API 契约不变：`cards.content` / `ideas.content` / `/cards` / `/ideas/:id` 名称保持不变，仅小程序 UI 文案调整。
> - 弹层高度调整为屏幕 82%、上限 88%，详情卡 flex 填充；遮罩 `z-index: 1000` 高于 tabBar 的 999，避免底部穿帮。

> ## ⚠️ V9 变更说明（2026-12-04）——现行行为以此为准
> - `pages.json` 已移除今日回响页与灵光仓库页的 `enablePullDownRefresh`，对应 `onPullDownRefresh` 监听与 `uni.stopPullDownRefresh()` 一并删除。
> - 今日回响页仅在进入页面、`onShow` 候选池校验、删除补位和点击「再来一组」时更新当前组；不再有下拉整组重洗入口。

> **V4 正式切换声明（2026-11-27）**：本文档已从 V3.x 的微信云开发方案**正式切换**为「平台无关后端 + 可替换前端」架构。技术框架以 `dev-roadmap.html`（技术框架 V2）为准：前端 uni-app（Vue 3 + TypeScript）一套代码编译微信小程序与 iOS/Android APP；后端 NestJS + REST/OpenAPI + JWT + PostgreSQL/Prisma + node-cron + Docker Compose。**后端一次成型，跨端时后端零改动，只换前端编译目标与 `platform/` 适配。** 本文的**产品规则、卡片分类派生、交互约定、视觉口径、页面与组件清单**沿用 V3.5 定稿内容，全部保留；仅把云端实现、鉴权、数据模型、任务与部署迁移到新栈。V3.x 中「微信云开发 / 云函数 / 云数据库 / `_openid` 隔离 / `wx.cloud` 调用」全部作废，**请勿按旧云函数章节开工**。

- **项目名称**：`lingguangwu`（前端仓库 `lingguangwu-app`，后端仓库 `lingguangwu-server`）
- **文档类型**：架构设计 V4 平台无关版（卡片版 + 设置页 + 分类/回收站 + 翻面/弹层 + 封面/内联编辑精调 + 视觉口径对齐）
- **上游输入**：`diary-prd.md` V3、`diary-prototype.html`（5 屏定稿）、用户对三分类/四栏/回收站/翻面/弹层/封面/内联编辑/玻璃质感/备忘录弹层的新规则、`dev-roadmap.html` V2（技术框架 V2）
- **架构师**：高见远（Gao）
- **语言**：简体中文

---

## 0. 架构决策摘要（TL;DR）

| 关键决策          | 结论                                                                            | 一句话理由                                                       |
| ------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 产品形态          | **灵光晤卡片版**：种子想法卡片 / 每日随机 5 张 / 追加新想法                                        | PRD V3 与定稿原型已确认，不再是「日记」概念                                   |
| 客户端技术         | **uni-app（Vue 3 + TypeScript）**，一套代码编译小程序 + iOS/Android APP                   | 本期先出小程序，长期目标是 APP；共享业务层复用，跨端只改编译目标与 platform 适配             |
| **后端方案（已选定）** | **平台无关 HTTP 服务：NestJS + REST/OpenAPI + JWT + PostgreSQL/Prisma**              | 后端一行不改地服务小程序和 APP；不绑微信生态，跨端零返工                              |
| **随机展示**      | **仓库满 5 张即可随机显示一组；`GET /cards` 取候选池，前端纯随机抽 5 张**                          | 无需后台定时；刷过的卡片也可能再次出现                                           |
| **展示入口（已确认）** | **仅站内「今日卡片」页，不做订阅消息、不做授权、不发提醒**                                               | 进入页面时按需随机生成，不发任何消息                                           |
| 登录与隔离         | 微信 `wx.login` 拿 code → 后端 `/auth/wechat` 换 **JWT**；JWT 里放 `user_id`，不放 openid | openid 只是登录方式之一，存进 `user_identities`；跨端加 Apple / 手机号登录不动业务层 |
| 数据一致性         | 准实时（写后即读 + 下拉刷新 + 本地缓存兜底）                                                     | 个人自用无强一致需求，避免过度设计                                           |
| 新想法模型         | 独立 `ideas` 表 + `card_id` 外键引用                                                 | 新想法按时间正序追加；原文与新想法均可在弹层内**原位编辑**，不跳页                         |
| 「再来一组」        | **按钮化组件 + 点击反馈**；前端无限次纯随机换组（无当日组概念），旧卡左飞出/新卡右飞入                              | 允许卡片重复出现；动画放慢更自然、飞入后**直接固定**无二次回弹                           |
| 设置页           | 新增独立 `pages/settings`（非 tabBar），顶栏齿轮进入                                        | 承载三项配置与账号/本地数据操作                                            |
| **卡片分类**      | **派生计算** `cardTier`（按新想法条数：0 / 1–4 / ≥5 → 浅米白三角 / 淡橘四角 / 深棕黑雪花）               | 分类完全由 idea 条数决定，不存死字段，避免双写不一致                               |
| **回收站**       | `cards.deleted_at` 软删除 + 仓库页内第四栏筛选态（不建独立页）                                    | 删除进回收站可恢复；永久删除才物理删除；与其余三栏同构复用仓库页                            |
| **四栏统计**      | 后端 `GET /warehouse/stats` 统一聚合，分类派生口径前后端共用                                    | 一处算数、口径一致，避免客户端各自统计导致数字漂移                                   |
| **无详情页 + 弹层** | **取消独立详情页**（页面 6→5），原详情功能由 `card-modal` 组件弹层承接，today/warehouse 复用             | 不跳页、背景模糊 + 卡片居中升起（抽卡效果）；**编辑卡片/想法均在弹层内原位完成**                |
| **封面即分类态**    | today 页 5 张卡**封面直接显示该卡分类配色与图形**（细线三角/四角/雪花片，约 70% 深度玻璃质感）                     | 翻开前即可见分类，封面本身即信息；点击翻面显示正文，再点弹层                              |
| **覆盖态圆角**     | `fan-card` 叠放与 `card-modal` 升起统一圆角矩形，禁止尖角                                     | 视觉柔和一致，纯样式约定                                                |
| **跨端边界**      | 前后端只依赖 HTTPS + OpenAPI + JWT；平台能力收进 `platform/`                               | 跨端时后端零改动，业务页面照旧，只换编译目标与登录/推送适配                              |
| 本期范围          | 纯文字卡片，仅 P0 + P1；不做图片/云存储、订阅消息、隐私锁、统计热力图                                       | PRD V3 + 用户新规则已确认；四栏为纯图形+数量                                 |

---

## 1. 实现方案与整体架构

### 1.1 核心技术难点分析

1. **每天可靠地生成 5 张卡片**：小程序**没有可靠的后台定时能力**，"每日固定时间生成"必须由服务端定时任务完成。新方案由后端 node-cron 在服务器上执行，对小程序和 APP 一视同仁。
2. **候选硬门槛**：PRD V3 规定候选池 **< 5 张时不生成、不展示任何卡片并提示**；只有 **≥ 5 张**才随机生成 5 张。判定必须在后端生成与客户端兜底两处保持一致。
3. **「再来一组」的本地换组**：客户端要能在离线/弱网下快速换一组，同时不破坏当日组的跨设备一致性——需要把候选池摘要缓存到客户端，并明确"换组只改本地视图、不回写后端"。
4. **新想法不改写原文**：卡片原文只读，新想法用独立关联记录（`ideas`）追加；删除卡片时级联删除新想法并清理当日组引用。
5. **统一身份与用户隔离**：JWT → `user_id` → 所有查询 `WHERE user_id = ?`，小程序 openid / Apple sub / 手机号只是登录方式之一，存进 `user_identities`，不参与业务数据归属。
6. **卡片视觉还原**：5 张扇形层叠（3 上 2 下、固定旋转角）、三档约 70% 深度半透明玻璃质感（浅米白/淡橘/深棕黑 + 暗金雪花纹理）、缩小的低饱和图形与右上角极小等级标——按 `cardTier` 派生 + 前端 WXSS/CSS（`backdrop-filter` + 内高光）映射实现，不引入图片资源。
7. **分类派生一致性**：按"卡片下方新想法条数"分三类（0 条浅米白三角 / 1–4 条淡橘四角 / ≥5 条深棕黑雪花），随新想法增删自动变化——必须避免把分类存成死字段导致的双写不一致，采用派生计算并统一口径。
8. **软删除与可见性口径**：删除卡片进回收站后再恢复，期间新想法与当日组引用必须一致处理；正常列表、每日候选、回收站三者的查询口径必须严格区分 `deleted_at`。
9. **四栏数量统计一致**：三分类各自数量 + 回收站数量需按同一派生口径聚合，避免多处各自统计造成数字漂移。
10. **翻面与抽卡式弹层的表现层实现**：取消详情页后，翻面（封面→正文）与弹层（背景模糊 + 卡片居中升起）均为**纯前端 UI 状态与动画**，须保证不改动数据模型与 API 契约；弹层在 today 与 warehouse 两页复用且关闭后正确回到原页与原筛选态。
11. **封面即分类态与圆角一致性**：封面需直接呈现派生分类色/形，且分类随新想法增删变化时封面同步更新；叠放与弹层统一圆角矩形，禁止尖角。
12. **弹层内联编辑不跳页**：编辑卡片原文与编辑/删除新想法须在当前弹层以原位编辑态完成，**不再跳写卡片页**；editor 仅服务新建，编辑仍走既有 `PATCH` 契约。
13. **跨端零改动**：后端与数据库只暴露标准 HTTP 接口，业务代码不含任何 `wx.*` 依赖；微信登录压缩为 `/auth/wechat` 一个端点，跨端时只新增 `/auth/apple`、`/auth/phone` 的调用适配。

### 1.2 技术路线选型：为什么放弃微信云开发（决策记录）

| 维度      | 微信云开发（V3 旧方案，已废弃）                           | WorkBuddy 云服务                   | **平台无关自建后端（V4 已选定）**                                          |
| ------- | ------------------------------------------- | ------------------------------- | ------------------------------------------------------------- |
| 组成      | 云数据库 + 云函数 + 定时触发器                          | Database + Auth + Storage + LLM | NestJS + REST/OpenAPI + JWT + PostgreSQL + node-cron + Docker |
| 服务端定时   | 原生支持，但绑定微信                                  | 未提供，客户端触发击穿核心诉求                 | node-cron 在服务器执行，平台无关                                         |
| 登录隔离    | `_openid` 自动注入，绑定微信                         | SDK Auth，绑定平台                   | 三端登录统一换 JWT，`user_id` 归属                                      |
| 跨端成本    | **极高**（业务依赖 `wx.cloud`/`_openid`，APP 需重写后端） | 高（绑定 WorkBuddy）                 | **零**（前端换编译目标 + platform 适配）                                  |
| 运维成本    | 低                                           | 低                               | 中（一台轻量云主机 + Docker Compose + Caddy）                           |
| 长期目标契合度 | 差（只适合小程序单端）                                 | 差                               | **好**（后端一次成型，前后端彻底解耦）                                         |

**决策结论**：用户最终目标是 iOS + Android 跨平台 APP，要求"后端代码和服务器完全不变，只暴露接口给小程序和 APP，跨端时只重写前端调接口"。微信云开发的 `_openid` 权限、`wx.cloud` 调用、`code2session` 登录都是跨端锁定的最大返工源，因此 V4 正式放弃。

> 保留说明：V3 的"低运维 + 原生定时"在小程序单端阶段成立，但与新目标冲突；V4 用一台轻量服务器 + Docker Compose 承担同等运维强度，同时换取跨端零返工。

### 1.3 最终选定：平台无关后端，一次成型

**已选定：NestJS + REST/OpenAPI + JWT + PostgreSQL/Prisma + node-cron + Docker Compose。**

- **API 是唯一契约**：前后端只依赖 HTTPS + RESTful + OpenAPI + JWT。业务接口里没有一个是「微信专用」的，微信只出现在 `/auth/wechat` 一个端点。
- **后端一次成型**：所有业务规则（分类派生、候选池、去重、硬门槛、软删除、统计聚合）写在后端 service 层，小程序与 APP 共用完全相同的结果。
- **前端可替换**：uni-app 单仓库两个编译目标；共享页面/组件/状态/请求封装，`platform/` 隔离登录、推送、存储、打包差异。
- **按时序推进**：先完成后端一次成型，再出小程序前端，最后编译双端 APP（见 `dev-roadmap.html` 第 08 节五阶段）。

### 1.4 整体分层架构图

```mermaid
flowchart TB
    subgraph F["① 前端层 · 可替换（uni-app 单仓库，两个编译目标）"]
        direction LR
        MP["小程序壳<br/>编译到 mp-weixin"]
        AP["APP 壳<br/>编译到 iOS / Android"]
        SH["共享业务层<br/>5 页面 + 6 组件 + Pinia + api 封装"]
        PF["platform/ 适配层<br/>auth(wechat/apple/phone) · push · storage"]
    end

    subgraph C["② 契约边界 · 稳定不变"]
        direction LR
        API["HTTPS + RESTful + OpenAPI + JWT<br/>前后端只依赖这份契约"]
    end

    subgraph B["③ 后端层 · 一次成型（NestJS，平台无关）"]
        direction LR
        AU["auth 认证模块<br/>多方式登录 → 统一 JWT"]
        BS["cards / ideas / daily / warehouse 业务模块<br/>纯业务逻辑，不认平台"]
        CR["node-cron 定时任务<br/>每天 08:00 生成当日 5 张"]
    end

    subgraph D["④ 数据层 · 平台无关"]
        direction LR
        DB[("PostgreSQL + Prisma<br/>users · user_identities · cards · ideas<br/>daily_groups · user_configs")]
    end

    F --> C --> B --> D
    CR --> DB
```

**分层职责**：

- **前端层**：5 个页面 + 6 个组件 + 自定义 tabBar；只负责渲染、交互与 API 调用；翻面/弹层/动画为页内 UI 状态，**不落库**；平台差异全部收进 `platform/`。
- **契约边界**：所有业务请求带 `Authorization: Bearer <jwt>`；登录端点返回同一种 JWT；跨端时契约不变。
- **后端层**：NestJS 各模块负责业务规则、鉴权、统计聚合与定时生成；`JWT guard` 统一把 token 解析为 `user_id`，所有查询强制带 `user_id`。
- **数据层**：PostgreSQL 6 张表，分类不入库、按 idea 条数派生；用 `user_id` 关联，不存 `_openid`。

---

## 2. 页面与组件结构

> 以下页面/组件形态沿用 V3.5 定稿原型，**跨端时页面与组件原样复用**；仅登录、推送、存储、打包走 `platform/` 适配。

### 2.1 页面清单（5 个页面）

| 页面      | 路径                          | 是否 tabBar   | 职责（对应 PRD / 原型 / 新规则）                                                                                                                                       |
| ------- | --------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 登录页     | `pages/login/login`         | 否           | 顶栏品牌 + 齿轮；「登录灵光晤」卡片、微信一键登录按钮、说明「不绑手机号 · 多设备同步」、备案号；无邮箱/手机号入口（R01）。小程序调 `/auth/wechat`，APP 走 `platform/auth` 的 Apple / 手机号端点                                 |
| 今日卡片页   | `pages/today/today`         | 是（左 tab）    | 5 张**圆角**扇形层叠卡片，**封面直接显示该卡分类玻璃质感与图形**（细线三角/四角/雪花片，约 70% 深度、右上角极小等级标），点击翻面显示正文摘录，点翻开的卡弹出 `card-modal`；「再来一组」为按钮组件（点击反馈），旧卡左飞出/新卡右飞入且飞入后直接固定；候选 ≥5 展示、<5 显示提示 |
| 写卡片页    | `pages/editor/editor`       | 否（由中央 + 进入） | **仅用于新建**：「种子想法 *」多行输入 +「保存」；无标题、无图片、无草稿；保存后回今日卡片页（R02）。**原"编辑跳页到此"路径已作废**                                                                                  |
| 卡片仓库页   | `pages/warehouse/warehouse` | 是（右 tab）    | 顶部**四栏纯图形导航**（细线三角/四角/雪花片/垃圾桶图标 + 数量，连成一体 segmented）；分类栏内按日期分组倒序、标题「{日期} · N 张」、3 列网格卡片；点卡弹出 `card-modal`；回收站栏支持恢复/永久删除                                     |
| **设置页** | `pages/settings/settings`   | 否（顶栏齿轮进入）   | 微信账号区（头像/昵称按需展示）+ 随机推送配置区（三项）+ 本地数据区（清除缓存/退出登录）；其余项显示"设置功能即将上线"占位（R11/R12）                                                                                  |

> **取消独立详情页**：原 `pages/detail/detail` 删除，页面数 6→5。原详情页全部功能由 **`card-modal` 弹层组件**承接，在 today 与 warehouse 两页复用；弹层属于前端表现层，不跳转页面、不改变数据模型与 API 契约。
>
> **编辑路径作废**：编辑卡片原文、编辑/删除某条新想法，**均在 `card-modal` 弹层内以原位编辑态完成**，保存后仍停留在弹层内；`pages/editor/editor` 仅保留新建用途。编辑走 `PATCH /cards/:id`、`PATCH /ideas/:id` 契约。

**配套组件 / 模块**：

- `components/fan-card`：**圆角扇形卡片，封面即分类态**——初始封面直接显示该卡派生分类配色与图形（取自 `utils/tier.ts`；中心图形缩小、右上角极小等级标），点击翻面显示正文摘录；叠放为圆角矩形，**禁止尖角与 3D 透视尖角**；分类随新想法增删变化时封面同步更新；
- `components/card-modal`：**弹层组件（非页面）**，承接原详情页全部功能并支持**原位编辑**——**苹果备忘录式**排版：原文黑色大字 + 右上角极小等级标 + 备忘录引用角标、想法灰色小字（正文与想法间无分割线、少线条）；原文就地编辑保存、想法列表（正序、空态「还没有想法，落笔为记。」，每条可就地编辑/删除）、底部「写想法」短小橘色半透明胶囊（点击按需展开 ≤200 字输入区）与「收起」胶囊、删除卡片入口、关闭按钮；背景重虚化 + 玻璃质感圆角卡片居中升起并带轻微翻面动画；today/warehouse 复用；
- `components/repo-card-item`：仓库网格卡片（摘录 + **按 `cardTier` 显示的分类色/形** + 回收站态操作按钮）；
- `components/idea-item`：新想法条目（时间 + 内容 + **原位编辑/删除态**）；
- 「再来一组」按钮：today 页内的明确按钮组件（复用全局按钮样式），点击有按压/高亮反馈，触发飞出飞入换组。
- `components/warehouse-tabs`：**四栏导航组件改为纯图形 + 数量**（细线三角/四角/雪花片/垃圾桶，无文字，四栏连成一体 segmented），切换筛选态；数量由后端 `/warehouse/stats` 聚合；
- `components/settings-panel`：**设置页内的配置面板组件**，承载 R11 三项配置与占位项。

### 2.2 tabBar 形态（自定义 tabBar）

原型底部 tabBar 为「今日卡片 ——（+ 悬浮）—— 卡片仓库」两项 + 中央凸起「+」。原生 tabBar 不支持中央凸起按钮，因此采用**自定义 tabBar**：

- `app.json`（小程序编译配置）中 `tabBar.custom = true`，`list` 仅配 2 项；
- `custom-tab-bar/index` 组件渲染左右两个 tab + 中央悬浮 `+` 按钮（CSS 圆形光晕，无图片资源）；
- 进入 tab 页时同步选中态；
- 中央 `+` 进入写卡片页（editor 不在 tabBar list 中）。

### 2.3 页面跳转与参数

| 起点                               | 终点                          | 方式             | 参数                                     | 说明                                                       |
| -------------------------------- | --------------------------- | -------------- | -------------------------------------- | -------------------------------------------------------- |
| login                            | today                       | 登录成功后跳转        | 无                                      | `platform/auth` 登录 → 后端换 JWT → 存本地 → 跳 today             |
| today / editor / warehouse（中央 +） | editor                      | navigateTo     | 无                                      | **仅新建**空白写卡片页                                            |
| editor（保存成功）                     | today                       | 返回 / switchTab | 无                                      | 保存后回今日卡片页并刷新                                             |
| today（点**翻开的**卡）                 | today 内 `card-modal` 弹层     | 页内状态           | `modalCardId=<cardId>`（页内 data，非 URL）  | **不跳页**：背景重虚化 + 备忘录式玻璃卡居中升起；「写想法」胶囊点开后按需展开输入区并自动聚焦、提交后收起 |
| warehouse（点网格卡）                  | warehouse 内 `card-modal` 弹层 | 页内状态           | `modalCardId=<cardId>`                 | **不跳页**：源页保留当前栏筛选态与滚动位置                                  |
| `card-modal`（编辑卡片/想法）            | `card-modal` 内原位编辑态         | 页内状态           | 无                                      | **不跳页**；保存走 `PATCH` 契约，保存后仍停留弹层                          |
| `card-modal`（关闭 / 提交后）           | 来源页原地                       | 页内状态           | 无                                      | 关闭回到原页原筛选态，**无页面回退、无 onLoad 解析**                         |
| warehouse（点四栏导航）                 | warehouse（同页筛选态）            | 页内状态           | `view=all\|tier0\|tier1\|tier2\|trash` | 四栏切换：前三栏按 `cardTier` 过滤，第四栏回收站；数量由 `/warehouse/stats` 返回 |
| 顶栏齿轮（4 页）                        | settings                    | navigateTo     | `from=<来源页标识>`                         | 进入独立设置页；来源存全局状态                                          |
| settings（返回 / 保存后返回）             | 来源页                         | navigateBack   | 无                                      | 配置保存后下次每日生成生效                                            |

> 约定：tabBar 页面间不通过 URL 传参，跨页状态走全局 store / 本地缓存；卡片详情改为页内弹层状态；翻面状态（`flippedSet`）与弹层状态均为页内 UI 状态，不落库、不写持久化缓存。

---

## 3. 数据模型（PostgreSQL）

> **术语映射**：面向用户为「卡片 / 种子想法 / 新想法」；内部表为 `users` / `user_identities` / `cards` / `ideas` / `daily_groups` / `user_configs`。本期不再使用「日记 / 续写 / 评论」等旧概念。
>
> **V4 关键变化**：`_openid` → `user_id`（UUID）；云数据库集合 → PostgreSQL 表；客户端直连 DB → 全部走 REST API；`cardTier` 仍不入库，按 idea 条数在后端派生后随 API 下发。


### 3.1 ER 图（表与字段）

```mermaid
erDiagram
    USERS ||--o{ USER_IDENTITIES : "登录方式"
    USERS ||--o{ CARDS : "user_id"
    USERS ||--o{ USER_CONFIGS : "user_id"
    USERS ||--o{ DAILY_GROUPS : "user_id"
    CARDS ||--o{ IDEAS : "card_id (原文不可变)"
    USERS {
        uuid id PK
        string nickname
        string avatar_url
        datetime created_at
    }
    USER_IDENTITIES {
        uuid user_id FK
        string provider "wechat/apple/phone"
        string provider_uid "openid/sub/phone"
    }
    CARDS {
        uuid id PK
        uuid user_id FK
        string content
        date card_date
        string card_style
        date last_review_date
        datetime deleted_at
        datetime created_at
        datetime updated_at
    }
    IDEAS {
        uuid id PK
        uuid card_id FK
        uuid user_id FK
        string content
        datetime created_at
    }
    DAILY_GROUPS {
        uuid id PK
        uuid user_id FK
        date group_date
        jsonb card_ids "固定 5 条"
        datetime created_at
    }
    USER_CONFIGS {
        uuid user_id PK
        int range_days
        boolean include_today
        int dedupe_days
        datetime updated_at
    }
    note for CARDS "card_tier / 色 / 形 不入库，由 idea 条数派生"
```

### 3.2 表设计明细

所有表由后端 service 统一写入，鉴权 guard 从 JWT 解析 `user_id`，所有查询强制带 `WHERE user_id = $1`（`ideas` 另带 `card_id` 校验归属）。

**① `users`（统一用户）**

| 字段                        | 类型          | 说明                       |
| ------------------------- | ----------- | ------------------------ |
| `id`                      | uuid PK     | 统一用户主键，JWT 里放它，不放 openid |
| `nickname` / `avatar_url` | string/null | 微信头像/昵称，**按需授权、非必需**     |
| `created_at`              | timestamptz | 创建时间                     |

**② `user_identities`（登录方式映射）**

| 字段             | 类型      | 说明                                                        |
| -------------- | ------- | --------------------------------------------------------- |
| `user_id`      | uuid FK | 关联 `users.id`                                             |
| `provider`     | enum    | `wechat` / `apple` / `phone`                              |
| `provider_uid` | string  | 微信 openid / Apple sub / 手机号；`(provider, provider_uid)` 唯一 |

> 一个用户可有多种登录方式。小程序 `wx.login` 拿到的 code 在 `/auth/wechat` 用 `code2session` 换 openid，再查/建 `user_identities` 得到 `user_id`，最后签发 JWT。**跨端时只需新增 provider，业务表不动。**

**③ `cards`（卡片 / 种子想法，主表）**

| 字段                          | 类型               | 说明                                                          |
| --------------------------- | ---------------- | ----------------------------------------------------------- |
| `id`                        | uuid PK          | 卡片 ID                                                       |
| `user_id`                   | uuid FK          | 归属用户，隔离字段                                                   |
| `content`                   | string           | 种子想法正文（纯文本，无标题字段，建议 ≤2000 字）                                |
| `card_date`                 | date             | 卡片日期 `YYYY-MM-DD`（默认当天，用于仓库分组）                              |
| `card_style`                | enum             | `cream` / `brown` / `apricot`；新建默认 `cream`。**保留字段但不决定分类视觉** |
| `last_review_date`          | date/null        | 上次被随机选中的日期，用于去重；默认 `null`                                   |
| `deleted_at`                | timestamptz/null | **软删除标记**：`null`=正常；时间戳=已删除并进入回收站                           |
| `created_at` / `updated_at` | timestamptz      | 创建/更新时间                                                     |

> **分类不入库**：`cardTier` / 分类色 / 分类形状是按该卡 `ideas` 条数**派生**的运行时属性，不写入 `cards` 表；后端在 API 返回 `idea_count` 与派生 `card_tier`，前端 `utils/tier.ts` 只做视觉映射。

**④ `ideas`（新想法，独立关联记录）**

| 字段           | 类型          | 说明                              |
| ------------ | ----------- | ------------------------------- |
| `id`         | uuid PK     | 新想法 ID                          |
| `card_id`    | uuid FK     | 关联 `cards.id`（外键，非嵌入，独立于卡片原文存储） |
| `user_id`    | uuid FK     | 归属用户（冗余便于权限校验）                  |
| `content`    | string      | 新想法正文，**≤ 200 字**；可在弹层内原位编辑     |
| `created_at` | timestamptz | 按时间正序展示（编辑内容不改变原时间戳与排序）         |

**⑤ `daily_groups`（今日卡片组）**

| 字段           | 类型          | 说明                                    |
| ------------ | ----------- | ------------------------------------- |
| `id`         | uuid PK     | 组 ID                                  |
| `user_id`    | uuid FK     | 归属用户                                  |
| `group_date` | date        | 组内日期 `YYYY-MM-DD`                     |
| `card_ids`   | jsonb       | 当日随机选中的卡片 ID，**固定 5 条；候选 <5 时不生成该记录** |
| `created_at` | timestamptz | 生成时间                                  |

> 幂等：`(user_id, group_date)` 唯一约束，后端生成时"先查后写"，同一天重复触发不产生重复组。"再来一组"**不修改**本记录。

**⑥ `user_configs`（随机推送配置）**

| 字段              | 类型          | 默认值     | 说明                 |
| --------------- | ----------- | ------- | ------------------ |
| `user_id`       | uuid PK     | —       | 关联用户               |
| `range_days`    | int         | `90`    | 30/90/365/`-1`(全部) |
| `include_today` | boolean     | `false` | 是否含当天卡片            |
| `dedupe_days`   | int         | `7`     | 去重周期 3/7/30 天      |
| `updated_at`    | timestamptz | —       | 更新时间               |

> 卡片条数**固定 5 张**（常量 `DAILY_COUNT=5`），不作为配置项；**本期无推送开关与推送时间配置**。首次登录时由 auth 模块写入 `CONFIG_DEFAULTS`。

### 3.3 索引设计

| 表              | 索引                                      | 用途                                     |
| -------------- | --------------------------------------- | -------------------------------------- |
| `cards`        | `(user_id, deleted_at, card_date DESC)` | 正常列表/回收站查询口径（deleted_at 为首要过滤）、仓库按日期分组 |
| `cards`        | `(user_id, last_review_date)`           | 随机去重筛选                                 |
| `ideas`        | `(user_id, card_id, created_at)`        | 按卡片取新想法、正序展示、条数统计、级联处理                 |
| `daily_groups` | `(user_id, group_date)` UNIQUE          | 当日组查询 + 幂等校验                           |
| `user_configs` | `(user_id)` PK                          | 按用户取配置                                 |

> 分类统计走 `ideas` 的 `(user_id, card_id)` 索引做 `GROUP BY card_id` 聚合，一次查询得到所有卡片的 `idea_count`，避免逐卡查询（N+1）。

### 3.4 鉴权与用户隔离

- 所有业务接口（除 `/auth/*`）都经过 **JWT guard**：解析 `Authorization: Bearer <token>` → 得到 `user_id` → 注入 request。
- 后端 service 所有查询强制 `WHERE user_id = <JWT 中的 user_id>`，**禁止裸查全表**；`ideas` 的增改删额外校验 `card_id` 归属该 `user_id`。
- 前端不存 openid 作为身份依据，只存 JWT；小程序端 `wx.login` 仅出现在 `platform/auth/wechat`。
- 配置写入、软删除、恢复、永久删除均走后端校验；前端传入的 `user_id` / 条数一律忽略。
- 跨端：APP 用 Apple / 手机号端点换同一种 JWT，业务接口零改动。

### 3.5 软删除、回收站与级联策略

**选型**：采用 `cards.deleted_at` 软删除，**不物理删除**；`ideas` **随卡片隐藏**（idea 自身不加 deleted_at，可见性完全由所属 card 的 deleted_at 决定）。理由：删除后需进回收站并可恢复，idea 随卡片一起隐藏/恢复最可靠。

**三种操作**（全部通过后端 API）：

| 操作       | API                       | 行为                                                                                        |
| -------- | ------------------------- | ----------------------------------------------------------------------------------------- |
| 删除（进回收站） | `DELETE /cards/:id`       | 鉴权 → `cards.deleted_at = now()`；ideas **保留不动**；清理所有 `daily_groups.card_ids` 中该 ID 的引用     |
| 恢复       | `POST /cards/:id/restore` | 鉴权 → `cards.deleted_at = null`；ideas 自然恢复可见；**不回填** daily_groups（当日组是历史记录）                |
| 永久删除     | `DELETE /cards/:id/purge` | **二次确认后**物理删除 `cards` 行 + 其全部 `ideas`（`WHERE card_id`）+ 清理 `daily_groups.card_ids` 引用；不可逆 |

**查询口径（关键，三处必须严格一致）**：

- **正常列表**（仓库前三栏、卡片弹层读取）：`deleted_at IS NULL`；
- **每日候选**（定时生成、按需读取、客户端换组摘要）：`deleted_at IS NULL`，已删卡片绝不进入候选池；
- **回收站**（仓库第四栏）：`deleted_at IS NOT NULL`。

**一致性兜底**：今日卡片页渲染前再按 `deleted_at` 与卡片存在性过滤一次 `daily_groups.card_ids`，防止极端中断导致清理未完成的残留；后端所有删除操作强制 `WHERE user_id = ? AND id = ?` 双重条件。

> 本期无图片，故无对象存储文件清理步骤。PostgreSQL 支持事务，级联删除放在单个事务里执行，彻底消除旧方案"无强事务、可能残留孤儿数据"的风险。

### 3.6 设置页配置读写与校验规则

- **初始化**：auth 模块首次登录时，按 `user_id` 查 `user_configs`，不存在则写入 `CONFIG_DEFAULTS`（`range_days=90`、`include_today=false`、`dedupe_days=7`）。
- **读取**：设置页进入时调 `GET /config`，缺失则前端用 `CONFIG_DEFAULTS` 兜底渲染（不阻塞展示）；每日生成时后端 service 读取同一份配置。
- **写入**：设置页「保存」调 `PUT /config`，参数 `{ rangeDays, includeToday, dedupeDays }`；后端忽略任何 `user_id` 入参，从 JWT 取。
- **服务端校验规则**（不合法返回 4xx 并拒绝写入）：
  - `rangeDays` ∈ `{30, 90, 365, -1}`，非法值拒绝；
  - `includeToday` 必须为 boolean；
  - `dedupeDays` ∈ `{3, 7, 30}`，非法值拒绝；
  - 条数 `DAILY_COUNT=5` 为固定常量，不接受前端传入。
- **生效时机**：配置写入后立即持久化；**下次每日生成**读取新值生效；当日已生成的 `daily_groups` 不因改配置回改。
- **本地数据操作边界**：
  - 「清除本地缓存」仅清前端本地缓存，**不动后端任何表**；
  - 「退出登录」仅清本地 JWT，**后端数据保留**（下次同一账号登录仍可读取）。

### 3.7 卡片分类派生规则

**选型：派生计算，不存死字段。** 分类完全由"该卡片下方新想法条数"决定，是 ideas 的纯函数；若把 tier 冗余进 cards，则每次增删 idea 都要同步更新 card，极易漏改导致不一致。个人自用数据量小，派生计算成本可忽略。

**派生映射**（后端 service 与前端 `utils/tier.ts` 共用同一份规则定义）：

| idea 条数 | `cardTier` | 分类玻璃质感（视觉口径）      | 分类图形      |
| ------- | ---------- | ----------------- | --------- |
| `0`     | `0`        | 浅米白半透明玻璃（≈70% 深度） | 细线小三角（灰褐） |
| `1–4`   | `1`        | 淡橘半透明玻璃（≈70% 深度）  | 小四角形（深橘）  |
| `≥5`    | `2`        | 深棕黑渐变玻璃 + 暗金雪花纹理  | 暗金小雪花片（❄） |

- **阈值边界**：`0` → tier0；`1/2/3/4` → tier1；`≥5` → tier2（5 是 tier1→tier2 的跃迁点）。
- **自动变化**：追加第 1 条 idea 时卡片由浅米白三角变淡橘四角、追加第 5 条时变深棕黑雪花，**无需任何字段写回**。
- **与 `card_style` 的关系**：`card_style`（cream/brown/apricot）是"写卡片时的视觉样式字段"，与"按新想法条数派生的分类色/形"是**两个独立维度**，不可混用。
- **封面即分类态**：today 卡封面直接显示该卡派生分类玻璃质感/图形，取消"统一背面纹样"；中心图形缩小为低饱和小标识，卡面右上角以**极小等级图标**表示档位、翻面后以更小尺寸显示。
- **视觉风格总纲（定稿原型，覆盖旧口径）**：卡面为约 70% 深度半透明玻璃质感（CSS `backdrop-filter: blur` + 细白边 + 内高光，低饱和、简洁高级，非纯色填充、不用图片）；最高档以**暗金雪花片**替代原五角星，居中图形一律缩小不占卡面中心；弹层为**苹果备忘录式**——背景重虚化、仅卡片为清晰实体，主文黑色大字、想法灰色小字、正文与想法间无分割线、少线条、备忘录引用角标，「写想法」为短小橘色半透明胶囊（点击按需展开输入区）、「收起」胶囊不变。所有视觉均为前端表现层，**不改变派生规则、数据模型与 API 契约**。

### 3.8 四栏导航数量统计

- **数据来源**：`GET /warehouse/stats` 一次聚合——按 `user_id` + `deleted_at IS NULL` 取正常卡片，`ideas` 按 `card_id` 分组 `count`，后端用同一派生规则逐卡得到 `card_tier`，汇总 `tier0/tier1/tier2` 数量；另查 `deleted_at IS NOT NULL` 得到回收站数量。一次返回 `{ counts: {t0,t1,t2,trash}, groups: [...] }`。
- **选型：后端聚合**（而非客户端各自统计）。理由：数量口径与分类派生只需一处实现，避免仓库页、四栏角标、卡片角标三处分别计算造成数字漂移。
- **点击筛选**：`warehouse-tabs` 切栏时不重新请求，直接用已返回数据按 `cardTier` / `deleted_at` 在页内过滤；需要最新数据时下拉刷新或 `onShow` 重新请求统计。
- **实时性**：新增 idea 后回到仓库触发 `onShow` 重取，数量与分类即时更新（准实时）。

---

## 4. 关键流程时序图

> 所有时序图中的「DB」均为后端 service 通过 Prisma 访问 PostgreSQL；前端不直连数据库，全部走 HTTP + JWT。

### 4.1 写种子想法卡片

```mermaid
sequenceDiagram
    participant U as 用户
    participant E as 写卡片页 editor
    participant API as REST API
    participant DB as PostgreSQL

    U->>E: 点击中央 + 进入写卡片页
    U->>E: 输入种子想法(纯文本)
    alt 内容为空
        E->>U: toast「请先写下种子想法」
    else 内容有效
        E->>API: POST /cards {content, cardDate:今天, cardStyle:'cream'} + Bearer JWT
        API->>API: JWT guard → user_id
        API->>DB: INSERT cards (user_id, content, card_date, ...)
        DB-->>API: 成功
        API-->>E: 201 {id, ideaCount:0, cardTier:0}
        E->>U: toast「种子想法已保存」+ 返回今日卡片页
        Note over E,DB: 新卡片出现在仓库「今天」分组; 当天不进入候选池
    end
```

### 4.2 每日随机 5 张 → 翻面 → 再来一组 → 弹层追加新想法

```mermaid
sequenceDiagram
    participant CR as node-cron 08:00
    participant DS as daily.service (NestJS)
    participant DB as PostgreSQL
    participant U as 用户
    participant TD as 今日卡片页 today
    participant FC as fan-card 组件(翻面)
    participant MD as card-modal 组件(弹层)

    Note over CR,DB: 服务端每日定时生成(仅站内, 不发任何消息)
    CR->>DS: 触发 generateDaily()
    DS->>DB: 读取所有 user_configs
    loop 每个用户
        DS->>DB: 查候选 cards(user_id/时间范围/不含当天/去重/deleted_at IS NULL)
        alt 候选数 ≥ 5
            DS->>DS: 分层随机(近7/30/90段)抽 5 张
            DS->>DB: UPSERT daily_groups(user_id, date, card_ids 5 条)
            DS->>DB: 批量更新入选 cards.last_review_date = 今日
        else 候选数 < 5
            DS->>DS: 不生成 daily_groups(次日再试)
        end
    end

    Note over U,DB: 用户侧: 翻面 / 换组 / 弹层追加
    U->>TD: 进入今日卡片页
    TD->>API: GET /today + Bearer JWT
    API->>DB: 读当日组 + 卡片(带 idea_count/card_tier) + 候选池摘要
    alt 当日组不存在
        API->>DS: 按同规则即时兜底生成
    end
    alt 候选数 ≥ 5 且卡片可用
        API-->>TD: 5 张卡片 + 候选池摘要
        TD->>FC: 渲染 5 张圆角扇形卡, 封面直接显示分类色+形
        U->>FC: 点卡片(第一次)
        FC->>FC: 本地翻面 封面→正文摘录; 记入页内 flippedSet, 不落库
        U->>FC: 点已翻开的卡片(第二次)
        FC-->>TD: 抛 cardTap 事件(带 cardId)
        TD->>MD: 页内 setData({modalVisible:true, modalCardId})
        MD->>API: GET /cards/:id + GET /cards/:id/ideas
        API-->>MD: 原文 + 新想法(正序)
        Note over MD: 背景重虚化 + 备忘录式玻璃卡居中升起(轻微翻面,禁尖角)
        U->>MD: 输入新想法(≤200字)并点提交
        MD->>API: POST /cards/:id/ideas {content}
        API->>DB: INSERT ideas
        API-->>MD: 新想法(带派生变化后的 cardTier)
        opt 弹层内原位编辑(不跳页)
            U->>MD: 编辑卡片原文 / 编辑或删除某条新想法
            MD->>API: PATCH /cards/:id 或 PATCH /ideas/:id
            API-->>MD: 成功 → 仍停留弹层
        end
        U->>MD: 点关闭
        MD->>TD: close 事件 → 原地消隐, 回今日卡片页原状态
        U->>TD: 点「再来一组」按钮(按压反馈)
        TD->>TD: 表现层: 旧 5 卡缓慢左飞出, 本地重抽 5 张从右缓慢飞入, 飞入后直接固定
        Note over TD: 数据用候选池摘要本地换组, 不回写 daily_groups; 动画仅为表现层
    else 候选数 < 5
        API-->>TD: insufficient
        TD->>U: 不展示任何卡片, 提示「需要 5 条卡片才能开始随机推送」
    end
```


### 4.3 设置页修改配置 → 保存 → 下次生成生效

```mermaid
sequenceDiagram
    participant U as 用户
    participant SP as 设置页 settings
    participant API as REST API
    participant DB as PostgreSQL

    U->>SP: 顶栏齿轮进入 settings
    SP->>API: GET /config + Bearer JWT
    API-->>SP: 当前配置回填三项(缺失用 CONFIG_DEFAULTS)
    U->>SP: 修改时间范围/是否含当天/去重周期
    U->>SP: 点击保存
    SP->>SP: 前端校验(枚举值/布尔)
    SP->>API: PUT /config {rangeDays, includeToday, dedupeDays}
    API->>API: JWT guard → user_id + 服务端二次校验 + 忽略条数入参
    alt 校验通过
        API->>DB: UPSERT user_configs + updated_at
        API-->>SP: 200 成功
        SP->>U: toast「已保存」+ 返回来源页
    else 校验失败
        API-->>SP: 4xx {message}
        SP->>U: toast 错误提示, 不写入
    end
    Note over DB: 下次每日生成读取新配置生效; 当日已生成组不回改

    opt 本地数据操作(二次确认)
        U->>SP: 清除本地缓存 / 退出登录
        SP->>U: 弹窗二次确认
        U->>SP: 确认
        SP->>SP: 仅清本地缓存 / 仅清本地 JWT(不动后端)
    end
```

### 4.4 删除卡片 → 回收站 → 恢复/永久删除 + 四栏统计

```mermaid
sequenceDiagram
    participant U as 用户
    participant WH as 仓库页 warehouse
    participant API as REST API
    participant DB as PostgreSQL

    Note over WH,API: 进入仓库: 一次聚合四栏数量 + 卡片(带 ideaCount 与派生 cardTier)
    U->>WH: 进入卡片仓库
    WH->>API: GET /warehouse/stats + GET /cards?group=all
    API->>DB: 正常卡 + idea count + 回收站 count
    API->>API: 派生 cardTier, 汇总 t0/t1/t2/trash
    API-->>WH: {counts:{t0,t1,t2,trash}, groups:[卡+ideaCount+tier]}
    WH->>U: 渲染四栏导航(带数量) + 当前栏网格

    Note over U,DB: 删除 → 进回收站(软删除)
    U->>WH: 在正常栏点删除卡片
    WH->>U: 二次确认弹窗
    U->>WH: 确认删除
    WH->>API: DELETE /cards/:id
    API->>DB: WHERE user_id+id → deleted_at=now()
    Note over API,DB: ideas 保留不动(随卡片隐藏); 清理 daily_groups.card_ids 中该ID
    API-->>WH: 成功
    WH->>API: 重新 GET /warehouse/stats
    API-->>WH: 更新后的四栏数量(正常-1, 回收站+1)

    Note over U,DB: 回收站栏: 恢复 或 永久删除
    U->>WH: 切到回收站第四栏(view=trash)
    alt 恢复
        U->>WH: 点「恢复」
        WH->>API: POST /cards/:id/restore
        API->>DB: deleted_at=null (ideas 自然恢复可见)
    else 永久删除
        U->>WH: 点「永久删除」
        WH->>U: 二次确认(不可逆提示)
        U->>WH: 确认
        WH->>API: DELETE /cards/:id/purge
        API->>DB: 事务内删 card + ideas + 清理 daily_groups 引用
    end
    WH->>API: 重新 GET /warehouse/stats + /cards
    API-->>WH: 四栏数量与分组刷新
```

### 4.5 仓库点卡 → 弹层查看/追加 → 关闭回原筛选态

```mermaid
sequenceDiagram
    participant U as 用户
    participant WH as 仓库页 warehouse
    participant MD as card-modal 组件(弹层)

    Note over U,WH: 四栏为纯图形+数量(细线三角/四角/雪花片/垃圾桶), 点击切栏不跳页
    U->>WH: 点四栏图形导航(view=tier0/tier1/tier2/trash)
    WH->>WH: 页内切换, 保留滚动与分组位置
    U->>WH: 点某张网格卡(非回收站栏)
    WH->>MD: 页内 setData({modalVisible:true, modalCardId})
    MD->>MD: 读该卡原文 + idea 列表; 背景模糊+居中升起
    U->>MD: 追加新想法 / 删除卡片
    alt 追加新想法
        MD->>API: POST /cards/:id/ideas; 分类可能随之派生变化
    else 原位编辑卡片/新想法
        MD->>API: PATCH /cards/:id 或 PATCH /ideas/:id, 不跳页, 保存后仍停留弹层
    else 删除卡片
        MD->>WH: 二次确认后 DELETE /cards/:id (软删除进回收站)
    end
    U->>MD: 点关闭
    MD->>WH: close 事件 → 原地消隐
    WH->>WH: 回到原页原筛选态(view 不变); onShow 重取统计刷新数量/分类
```

---

## 5. 每日随机生成落地方案（仅站内，不推送）

### 5.1 触发方式

- **服务端定时（主）**：后端 `daily.module` 用 node-cron 注册定时任务：
  ```ts
  // src/daily/daily.service.ts（片段）
  @Cron('0 0 8 * * *', { name: 'generateDailyCards', timeZone: 'Asia/Shanghai' })
  async generateDaily() { /* 遍历所有 user_configs，按同规则生成当日组 */ }
  ```
  `0 0 8 * * *` 为 6 位 cron（秒 分 时 日 月 周），表示每天 08:00（北京时间）。**定时任务只生成并写入 PostgreSQL，不向任何端发送推送消息。**
- **客户端按需兜底（辅）**：用户进入今日卡片页时，若当日 `daily_groups` 不存在（首次安装、尚未到定时点），调 `GET /today` 让后端按同一规则即时判定并生成；候选 ≥5 则返回卡片 + 候选池摘要，候选 <5 则仅返回 `insufficient`、不写组。
- **诚实标注**：小程序无法在后台可靠定时，但服务端 cron 与用户是否打开小程序无关；兜底只解决"尚未到 08:00 就想看"的场景。

### 5.2 分层随机算法（后端 service 实现，客户端换组共用语义）

对应 PRD V3 的候选硬门槛规则：

1. 读取用户 `user_configs`：`range_days`、`include_today`、`dedupe_days`；条数取固定常量 `DAILY_COUNT=5`。
2. 查询候选：`user_id` 匹配、`deleted_at IS NULL`（**排除回收站卡片**）、`card_date >= 今天 - range_days`（`range_days=-1` 不限）、`include_today=false` 时排除当天、`last_review_date` 为空或与今天相距 ≥ `dedupe_days`。
3. **候选硬门槛**：先统计候选数。**候选 < 5 张时——不生成 `daily_groups`、不产出任何卡片、客户端展示固定提示「需要 5 条卡片才能开始随机推送」**；只有候选 ≥5 张才继续。不"按实展示"、不补足假数据。
4. **分层随机**（候选 ≥5 时）：把候选按日期分为近 7 天 / 近 30 天 / 近 90 天三段，按权重（如 2:2:1）从各段随机抽取，段内用 Fisher–Yates 打乱后取，兼顾近期与久远想法；不足 5 张时从剩余候选中补足到恰好 5 张。
5. 写入 `daily_groups`（唯一约束保证幂等，`card_ids` 固定 5 条），并在事务内批量更新入选 `cards.last_review_date`。

> 前端 `utils/random.ts` 提供同规则的本地实现，用于"再来一组"本地换组与前后端单测对齐，避免算法漂移。

### 5.3 去重与缓存策略

- **去重**：`cards.last_review_date` + `dedupe_days` 控制同一张卡片在 N 天内不重复入选；`daily_groups` 唯一约束 `(user_id, group_date)` 防止同日重复生成。
- **缓存**：当日组写入 PostgreSQL 供跨设备一致读取；`GET /today` 同时返回**候选池摘要**（仅 `cardId/date/excerpt/cardStyle/lastReviewDate/cardTier`，不含全文）供客户端换组；客户端把当日组与候选池摘要缓存到本地（按日期 key），离线时可展示上次结果并标注"离线数据"。
- **固定条数**：卡片固定 5 张；候选不足时不缓存任何卡片，仅缓存提示标记。

### 5.4 「再来一组」的实现选择（架构决策）

**选择：客户端本地换一组，且不回写 `daily_groups`。**

- **做法**：`GET /today` 在返回当日组时一并下发候选池摘要；用户点「再来一组」**按钮**时，`utils/random.ts` 在本地按同样规则从候选池摘要重抽 5 张，替换扇形展示，并给出「已换一组卡片」反馈。
- **按钮化**：「再来一组」为明确按钮组件（today 页内联），点击有按压/高亮反馈。
- **表现层动画**：换组时旧 5 张卡**向左飞出**、新抽的 5 张卡**从右侧飞入**；动画时长适当加长、缓动曲线更自然（如 ease-out），**飞入结束后卡片直接停留在最终固定位置，不做二次回弹/复位动画**；配合圆角卡片与翻面过渡营造"抽卡"手感。动画是纯前端表现，**不改变换组的数据逻辑**。
- **理由**：符合 PRD R04「客户端换一组卡片」与原型 `shuffleCards()` 的交互；离线/弱网可用、零网络延迟；**不回写后端**——`daily_groups` 是"当天首次生成的官方记录"，承担幂等与跨设备一致语义，换组只改本地临时视图。
- **代价（已接受）**：换组后重新进入会回到当日官方组；与"每天一组"心智一致。
- **候选池摘要的时效**：按日期缓存，当天有效；次日自动失效并重新拉取。

### 5.5 离线兜底

- 无网络时展示本地缓存的当日卡片/换组视图，标注"离线数据"；
- 候选不足提示按日期缓存，避免重复请求；
- 写卡片与追加新想法在离线时给出"网络异常，请稍后重试"提示，不做本地队列补传（个人自用、准实时即可）。

### 5.6 不做的部分（本期范围外）

- **不做任何推送**：不发订阅消息、不发 APNs/厂商推送；站内今日卡片是唯一入口；
- **不做旧版仓库统计胶囊**：已被四栏导航取代；按日期分组标题的张数仍保留；
- **不做跳页编辑**：编辑入口已改在 `card-modal` 弹层内原位完成；editor 仅服务新建；无富文本编辑；删除入口本期提供；
- **不做邮箱登录、隐私锁、统计热力图、图片/相册/对象存储、社交分享。**

---

## 6. API 契约（前后端唯一承诺）

> 完整契约见 `dev-roadmap.html` 第 03 节；所有业务接口统一带 `Authorization: Bearer <jwt>`，统一响应 `{ code, data, message }`。

### 6.1 认证端点

```http
POST /api/auth/wechat    → { code } → JWT          小程序（本期）
POST /api/auth/apple     → { identityToken } → JWT iOS（APP 阶段）
POST /api/auth/phone     → { phone, code } → JWT   Android（APP 阶段）
```

业务层不感知 provider；三端点都查/建 `user_identities` → 得到 `user_id` → 签发同一种 JWT。

### 6.2 业务端点

```http
GET    /api/today                    → 当日 5 张卡片（含 ideaCount、cardTier、候选池摘要）
POST   /api/today/refresh            → 按需兜底生成当日组
GET    /api/cards?tier=&group=       → 仓库按分类/日期分组的卡片
POST   /api/cards                    → 新建种子想法
PATCH  /api/cards/:id                → 编辑卡片原文
DELETE /api/cards/:id                → 软删除（进回收站）
POST   /api/cards/:id/restore        → 恢复（V4 新增，对应旧 restoreCard）
DELETE /api/cards/:id/purge          → 永久删除（V4 新增，对应旧 purgeCard）
GET    /api/cards/:id/ideas          → 新想法列表
POST   /api/cards/:id/ideas          → 追加新想法
PATCH  /api/ideas/:id                → 编辑新想法
DELETE /api/ideas/:id                → 删除新想法
GET    /api/warehouse/stats          → 四栏数量聚合（对应旧 getWarehouseData）
GET    /api/config                   → 读取配置
PUT    /api/config                   → 修改配置（下次生成生效）
GET    /health                       → 健康检查（返回 200）
```

### 6.3 统一约定

- **鉴权**：JWT 解析结果注入 request，`user_id` 由后端决定，前端传入的 `user_id` 一律忽略；
- **错误**：`code=0` 成功，非 0 由前端按 `message` 提示；401 表示未登录或过期；
- **不回写**：「再来一组」没有对应 API，纯本地换组；
- **跨端稳定**：以上端点对小程序和 APP 完全一致，跨端时零改动。

---

## 7. 目录结构（前后端两个仓库）

> 前端单仓库、后端独立仓库；前端共享层与平台层物理隔离，逼自己不把平台代码写进业务。

**前端仓库 `lingguangwu-app`**

```text
src/
  pages/          页面（共享）：login / today / editor / warehouse / settings
  components/     组件（共享）：fan-card / card-modal / repo-card-item / idea-item / warehouse-tabs / settings-panel
  stores/         Pinia（共享）：登录态、当日组、仓库筛选态
  api/            接口封装（共享）：统一注入 Bearer JWT
  types/          OpenAPI 生成类型（共享）
  utils/          date / random / tier / constants（共享）
  platform/       ★平台适配层
    auth/           wechat / apple / phone
    push/          预留（本期不启用）
    storage/        本地缓存适配
  main.ts
build/
  mp-weixin/      小程序编译配置（本期）
  app/             APP 编译配置（后期）
custom-tab-bar/    自定义 tabBar（随编译目标适配）
```

**后端仓库 `lingguangwu-server`**

```text
src/
  auth/           auth.controller/service；strategies: wechat/apple/phone
  cards/          card.controller/service（含软删除/恢复/ purge）
  ideas/          idea.controller/service
  daily/          daily.service + @Cron 定时任务 + random/tier 规则
  warehouse/      warehouse.controller/service（四栏聚合）
  config/         config.controller/service
  users/          user.service
  prisma/         schema.prisma + migrations
  common/         JWT guard / 拦截器 / 统一响应
  main.ts
Dockerfile
docker-compose.yml
```

---

## 8. 有序任务列表（V4 新栈）

> 任务编号沿用 `dev-task-list.md` 的 T01–T05，但阶段二改为新栈；依赖策略：后端一次成型先行，小程序前端随后，APP 编译最后。

| 任务      | 描述                                                                                                                                                                  | 涉及范围                                                   | 前置依赖           | 优先级                            |                  |     |       |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | -------------- | ------------------------------ | ---------------- | --- | ----- |
| **T01** | 项目基础设施：前端 uni-app 仓库骨架（编译配置、全局样式、动画基类、自定义 tabBar）+ 后端 NestJS 仓库骨架（模块划分、JWT guard、统一响应、Docker Compose）                                                               | 前端 `build/`、全局样式；后端 `src/common/`、`docker-compose.yml` | 无              | P0                             |                  |     |       |
| **T02** | **后端一次成型（V4 核心）**：Prisma schema 6 张表 + migrations；auth 三端点（本期通微信）；cards/ideas/daily/warehouse/config 全部 service；node-cron 定时；候选硬门槛与分层随机；分类派生；软删除/恢复/永久删除；OpenAPI 文档 | 后端 `src/**`、`prisma/**`                                | T01            | P0                             |                  |     |       |
| **T03** | 核心页面（一）：登录、今日卡片、写卡片（仅新建）+ 扇形卡片组件，接通 `POST /cards`、`GET /today`、候选不足提示、**封面即分类态 + 翻面到正文**、**「再来一组」按钮 + 本地换组 + 飞出飞入动画（放慢、飞入即固定）**、圆角叠放                                | 前端 \`pages/login                                       | today          | editor`、`components/fan-card\` | T02              | P0  |       |
| **T04** | 核心页面（二）：卡片仓库 + 网格卡片项/新想法条目/**纯图形四栏导航**，接通 `/warehouse/stats`、`/cards`、回收站筛选态；**`card-modal` 弹层承接原详情并支持原位编辑**（原文/想法就地编辑删除、不跳 editor、圆角升起），today/warehouse 复用         | 前端 `pages/warehouse`、\`components/card-modal           | repo-card-item | idea-item                      | warehouse-tabs\` | T02 | P0/P1 |
| **T05** | 设置页与集成联调：设置页（账号区/配置区/本地数据区）+ settings-panel、接通 `/config` 校验；删除/恢复/永久删除二次确认与软删除级联、四栏统计刷新、弹层内联编辑与关闭回原筛选态、离线兜底、硬门槛与换组走查、端到端闭环；上线前检查清单（域名/备案/HTTPS/合法域名）                | 前端 `pages/settings` 及各页微调；部署配置                         | T02、T03、T04    | P0/P1                          |                  |     |       |

### 任务依赖图

```mermaid
graph LR
    T01[T01 基础设施] --> T02[T02 后端一次成型]
    T02 --> T03[T03 登录/翻面今日卡片/写卡片]
    T02 --> T04[T04 仓库+card-modal弹层]
    T03 --> T05[T05 设置页+集成联调+上线检查]
    T04 --> T05
```

> 关键路径：`T01 → T02 → (T03 ∥ T04) → T05`。T03/T04 可并行；均只依赖 T02 的 API 契约。

---

## 9. 依赖包 / 部署 / 开通项清单

**后端（NestJS）**

- `node_modules`：`@nestjs/*`、`@prisma/client`、`prisma`、`class-validator`、`jsonwebtoken`、`node-cron`、`@nestjs/swagger`；
- 数据库：PostgreSQL（Docker Compose 起一个容器）；
- 部署：轻量云服务器 + Docker Compose + Caddy（自动 HTTPS 证书）；
- 环境变量：`DATABASE_URL`、`JWT_SECRET`、`CORS_ORIGIN`，放服务器环境变量，**不进 Git**。


**前端（uni-app）**

- Vue 3 + TypeScript + Pinia + `wot-design-uni`；
- 本期编译 `mp-weixin`；后期加 `app-ios` / `app-android` 编译配置；
- `platform/auth/wechat` 调 `wx.login` 拿 code；APP 阶段加 Apple / 手机号适配。

**开通与后台配置（本期小程序）**

- 微信小程序账号（个人主体即可）；
- 一个主域名（ICP 备案）+ `api.<主域名>` 解析到服务器；`www.<主域名>` 可选做隐私政策；
- 小程序后台配置 request 合法域名 `https://api.<主域名>`；
- 按微信要求配置用户隐私保护指引：本期仅涉及账号标识，无相册/位置敏感权限；
- **本期不申请订阅消息模板、不配置相册权限**。

**环境常量**（统一在前端 `utils/constants.ts` 与后端 config 维护）

- `DAILY_COUNT=5`（固定 5 张）、`CANDIDATE_THRESHOLD=5`（硬门槛）、`CARD_STYLES`（cream/brown/apricot）、`TIER_RULES`（0→tier0、1–4→tier1、≥5→tier2 及对应色/形）、`CONFIG_DEFAULTS`（`rangeDays/includeToday/dedupeDays`）、`CONFIG_RANGES`（30/90/365/-1）、`CONFIG_DEDUPE_OPTIONS`（3/7/30）、`INSUFFICIENT_TIP`（「需要 5 条卡片才能开始随机推送」）、`IDEA_MAX_LEN=200`。

---

## 10. 共享知识 / 跨文件约定

- **命名**：数据库表与字段用 `snake_case`（Prisma 映射）；API 请求/响应字段用 `camelCase`；前端页面/组件目录小写；后端模块目录用动宾小写；表名集中在 Prisma schema，禁止散落硬编码。
- **术语**：面向用户用「卡片 / 种子想法 / 新想法 / 分类 / 回收站」；内部用 `cards/ideas/daily_groups/user_configs`、`cardTier`、`deletedAt`；不出现"日记/续写/评论"。
- **分类口径**：分类只在后端 service 与前端 `utils/tier.ts` 各一处实现（同一份规则定义），禁止各处写阈值判断；`card_style` 与分类色/形是两个独立维度，不可混用。
- **软删除口径**：三处查询严格区分——正常列表与每日候选 `deleted_at IS NULL`、回收站 `deleted_at IS NOT NULL`；idea 不设 deleted_at，可见性随所属 card；每日候选与今日卡片渲染均须兜底过滤已删卡片；所有删除带 `WHERE user_id = ? AND id = ?` 双重条件。
- **错误处理**：所有 API 调用经统一请求封装处理 `try/catch`，UI 层给出反馈；后端统一返回 `{ code, data, message }`，401 触发重新登录。
- **时间格式**：日期字符串统一 `YYYY-MM-DD`，分组标签按「今天 / 昨天 / M月D日」；时间戳统一毫秒；展示按北京时间（`Asia/Shanghai`）；跨天比较以本地日期字符串为准。
- **用户隔离**：JWT → `user_id` → 所有查询强制带过滤条件；禁止裸查全表；前端传入的 `user_id` 一律忽略。
- **幂等**：当日组 `(user_id, group_date)` 唯一约束；"再来一组"不回写；重复触发不产生重复组。
- **候选硬门槛**：候选 <5 时后端不写 `daily_groups`、前端不展示卡片并提示固定文案；前后端判定与随机规则必须一致。
- **卡色与纹样**：`card_style` 枚举 `cream/brown/apricot`（保留字段，新建默认 `cream`，不决定分类视觉）；分类玻璃质感与图形由前端按 `cardTier` 映射，约 70% 深度 `backdrop-filter` + 内高光实现，图形缩小并带右上角极小等级标，均用内联 SVG/CSS。
- **文本长度**：`idea.content` ≤200 字（前端 maxlength + 后端二次校验）；种子想法正文建议 ≤2000 字。
- **状态约定**：JWT 存本地安全存储；设置页来源存全局 store；当日组/候选池摘要/换组视图按日期缓存到本地。
- **无详情页 / 弹层约定**：卡片内容查看统一走 `card-modal` 弹层（非页面、无 URL 参数），页内状态控制显隐；today/warehouse 复用；关闭即原地消隐，回原页原筛选态。
- **内联编辑约定**：编辑卡片原文、编辑/删除新想法均在弹层内原位完成，**不跳页**；editor 仅服务新建；保存走 `PATCH` 契约，保存后仍停留弹层；编辑不改变 `created_at`/排序，分类由条数派生故编辑文本不改变分类。
- **封面即分类态约定**：today 卡封面直接显示派生分类玻璃质感/形，取消统一背面纹样；中心图形缩小为低饱和小标识，右上角极小等级标、翻面后更小；翻开前可见分类，第一次点翻面、第二次点翻开的卡才弹层。
- **翻面约定**：today 页 5 卡封面朝上，翻面状态存页内 `flippedSet`，**不落库、不写缓存**；换组/重进页面重置为封面态。
- **动画约定**：翻面、弹层升起（背景重虚化 + 圆角 + 轻微翻面）、「再来一组」"旧卡左飞出 + 新卡右飞入"均为**纯前端表现层**，不改变数据逻辑；飞出飞入**时长加长、缓动自然**，**飞入后卡片直接固定在最终位置、无二次回弹/复位动画**；玻璃质感用 `backdrop-filter: blur` + 内高光实现并给低端机提供半透明纯色降级；尊重 `prefers-reduced-motion`。
- **弹层排版约定**：备忘录式——黑色大字主文、灰色小字想法、正文与想法间**无分割线**、少线条、备忘录引用角标；「写想法」为短小橘色半透明胶囊（点击按需展开、自动聚焦、提交后收起）、「收起」胶囊位置不变。
- **圆角约定**：`fan-card` 叠放与 `card-modal` 升起统一圆角矩形，**禁止尖角与 3D 透视尖角**。
- **按钮约定**：「再来一组」为明确按钮组件，带按压/高亮点击反馈；仅触发本地换组与飞出飞入动画。
- **四栏图形约定**：`warehouse-tabs` 仅显示图形 + 数量、无文字；顺序固定为细线三角(tier0)/四角(tier1)/雪花片(tier2)/垃圾桶(trash)，连成一体 segmented；数量口径由 `/warehouse/stats` 统一提供。
- **设置页约定**：配置修改必须持久化到后端 `user_configs`（经 `PUT /config` 校验写入），前端仅直读展示；生效时机为"下次每日生成"，当日组不回改；账号区头像/昵称按需授权、非必需；**危险操作二次确认**——本地缓存/JWT 清理不动后端数据。
- **跨端铁律**：后端业务代码零 `wx.*` 依赖；微信登录只在 `platform/auth/wechat`；平台能力（登录/推送/存储/打包）全部收进 `platform/`；API 契约先行，跨端只新增调用方。

---

## 11. 已确认结论与风险

### 11.1 已确认结论（本期直接采用）

| 决策项       | 结论                                                                                                 |
| --------- | -------------------------------------------------------------------------------------------------- |
| 产品形态      | **灵光晤卡片版**（种子想法卡片 / 每日随机 5 张 / 追加新想法），不再是「日记」                                                      |
| **后端方案**  | **平台无关 HTTP 服务**（NestJS + REST/OpenAPI + JWT + PostgreSQL/Prisma + node-cron + Docker），**不绑微信云开发** |
| **跨端策略**  | 后端一次成型、跨端零改动；前端 uni-app 单仓库，换编译目标 + `platform/` 适配                                                 |
| 推送形式      | **只做站内今日卡片**；不做订阅消息、不授权、不发提醒；每日卡片由后端定时生成                                                           |
| 登录方式      | 本期微信小程序一键登录换 JWT；后期 Apple / 手机号；openid 只是登录方式之一                                                    |
| 今日卡片      | 5 张圆角扇形层叠随机卡，**封面直接显示分类色/形**；点击翻面显示正文；「再来一组」按钮化 + 飞出飞入（放慢、飞入即固定）；本地换组不回写当日组                        |
| 无详情页      | 取消独立详情页（页面 6→5）；原详情功能由 `card-modal` 弹层承接，today/warehouse 复用                                        |
| 弹层内联编辑    | 编辑卡片原文、编辑/删除新想法均在弹层内原位完成，**不跳页**；editor 仅服务新建                                                      |
| 翻面/弹层为表现层 | 封面分类态、翻面、弹层显隐、动画、圆角均为页内 UI 状态/样式、不落库；数据模型与 API 契约不因交互精调改变                                          |
| 设置页       | 独立 `pages/settings`（非 tabBar），顶栏齿轮进入；配置经 `PUT /config` 校验持久化                                       |
| 卡片分类      | 按新想法条数派生三分类（0 浅米白玻璃细线三角 / 1–4 淡橘玻璃四角 / ≥5 深棕黑玻璃+暗金雪花片），随新想法增删自动变化，**不存死字段**                        |
| 仓库导航      | 四栏纯图形 + 数量（细线三角/四角/雪花片/垃圾桶，segmented），数量由 `/warehouse/stats` 统一聚合                                  |
| 回收站       | `deleted_at` 软删除；删除进回收站可恢复，永久删除二次确认后事务内物理删除；idea 随卡片隐藏/恢复                                          |
| 图片        | 首版纯文字，不做图片/相册/对象存储                                                                                 |
| 隐私锁 / 统计  | 本期不做（P2）；不做统计热力图                                                                                   |
| 卡片条数      | 固定 5 张，候选 <5 不生成不展示；条数不作为配置项                                                                       |
| 本期范围      | 先微信小程序，长期 iOS+Android APP；仅 P0+P1                                                                  |

### 11.2 仍需关注的风险与待明确

| 编号       | 事项           | 当前假设/建议                                                    | 备注                                 |
| -------- | ------------ | ---------------------------------------------------------- | ---------------------------------- |
| R-1      | 每日定时时间点      | node-cron `08:00 Asia/Shanghai`，架构侧设定                      | 可调整，不阻塞                            |
| R-2      | 软删除/永久删除一致性  | PostgreSQL 事务内协调，彻底消除旧方案孤儿数据风险                             | 已通过选型解决                            |
| R-3      | 跨设备同步实时性     | 准实时（写后即读 + 下拉刷新），服务端数据天然跨端共享                               | 是否需更强实时待定                          |
| R-4      | 候选门槛口径       | 固定 5 张，提示文案「需要 5 条卡片才能开始随机推送」                              | 已写入常量                              |
| R-5      | "再来一组"跨设备表现  | 仅改本地视图、不回写 daily_groups；重进回到当日官方组                          | 与"每天一组"心智一致                        |
| R-6      | 配置生效延迟       | 保存后立即持久化，下次每日生成才生效；当日组不回改                                  | 需在设置页给"下次生效"提示                     |
| R-7      | 危险操作边界       | 本地缓存/JWT 清理不动后端；均二次确认                                      | 需明确文案                              |
| R-8      | 分类阈值边界       | 严格 `0`→tier0、`1–4`→tier1、`≥5`→tier2；第 5 条 idea 为跃迁点        | 变更需同步前后端规则定义                       |
| R-9      | 软删除数据残留      | 回收站卡片与 idea 长期留存；永久删除需用户主动触发                               | 可加"超 N 天提示清理"（本期不做）                |
| R-10     | 统计口径一致性      | 四栏数量、卡片角标统一由 `/warehouse/stats` 单一口径产出                     | 禁用客户端各自统计                          |
| R-11     | 弹层状态与来源态恢复   | 关闭后原筛选态/滚动位置/翻面状态不丢失                                       | 页内状态管理，需走查                         |
| R-12     | 动画性能与降级      | 翻面/升起/飞入在低端机可能卡顿；提供直接替换降级                                  | 表现层风险，不影响数据                        |
| R-13     | 纯图形四栏可辨识性    | 仅图形+数量，需保证图标辨识度与选中态清晰                                      | 原型已定稿，走查即可                         |
| R-14     | 内联编辑与分类派生联动  | 删除想法会使分类降级（5→4 由雪花降橘四角）                                    | 依赖单一派生口径，关闭弹层后 onShow 刷新           |
| R-15     | 飞入即固定动画一致性   | 飞入结束须直接停在最终位置，避免二次回弹                                       | 表现层风险，低影响                          |
| **R-16** | **域名与备案周期**  | 至少 1 个主域名 + `api` 子域名；国内服务器需 ICP 备案；小程序需配置 request 合法域名    | 上线前检查清单见 `dev-roadmap.html` 第 10 节 |
| **R-17** | **跨端登录适配**   | APP 阶段补 Apple（iOS 必需）与手机号（Android）登录；后端端点已预留               | 不影响本期小程序；后端零改动                     |
| **R-18** | **Apple 审核** | iOS 上架需 Apple 账号、Privacy Manifest、测试账号；公开测试通道（Google Play） | APP 阶段处理，本期不阻塞                     |

---

*本文档为 V4 平台无关版：产品形态以定稿高保真原型 `diary-prototype.html` 及用户新规则为准；后端采用 NestJS + REST/OpenAPI + JWT + PostgreSQL/Prisma + node-cron + Docker Compose，一次成型、跨端零改动；前端采用 uni-app（Vue3 + TS）单仓库编译小程序与 APP。页面 5 个（无独立详情），原详情由 `card-modal` 弹层承接；今日卡片封面即分类态、翻面显示正文；「再来一组」按钮化 + 飞出飞入（放慢、飞入即固定）；弹层内原位编辑卡片/想法、不跳页；叠放与弹层统一圆角。卡面约 70% 深度半透明玻璃质感、图形缩小且最高档为暗金雪花片、右上角极小等级标、弹层苹果备忘录式。所有交互与视觉变更均为前端表现层，不改变数据模型与 API 契约。范围收敛为「纯文字卡片 + P0/P1 + 站内随机推送」。*
