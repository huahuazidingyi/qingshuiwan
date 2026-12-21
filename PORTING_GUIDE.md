# uni-app 移植约定（内部开发说明）

目标：把 `../qswpoints/client/src/pages/` 下的 React 页面一比一移植为本工程 uni-app Vue3 页面。
原则：**UI 文案、布局、交互、业务逻辑与原页面一致**；数据继续走本地存储（store 已实现）。

## 技术要点
- 用 `<script setup lang="ts">` + Vue3 模板。HTML 标签改成小程序组件：div/section/main→`view`，span/p/strong/h1~h3→`view` 或 `text`，img→`image`（加 `mode="aspectFill"`/`widthFix`），button→`view`，a/Link→`view`。
- 跳转：`uni.navigateTo({ url: '/pages/sub/xxx?id=xx' })`；tab 页用 `uni.switchTab`。返回用 `uni.navigateBack()`。
- 取参数：`onLoad((opt)=>{...})` 或 `const pages=getCurrentPages(); const cur=pages[pages.length-1]`。
- 输入：`<input v-model="x" />`、`<textarea v-model="x" />`。选择图片：`uni.chooseImage({count:1,success:res=>...})`。
- 弹窗用 `components/Modal.vue`（props: open,title；事件 close）。提示用 `uni.showToast` 或局部 flash view。
- 图标用 `components/Icon.vue`（name 见组件内 map，size 数字）——原 lucide 图标用近似 emoji 符号替代。
- 全局样式类在 `src/App.vue`（.card/.tag/.status-pill/.h1/.h2/.h3/.muted/.primary-button/.ghost-button/.field/.list-card/.tabs/.section-head 等），页面内 `<style scoped>` 补特有样式。尺寸用 rpx。

## store API：`import { useCommunity } from '../../store/community'`
```
state (reactive): balance,totalEarned,totalSpent,interactionRules,interactionProgress,
  serviceRecords,customServices,customTopics,customRewards,orders,votes,feedbacks,transactions,
  posts,needs,activitySignups,activitySignupNotes,activityArticles,cashRequests,customActivities,
  bannerArticles,programs
computed: services, rewards, topics, activities, bannerArticles
actions: enroll, completeService, addService, updateService, removeService, addTopic, updateTopic,
  removeTopic, submitFeedback, replyFeedback, removeFeedback, addReward, updateReward, removeReward,
  redeem(id)->{ok,message,orderId}, castVote, claimDailyCheckIn, hasCheckedInToday, reset,
  likePost, addComment, publishPost, saveInteractionRules, publishNeed, respondNeed, completeNeed,
  signupActivity(id,note), publishActivity, saveActivityArticle, submitProgram, requestCash, review,
  saveBannerArticle, removeBannerArticle, reorderBannerArticles
```
每个 action 返回 `{ ok:boolean, message:string }`。

## 路由映射（原 React 路由 → uni 页面路径）
- `/` → pages/home/home（tab）
- `/care` → pages/care/care（tab）
- `/neighborhood` → pages/neighborhood/neighborhood（tab）
- `/exchange` → pages/exchange/exchange（tab）
- `/profile` → pages/profile/profile（tab，overview）
- `/profile?view=xxx` → pages/sub/profile-view?view=xxx（services/orders/feedback/my-needs/my-posts/notifications）
- `/banner-detail?id=` → pages/sub/banner-detail
- `/volunteer` → pages/sub/volunteer ; `/volunteer/:id` → pages/sub/service-detail?id=
- `/care/publish` → pages/sub/care-publish
- `/neighborhood/publish` → pages/sub/neighborhood-publish
- `/activities` → pages/sub/activities ; `/activities/:id` → pages/sub/activity-detail?id=
- `/points` → pages/sub/points
- `/exchange/:id` → pages/sub/reward-detail?id= ; `/orders/:id` → pages/sub/order-detail?id=
- `/feedback` → pages/sub/feedback ; `/feedback/submit` → pages/sub/feedback-submit ; `/feedback/:id` → pages/sub/feedback-detail?id=

## 组件引用路径（sub 分包内页面）
`../../components/xxx.vue`、`../../store/community`、`../../data/assets`、`../../data/community-data`

## 注意
- 原页面里"取消，返回信息流""免审核提示"等此前已删除的文案不要再出现。
- 邻里动态不展示 flash 提示和互动积分进度条（此前需求已删展示，逻辑保留）。
- 只新增/修改你负责的页面文件，不要改 store、App.vue、其他页面、pages.json。
