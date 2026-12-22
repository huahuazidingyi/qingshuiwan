# 清水湾社区 · 乐龄共建服务平台（uni-app 小程序）

清水湾社区小程序的 uni-app（Vue 3 + Vite）实现，可直接编译为微信小程序，也可编译为 H5 用于本地调试。

## 仓库结构

```
.
├── src/ ...       # 小程序源码（uni-app，仓库根目录）
├── admin/         # 管理后台源码（React + Vite 网页版，入口 /admin/，见 admin/README.md）
└── ...
```

## 技术栈

- uni-app（Vue 3）`3.0.0-alpha-5040120261219001`（dist-tag `vue3`）
- Vue `^3.5.13`、Vite `5.2.8`
- 状态管理：Vue `reactive` 单例 Store + 本地存储（key 与网页原型保持一致）
- 样式：rpx + 全局 class 体系（集中在 `src/App.vue`）

## 目录结构

```
src/
├── App.vue                # 全局样式体系
├── main.ts                # 应用入口
├── pages.json             # 页面路由 / 分包 / tabBar
├── manifest.json          # 应用配置（mp-weixin appid 待填写）
├── components/            # Icon / PageHeader / Modal / ServiceCard / RewardCard
├── data/
│   ├── community-data.ts  # 类型定义与种子数据
│   └── assets.ts          # 本地静态图映射
├── store/community.ts     # 核心状态与全部业务动作（报名、兑换、积分、审核…）
├── static/img/            # 静态图片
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
| `qswpoints.community.demo.v2` | 社区业务数据（服务、活动、动态、积分流水、订单等） |
| `qswpoints.daily-checkin.v1` | 每日签到记录 |
| `qswpoints.text-mode.v1` | 大字版开关 |

## 运行与构建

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

- 数据层为本地演示数据（`src/data/community-data.ts` 种子 + 本地存储持久化），未接后端接口。
- `src/manifest.json` 中 `mp-weixin.appid` 默认为空，正式绑定/发布前需填写。
