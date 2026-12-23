# 清水湾社区 · 乐龄共建服务平台（uni-app 小程序）

清水湾社区小程序的 uni-app（Vue 3 + Vite）实现，可直接编译为微信小程序，也可编译为 H5 用于本地调试。

## 仓库结构

```
qingshuiwan/
├── admin/   # 管理后台（React + Vite）
├── server/  # 唯一后端（NestJS + PostgreSQL）
└── uniapp/  # 微信小程序（当前目录）
```

## 技术栈

- uni-app（Vue 3）`3.0.0-alpha-5040120261219001`（dist-tag `vue3`）
- Vue `^3.5.13`、Vite `5.2.8`
- 状态管理：Vue `reactive` Store，业务数据由 `server` API 提供；本地仅保留会话和界面偏好
- 样式：rpx + 全局 class 体系（集中在 `src/App.vue`）

## 目录结构

```
src/
├── App.vue                # 全局样式体系
├── main.ts                # 应用入口
├── pages.json             # 页面路由 / 分包 / tabBar
├── manifest.json          # 应用配置（微信 AppID 位于 mp-weixin.appid）
├── components/            # PageHeader / Modal / ServiceCard / RewardCard
├── data/
│   ├── community-data.ts  # 类型定义与种子数据
│   └── assets.ts          # 本地静态图映射
├── store/community.ts     # 核心状态与全部业务动作（报名、兑换、积分、审核…）
├── static/img/            # 静态图片
├── static/tabbar/         # 原生底栏 PNG（uview-plus 字形，普通 / 选中）
└── pages/
    ├── home|care|neighborhood|exchange|profile   # 主包 5 个 tab 页
    └── sub/               # 分包 14 页（活动、详情、发布、凭证、反馈等）
```

## 页面一览（19 页）

- **主包 tab**：首页、乐龄服务、邻里、积分通兑、我的
- **分包**：社区活动、活动详情、志愿服务、服务详情、服务需求发布、邻里动态发布、积分明细、权益详情、兑换凭证、意见反馈（列表 / 提交 / 详情）、Banner 图文详情、我的视图（服务需求、我的动态、社区通知、兑换记录等）

## 本地存储 key

| key | 用途 |
| --- | --- |
| `qsw.resident.token.v1` | 居民登录会话 |
| `qswpoints.text-mode.v1` | 大字版开关 |

## 运行与构建

先启动同级 `server`。H5 开发时可省略 API 地址，由 Vite 转发 `/api/v1` 到本机 3000 端口。
微信小程序没有浏览器代理，编译前将 `.env.example` 复制为 `.env.local`，把 `VITE_API_BASE_URL` 改为设备可访问的完整 API 地址。真机不能用 `localhost` 访问电脑上的后端；正式环境应使用 HTTPS 并配置微信小程序的请求合法域名（包括图片上传所用的对象存储域名）。微信登录还需在后端配置与小程序 AppID 对应的 `WECHAT_APPID` 和 `WECHAT_SECRET`，不要将 Secret 写入前端文件。

如果默认图标字体 CDN 在部署环境不可用，可以将 `node_modules/uview-plus/components/u-icon/upicon.ttf` 部署到自己的 HTTPS 静态资源域名，配置 `VITE_UVIEW_ICON_FONT_URL` 后重新构建。请在微信开发者工具和真机上确认字体可加载。

```bash
npm install --legacy-peer-deps

# 微信小程序（产物：dist/build/mp-weixin）
npm run build:mp-weixin

# H5（产物：dist/build/h5，仅本地调试）
npm run build:h5

# 开发模式
npm run dev:mp-weixin
npm run dev:h5
```

微信小程序产物可用微信开发者工具打开 `dist/build/mp-weixin`，或在 `src/manifest.json` 的 `mp-weixin.appid` 填入 AppID 后按平台流程上传发布。

## 说明

- 社区数据由根目录 `server` 提供，小程序仅本地保存会话和界面偏好。
- 若切换小程序账号，请同步修改 `mp-weixin.appid` 和后端 `.env` 中对应的微信配置。
