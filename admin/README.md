# 清水湾社区 · 管理后台（React 网页版）

清水湾社区的工作人员管理后台。后台直接从 `/` 打开，与 `uniapp` 小程序共用仓库根目录 `server/` 提供的业务接口。

## 技术栈

- React 19 + TypeScript + Vite
- 构建入口：`client/index.html`
- 状态与数据：`client/src/contexts/CommunityContext.tsx` 请求 `/api/v1`，浏览器仅保存登录状态
- 图标：lucide-react；富文本：自研 `RichTextEditor`

## 目录结构（仅列关键部分）

```
client/
├── index.html             # 管理后台 HTML 入口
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
    └── index.css                      # 全局样式
client/public/          # 静态图片资源（logo、活动/服务配图等）
```

## 后台模块（18 项）

| 分组 | 模块 |
| --- | --- |
| 概览 | 工作台 |
| 社区运营 | 居民管理、服务项目管理、服务记录、乐龄服务需求、邻里动态管理、首页图文、意见反馈、通知公告、社区活动 |
| 积分与兑换 | 积分流水、兑换权益、兑换记录 |
| 系统 | 管理员与角色、操作日志、首页配置、系统参数、使用帮助 |

## 登录与数据

先启动根目录的 `server/`，按后端配置初始化管理员账号。后台提交的业务改动写入 PostgreSQL，小程序刷新后从同一个后端读取。

## 本地运行与构建

```bash
npm ci
npm run dev          # Vite 开发服务，打开 /
npm run build        # 静态后台产物在 dist/public/
npm start            # 本地预览已构建产物，打开 /
npm run check        # TypeScript 类型检查
npm run test         # 单元测试
```

构建后后台访问路径为 `/`，本地开发和预览使用 Vite 控制台显示的端口。

## 说明

- 此目录仅包含前端，不单独启动后台服务。业务 API 由仓库根目录的 `server/` 提供；本地开发和预览将 `/api/v1` 转发到 3000 端口，生产可配置同源反向代理。
