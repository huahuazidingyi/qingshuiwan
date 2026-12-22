# 清水湾社区 · 管理后台（React 网页版）

清水湾社区乐龄共建服务平台的工作人员管理后台源码，与网页版居民端同属一套 React 工程（共享 `CommunityContext` 状态层与社区数据），管理后台作为独立入口 `/admin/` 编译输出。

## 技术栈

- React 18 + TypeScript + Vite
- 多页构建：`client/admin/index.html` 为后台入口（`client/index.html` 为居民端入口）
- 状态与数据：`client/src/contexts/CommunityContext.tsx` + 浏览器 `localStorage`
- 图标：lucide-react；富文本：自研 `RichTextEditor`

## 目录结构（仅列关键部分）

```
client/
├── admin/index.html             # 管理后台 HTML 入口
└── src/
    ├── admin/
    │   ├── main.tsx             # 后台挂载入口
    │   ├── AdminApp.tsx         # 登录态 + 模块切换（MODULE_META）
    │   ├── AdminLogin.tsx       # 后台登录页
    │   ├── AdminShell.tsx       # 侧边栏 / 顶栏壳
    │   ├── ui.tsx               # 后台通用 UI 组件
    │   ├── admin.css            # 后台样式
    │   └── modules/
    │       ├── Overview.tsx        # 工作台
    │       ├── Management.tsx      # 居民/服务项目/服务记录/乐龄需求/邻里动态/通知公告/社区活动/积分流水/兑换权益/兑换记录/意见反馈
    │       ├── SystemAdmin.tsx     # 管理员与角色/操作日志/首页配置/系统参数/使用帮助
    │       ├── BannerArticleAdmin.tsx  # 首页图文（富文本）
    │       ├── NeedsAdmin.tsx      # 乐龄服务需求
    │       ├── ContentReview.tsx   # 内容审核
    │       └── RichTextEditor.tsx  # 富文本编辑器
    ├── contexts/CommunityContext.tsx  # 全部业务状态与动作（与居民端共用）
    ├── lib/community-data.ts          # 类型定义与种子数据
    ├── pages/                         # 居民端页面（同工程另一入口）
    └── index.css                      # 全局样式
server/                 # Express + tRPC 服务端壳（模板脚手架）
shared/                 # 客户端/服务端共享类型
drizzle/                # 数据库 schema 与迁移（模板脚手架，演示数据不依赖）
client/public/          # 静态图片资源（logo、活动/服务配图等）
```

## 后台模块（18 项）

| 分组 | 模块 |
| --- | --- |
| 概览 | 工作台 |
| 社区运营 | 居民管理、服务项目管理、服务记录、乐龄服务需求、邻里动态管理、首页图文、意见反馈、通知公告、社区活动 |
| 积分与兑换 | 积分流水、兑换权益、兑换记录 |
| 系统 | 管理员与角色、操作日志、首页配置、系统参数、使用帮助 |

## 登录

- 演示账号：`admin` / `123456`
- 登录态存于 `localStorage` key：`qswpoints.admin.session.v1`

## 数据存储

管理后台与居民端共用同一份本地演示数据（浏览器 `localStorage`，无后端依赖）：

| key | 用途 |
| --- | --- |
| `qswpoints.community.demo.v2` | 社区业务数据（服务、活动、动态、积分流水、订单、意见反馈等） |
| `qswpoints.daily-checkin.v1` | 每日签到记录 |
| `qswpoints.text-mode.v1` | 大字版开关 |

管理后台的修改（服务/活动/权益/规则/通知等）即时写回同一份数据，居民端刷新即可看到。

## 本地运行与构建

```bash
npm install          # 或 pnpm install
npm run dev          # 开发服务（Node 服务 + Vite）
npm run dev:static   # 仅前端静态开发（vite，默认 3000 端口）
npm run build:static # 仅构建前端（产物在 dist/public，含 admin/ 与首页）
npm run build        # 前端 + 服务端完整构建
npm run check        # TypeScript 类型检查
npm run test         # 单元测试
```

构建后后台访问路径为 `/admin/`，例如本地 `http://localhost:3000/admin/`。

## 说明

- 本项目为演示原型：数据为本地种子数据 + `localStorage` 持久化，不接真实后端与支付。
- `server/`、`drizzle/` 为模板脚手架自带的 Express + tRPC + Drizzle 壳，当前演示版后台不依赖。
