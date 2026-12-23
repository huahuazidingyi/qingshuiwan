import { assets } from "./assets";

/**
 * All records in this module are fictional, local-only demonstration data.
 * Dates, capacities, point values, merchants, and participation counts are
 * illustrative rather than real-world offers or activities.
 */

export interface CommunityService {
  active?: boolean;
  id: string;
  title: string;
  category: string;
  description: string;
  time: string;
  location: string;
  points: number;
  capacity: number;
  enrolled: number;
  duration: string;
  requirements: string[];
  image?: string;
}

export type RewardCategory = "合作商家" | "公共活动" | "公共服务";

export interface CommunityReward {
  active?: boolean;
  id: string;
  title: string;
  category: RewardCategory;
  provider: string;
  points: number;
  stock: number;
  description: string;
  rules: string[];
  image?: string;
  icon?: string;
}

export interface TopicOption {
  id: string;
  label: string;
  votes: number;
}

export interface CommunityTopic {
  id: string;
  title: string;
  tag: string;
  description: string;
  deadline: string;
  participants: number;
  multiple: boolean;
  options: TopicOption[];
}

export interface ServiceRecord {
  serviceTitle?: string;
  serviceId: CommunityService["id"];
  status: "registered" | "completed" | "cancelled";
  date: string;
}

export interface RewardOrder {
  id: string;
  rewardId: CommunityReward["id"];
  date: string;
  code: string;
  status: "unused" | "used" | "cancelled";
  rewardTitle?: string;
  rewardProvider?: string;
  residentName?: string;
  pointsSpent?: number;
  orderNo?: string;
}

export interface CommunityVote {
  topicId: CommunityTopic["id"];
  optionIds: string[];
  date: string;
}

/** 意见反馈：居民投递到社区意见箱的意见，含分类、匿名与处理回复。 */
export type FeedbackCategory = "环境卫生" | "设施维护" | "社区服务" | "邻里互助" | "其他建议";
export type FeedbackStatus = "待处理" | "处理中" | "已回复" | "已归档";
export interface CommunityFeedback {
  id: string;
  category: FeedbackCategory;
  title: string;
  content: string;
  author: string;
  residentId?: string;
  contact?: string;
  anonymous: boolean;
  status: FeedbackStatus;
  reply?: string;
  date: string;
}

export interface CommunityTransaction {
  id: string;
  title: string;
  date: string;
  /** Earn records are positive; spend records are negative. */
  amount: number;
  type: "earn" | "spend";
}

/** 后台可配置的邻里互动积分规则：点赞/评论达到指定次数奖励积分。 */
export interface InteractionRules {
  /** 点赞累计达到该次数奖励一次积分，0 表示不启用。 */
  likeThreshold: number;
  /** 每次点赞达标奖励的积分。 */
  likePoints: number;
  /** 评论累计达到该次数奖励一次积分，0 表示不启用。 */
  commentThreshold: number;
  /** 每次评论达标奖励的积分。 */
  commentPoints: number;
}

/** 居民互动积分进度：累计次数与已发放积分的档位数。 */
export interface InteractionProgress {
  likes: number;
  comments: number;
  rewardedLikeTiers: number;
  rewardedCommentTiers: number;
}

export interface CommunityNotice {
  id: string;
  title: string;
  content: string;
  type: string;
  date: string;
}

export interface CommunityState {
  pointsEnabled?: boolean;
  resident?: { id: string; nickname: string; avatarUrl: string | null; phone?: string | null };
  notices?: CommunityNotice[];
  hiddenHomeEntries?: string[];
  residentId?: string;
  activitySignupRecords?: Array<{ id: string; activityId: string; residentId: string; residentName: string; residentPhone: string; note: string; date: string }>;
  balance: number;
  totalEarned: number;
  totalSpent: number;
  /** 后台配置的互动积分规则。 */
  interactionRules: InteractionRules;
  /** 居民互动积分进度。 */
  interactionProgress: InteractionProgress;
  serviceRecords: ServiceRecord[];
  /** 工作人员在后台新增的志愿服务（含图片与详情），同步到居民端。 */
  customServices: CommunityService[];
  /** 工作人员在后台新增的议事议题，同步到居民端。 */
  customTopics: CommunityTopic[];
  /** 工作人员在后台新增的兑换权益，同步到居民端。 */
  customRewards: CommunityReward[];
  orders: RewardOrder[];
  votes: CommunityVote[];
  /** 居民投递到社区意见箱的意见反馈。 */
  feedbacks: CommunityFeedback[];
  transactions: CommunityTransaction[];
  /** 邻里互动：居民动态（含点赞与评论）。 */
  posts: CommunityPost[];
  /** 乐龄服务：居民发布的服务需求单。 */
  needs: ServiceNeed[];
  /** 社区活动：已报名的活动 id。 */
  activitySignups: string[];
  /** 社区活动：报名时填写的报名内容（选填），按活动 id 记录。 */
  activitySignupNotes: Record<string, string>;
  /** 过往活动回顾正文（富文本 HTML），后台编辑后按活动 id 覆盖。 */
  activityArticles: Record<string, string>;
  /** 积分激励：现金兑换申请。 */
  cashRequests: CashRequest[];
  /** 工作人员发布的自定义活动。 */
  customActivities: CommunityActivity[];
  /** 文化活动节目征集报名。 */
  programs: ProgramSubmission[];
  /** 首页 banner 轮播文章列表（后台创建维护，公众号式富文本）。 */
  bannerArticles: BannerArticle[];
}

/** 首页 banner 对应的富文本文章，正文为后台编辑器输出的 HTML。 */
export interface BannerArticle {
  id: string;
  title: string;
  cover: string;
  source: string;
  publishDate: string;
  content: string;
  updatedAt: string;
}

export type ModerationStatus = "待审核" | "已发布" | "已驳回" | "已下架";

export interface PostComment {
  id: string;
  author: string;
  content: string;
  status: ModerationStatus;
}

export interface CommunityPost {
  id: string;
  author: string;
  authorId?: string;
  content: string;
  image?: string;
  likes: number;
  date: string;
  status: ModerationStatus;
  comments: PostComment[];
}

export type NeedCategory = "助餐" | "助医" | "家电维修" | "其他帮扶";
export type NeedStatus =
  | "待审核"
  | "待响应"
  | "处理中"
  | "已完成"
  | "已驳回"
  | "已下架";

export interface ServiceNeed {
  id: string;
  category: NeedCategory;
  title: string;
  description: string;
  expectTime: string;
  points: number;
  requester: string;
  requesterId?: string;
  responder?: string;
  responderId?: string;
  status: NeedStatus;
  date: string;
  /** 标记完成时上传的完成图片（可选）。 */
  completionImage?: string;
  /** 标记完成时填写的完成说明（可选）。 */
  completionNote?: string;
}

export type ActivityType = "志愿活动" | "文化活动";
export type ActivityStatus = "报名中" | "节目征集中" | "已结束";

export interface CommunityActivity {
  id: string;
  title: string;
  type: ActivityType;
  description: string;
  date: string;
  location: string;
  quota: number;
  enrolled: number;
  /** 参与活动可获得的积分（报名成功即发放）。 */
  points: number;
  /** 报名该活动需扣减的积分，如便民理发等服务型活动。默认 0。 */
  costPoints?: number;
  status: ActivityStatus;
  image?: string;
  album?: { image: string; caption: string }[];
  /** 过往活动回顾正文（富文本 HTML，类似公众号文章）。 */
  article?: string;
}

export type CashStatus = "待审核" | "已通过" | "已驳回";

export interface CashRequest {
  id: string;
  points: number;
  amount: number;
  date: string;
  status: CashStatus;
}

/** 文化活动节目征集报名。 */
export interface ProgramSubmission {
  id: string;
  activityId: string;
  applicant: string;
  programType: string;
  programName: string;
  note: string;
  date: string;
}

/** Raw catalog data. Availability is derived from these values and local state. */
export const services: CommunityService[] = [
  {
    id: "river",
    title: "河畔净滩志愿行动",
    category: "环境保护",
    description:
      "和邻里一起完成河岸清洁与分类记录，在自然水岸留下更整洁的公共空间。演示项目。",
    time: "2026-10-24 09:00–11:30",
    location: "滨河步道集合点",
    points: 80,
    capacity: 30,
    enrolled: 18,
    duration: "2.5小时",
    requirements: [
      "建议穿着便于活动的衣物",
      "现场领取示例工具",
      "未成年人需由监护人陪同",
    ],
    image: assets.volunteer,
  },
  {
    id: "elder",
    title: "长者智能助餐协助",
    category: "邻里关爱",
    description:
      "协助长者了解助餐取餐流程，在服务站完成温暖细致的邻里陪伴。演示项目。",
    time: "2026-10-18 10:00–12:00",
    location: "邻里服务站",
    points: 120,
    capacity: 16,
    enrolled: 10,
    duration: "2小时",
    requirements: ["完成示例服务说明阅读", "保持耐心并遵从现场安排"],
    image: assets.meal,
  },
  {
    id: "library",
    title: "共享书屋整理日",
    category: "文化服务",
    description:
      "整理图书、制作索引并维护借阅角，为共享阅读空间添一份秩序。演示项目。",
    time: "2026-10-28 14:00–16:00",
    location: "社区共享书屋",
    points: 60,
    capacity: 20,
    enrolled: 7,
    duration: "2小时",
    requirements: ["请提前10分钟签到", "可自带无痕便签"],
    image: assets.library,
  },
  {
    id: "garden",
    title: "屋顶花园共建",
    category: "环境保护",
    description:
      "完成季节植物养护和花园标识布置，一起照料社区屋顶的绿色角落。演示项目。",
    time: "2026-10-30 09:30–12:00",
    location: "社区屋顶花园",
    points: 100,
    capacity: 24,
    enrolled: 15,
    duration: "2.5小时",
    requirements: ["建议自备饮水", "根据天气做好防晒或防雨准备"],
    image: assets.garden,
  },
];

/** Raw reward inventory. Redeemed orders deduct from stock only in local state. */
export const rewards: CommunityReward[] = [
  {
    id: "coffee",
    title: "邻里咖啡体验券",
    category: "合作商家",
    provider: "邻里咖啡",
    points: 60,
    stock: 40,
    description: "兑换一杯手冲或美式咖啡，在社区转角享受轻松片刻。演示项目。",
    rules: [
      "每笔订单限兑换1张",
      "兑换码仅用于本演示",
      "使用规则以页面展示为准",
    ],
    image: assets.coffee,
  },
  {
    id: "craft",
    title: "周末手作体验名额",
    category: "公共活动",
    provider: "邻里手作工作坊",
    points: 90,
    stock: 18,
    description: "周末手作工作坊入场名额，与邻里一起完成一件小作品。演示项目。",
    rules: ["单次仅可兑换1个名额", "请按活动说明到场", "兑换后不支持退款"],
    image: assets.workshop,
  },
  {
    id: "haircut",
    title: "便民理发服务券",
    category: "合作商家",
    provider: "街角便民理发店",
    points: 80,
    stock: 12,
    description:
      "为日常修剪准备的一份便民服务券，适合在家门口轻松使用。演示项目。",
    rules: [
      "每位居民可多次兑换",
      "兑换码仅用于本演示",
      "服务内容以页面说明为准",
    ],
    image: assets.haircut,
  },
  {
    id: "vegetable",
    title: "新鲜蔬菜抵扣券",
    category: "合作商家",
    provider: "社区蔬菜市集",
    points: 80,
    stock: 20,
    description: "为一餐新鲜蔬菜准备的小小抵扣，让日常采购更有温度。演示项目。",
    rules: [
      "每次兑换生成一张兑换券",
      "不可与其他优惠叠加",
      "兑换码仅用于本演示",
    ],
    image: assets.vegetable,
  },
  {
    id: "reading",
    title: "阅读空间预约优先",
    category: "公共服务",
    provider: "共享书屋",
    points: 40,
    stock: 25,
    description: "为安静阅读和亲子共读保留更从容的预约时段。演示项目。",
    rules: ["每份对应一次预约", "请按预约时段到场", "兑换码仅用于本演示"],
    image: assets.reading,
  },
  {
    id: "health",
    title: "健康咨询时段",
    category: "公共服务",
    provider: "邻里健康站",
    points: 110,
    stock: 10,
    description: "预约邻里健康站的咨询时段，了解日常健康管理建议。演示项目。",
    rules: ["不替代专业医疗服务", "请按预约时段到场", "兑换码仅用于本演示"],
    image: assets.health,
  },
];

/** Raw discussion data. Vote totals should be calculated as option.votes plus local votes. */
export const topics: CommunityTopic[] = [
  {
    id: "park",
    title: "公共绿地改造",
    tag: "公共空间",
    description: "为社区公共绿地改造选择优先方向。每位居民限选一项。",
    deadline: "2026-10-31 18:00",
    participants: 128,
    multiple: false,
    options: [
      { id: "shade", label: "增加遮荫座椅与休憩区", votes: 52 },
      { id: "play", label: "更新儿童活动与无障碍设施", votes: 43 },
      { id: "rain", label: "建设雨水花园和科普标识", votes: 33 },
    ],
  },
  {
    id: "festival",
    title: "邻里秋日节共创内容",
    tag: "文化共建",
    description: "选择秋日节最希望出现的内容，可多选，最多选择两项。",
    deadline: "2026-11-02 18:00",
    participants: 96,
    multiple: true,
    options: [
      { id: "market", label: "邻里市集", votes: 39 },
      { id: "music", label: "露天音乐时段", votes: 35 },
      { id: "swap", label: "旧物交换角", votes: 31 },
      { id: "workshop", label: "亲子手作区", votes: 28 },
    ],
  },
];

/** 意见箱：居民意见反馈示例（含不同处理状态，便于演示回复流程）。 */
export const feedbacks: CommunityFeedback[] = [
  {
    id: "fb-garden-light",
    category: "设施维护",
    title: "建议增加花园夜间照明",
    content: "屋顶花园傍晚比较暗，希望能加装几盏太阳能小灯，方便饭后散步。",
    author: "王阿姨",
    anonymous: false,
    status: "已回复",
    reply: "感谢建议，物业已列入本月维修计划，预计月底前完成安装。",
    date: "2026-10-20",
  },
  {
    id: "fb-garbage-sort",
    category: "环境卫生",
    title: "垃圾分类点位会增加指引吗",
    content: "新设的分类投放点缺少图示，老年居民不太分得清，希望贴上大字标识。",
    author: "匿名居民",
    anonymous: true,
    status: "处理中",
    date: "2026-10-22",
  },
  {
    id: "fb-activity",
    category: "社区服务",
    title: "希望多办健康讲座",
    content: "想请社区多安排一些针对老年人的健康养生讲座，最好在上午。",
    author: "林晓",
    contact: "138****6621",
    anonymous: false,
    status: "待处理",
    date: "2026-10-23",
  },
];

/** 邻里互动：社区动态示例（无需审核，含已发布与已下架）。 */
export const posts: CommunityPost[] = [
  {
    id: "post-garden",
    author: "王阿姨",
    content:
      "屋顶花园的月季开得真好，感谢上周一起打理花园的邻居们，欢迎傍晚来坐坐。",
    image: assets.garden,
    likes: 26,
    date: "2026-10-21",
    status: "已发布",
    comments: [
      {
        id: "c-garden-1",
        author: "李叔",
        content: "太漂亮了，周末我也去帮忙浇水。",
        status: "已发布",
      },
      {
        id: "c-garden-2",
        author: "访客 138****6621",
        content: "高价回收旧家电，有意私聊，微信同手机号。",
        status: "待审核",
      },
    ],
  },
  {
    id: "post-meal",
    author: "陈奶奶",
    content:
      "今天社区的助餐志愿者把热饭送到家里，饭菜很合口味，谢谢孩子们。",
    image: assets.meal,
    likes: 41,
    date: "2026-10-20",
    status: "已发布",
    comments: [
      {
        id: "c-meal-1",
        author: "小林",
        content: "奶奶要按时吃饭呀，有需要随时叫我们。",
        status: "已发布",
      },
    ],
  },
  {
    id: "post-festival",
    author: "社区工作人员",
    content: "邻里秋日节正在筹备，期待大家一起把市集和音乐角办热闹。",
    image: assets.festival,
    likes: 18,
    date: "2026-10-19",
    status: "已发布",
    comments: [],
  },
  {
    id: "post-market",
    author: "周阿姨",
    content:
      "周末邻里市集拍的照片，自家腌的酱菜很受欢迎。下次想摆摊的邻居可以早点来占位置。",
    image: assets.vegetable,
    likes: 0,
    date: "2026-10-23",
    status: "已发布",
    comments: [],
  },
  {
    id: "post-cat",
    author: "小杨",
    content:
      "3 号楼楼下捡到一只橘猫，已带去宠物医院做过检查。有认识主人的邻居麻烦联系我。",
    likes: 0,
    date: "2026-10-23",
    status: "已下架",
    comments: [],
  },
];

/** 乐龄服务：居民发布的服务需求单示例。 */
export const needs: ServiceNeed[] = [
  {
    id: "need-meal",
    category: "助餐",
    title: "为独居母亲预约一周助餐",
    description:
      "母亲独居在 3 号楼，希望工作日中午能有人帮忙送餐上门，饭菜清淡即可。",
    expectTime: "2026-10-27 起 工作日午餐",
    points: 40,
    requester: "张先生",
    responder: "志愿者小林",
    status: "处理中",
    date: "2026-10-22",
  },
  {
    id: "need-repair",
    category: "家电维修",
    title: "厨房热水器不出热水",
    description:
      "家里的燃气热水器最近打不着火，老人不方便搬动，希望有维修经验的朋友上门看看。",
    expectTime: "2026-10-26 下午",
    points: 60,
    requester: "刘阿姨",
    status: "待响应",
    date: "2026-10-22",
  },
  {
    id: "need-medical",
    category: "助医",
    title: "陪老人去医院复查",
    description: "需要有人陪同到街道卫生服务中心做常规复查，来回约 2 小时。",
    expectTime: "2026-10-25 上午",
    points: 50,
    requester: "赵女士",
    responder: "志愿者阿明",
    status: "已完成",
    date: "2026-10-21",
  },
  {
    id: "need-grocery",
    category: "其他帮扶",
    title: "帮独居老人代买米面油",
    description:
      "母亲腿脚不便，希望有人帮忙到超市代买一袋米和一桶油送上楼，费用当面结清。",
    expectTime: "2026-10-25 前任意时段",
    points: 30,
    requester: "孙先生",
    status: "待审核",
    date: "2026-10-23",
  },
];

/** 社区活动：志愿活动与文化活动示例，含活动影集。 */
export const activities: CommunityActivity[] = [
  {
    id: "act-festival",
    title: "邻里秋日节",
    type: "文化活动",
    description:
      "社区年度邻里节，设市集、露天音乐与亲子手作，欢迎居民报名参与。",
    date: "2026-11-08 14:00",
    location: "社区中心广场",
    quota: 120,
    enrolled: 64,
    points: 30,
    status: "报名中",
    image: assets.festival,
  },
  {
    id: "act-river",
    title: "河畔净滩志愿行动",
    type: "志愿活动",
    description: "和邻里一起完成河岸清洁与分类记录，守护身边的自然水岸。",
    date: "2026-10-24 09:00",
    location: "滨河步道集合点",
    quota: 30,
    enrolled: 18,
    points: 80,
    status: "报名中",
    image: assets.neighbor,
  },
  {
    id: "act-garden",
    title: "屋顶花园共建日",
    type: "志愿活动",
    description: "一起完成季节植物养护和花园标识布置，照料社区的绿色角落。",
    date: "2026-10-30 09:30",
    location: "社区屋顶花园",
    quota: 24,
    enrolled: 15,
    points: 100,
    status: "报名中",
    image: assets.garden,
  },
  {
    id: "act-haircut",
    title: "邻里便民理发日",
    type: "志愿活动",
    description:
      "社区邀约理发师为邻里提供便民理发服务，需使用积分抵扣服务成本，先到先得。",
    date: "2026-12-28 09:00",
    location: "社区服务中心一楼",
    quota: 20,
    enrolled: 6,
    points: 0,
    costPoints: 30,
    status: "报名中",
    image: assets.volunteer,
  },
  {
    id: "act-river-past",
    title: "上期河畔净滩志愿行动",
    type: "志愿活动",
    description:
      "上期河畔净滩行动中，28 位邻里一起清理河岸垃圾、完成分类记录，让水岸重新清爽起来。",
    date: "2026-09-26 09:00",
    location: "滨河步道集合点",
    quota: 30,
    enrolled: 28,
    points: 80,
    status: "已结束",
    image: assets.neighbor,
    album: [
      { image: assets.neighbor, caption: "净滩志愿者合影" },
      { image: assets.garden, caption: "分类记录现场" },
      { image: assets.festival, caption: "邻里协作瞬间" },
    ],
    article: `<p class="article-lead">九月的清晨，28 位邻居在滨河步道集合，用一上午的时间把河岸收拾得干干净净。这是清水湾社区今年第三场河畔净滩志愿行动。</p>
<h2>一场从「搭把手」开始的清晨</h2>
<p>早上九点，志愿者们领取工具后分成三组，沿着步道分段清理塑料瓶、纸屑和枯枝，并把可回收物与其他垃圾分类装袋。</p>
<figure><img src="${assets.neighbor}" alt="净滩志愿者集合现场" /><figcaption>清晨集合，邻里们领取工具准备出发</figcaption></figure>
<h2>两小时，清理岸线 1.2 公里</h2>
<p>两小时里，大家共清理岸线约 1.2 公里，分类回收 26 袋杂物。孩子们在家长带领下也参与其中，认真记录每一类垃圾的数量。</p>
<figure><img src="${assets.garden}" alt="分类记录现场" /><figcaption>认真分类、逐项记录，让每一份努力都有据可查</figcaption></figure>
<h3>参与者说</h3>
<blockquote>「住在这里五年，第一次知道河岸有这么多被忽略的角落。和邻居一起动手，感觉社区更像一个大家庭。」——志愿者 李阿姨</blockquote>
<h2>成果与后续</h2>
<ul>
<li>清理岸线约 1.2 公里，分类回收 26 袋。</li>
<li>设置 3 处文明提示牌，提醒居民爱护水岸。</li>
<li>下一期净滩行动将接入社区活动报名，欢迎更多邻里加入。</li>
</ul>
<figure><img src="${assets.festival}" alt="邻里协作瞬间" /><figcaption>邻里协作，让水岸更清爽</figcaption></figure>
<p>感谢每一位参与的志愿者。下一场净滩行动，我们在滨河步道等你。</p>`,
  },
  {
    id: "act-festival-past",
    title: "金秋邻里文化节回顾",
    type: "文化活动",
    description:
      "金秋邻里文化节圆满落幕，市集、露天音乐与亲子手作吸引 118 位居民参与，留下满场欢笑。",
    date: "2026-10-05 14:00",
    location: "社区中心广场",
    quota: 120,
    enrolled: 118,
    points: 30,
    status: "已结束",
    image: assets.festival,
    album: [
      { image: assets.festival, caption: "文化节主舞台" },
      { image: assets.workshop, caption: "亲子手作摊位" },
      { image: assets.coffee, caption: "邻里市集一角" },
      { image: assets.volunteer, caption: "志愿者服务岗" },
    ],
    article: `<p class="article-lead">金秋十月，邻里文化节在社区中心广场举办。市集、露天音乐、亲子手作与邻里合影，118 位居民一起度过了热闹的一天。</p>
<h2>把广场变成邻里的客厅</h2>
<p>下午两点，广场上支起了二十多个市集摊位，居民们带来手作点心、旧书与绿植，孩子们在亲子手作区画下自己心中的社区。</p>
<figure><img src="${assets.festival}" alt="文化节主舞台" /><figcaption>主舞台上，邻里们带来了自编自演的节目</figcaption></figure>
<h2>舞台上的邻里风采</h2>
<p>扇子舞、合唱、朗诵与器乐轮番登场，节目全部由居民自发报名、自发排练。台下的掌声和欢呼，是给邻里最好的鼓励。</p>
<figure><img src="${assets.workshop}" alt="亲子手作摊位" /><figcaption>亲子手作区，孩子们的作品摆满了长桌</figcaption></figure>
<h3>市集里的烟火气</h3>
<p>邻里市集上，手冲咖啡、便民理发与新鲜蔬菜摊位前人头攒动，大家在交换好物的同时，也交换了久违的问候。</p>
<blockquote>「节目都是邻居自己排的，看着特别亲切。希望这样的文化节每年都办下去。」——居民 王叔叔</blockquote>
<h2>感谢每一份参与</h2>
<ul>
<li>118 位居民到场参与，20 余位志愿者全程服务。</li>
<li>12 个居民自编节目登台演出。</li>
<li>亲子手作区共完成 60 余件作品。</li>
</ul>
<figure><img src="${assets.neighbor}" alt="邻里合影" /><figcaption>文化节合影，记录下这个金秋的相聚</figcaption></figure>
<p>活动虽已落幕，邻里相伴的日常仍在继续。期待下一次相聚。</p>`,
  },
];

/** 首页 banner 轮播文章默认内容（可由后台编辑覆盖）。 */
export const defaultBannerArticles: BannerArticle[] = [
  {
    id: "home-banner",
    title: "把小小善意变成社区的美好",
    cover: assets.hero,
    source: "清水湾社区",
    publishDate: "2026-10-21",
    updatedAt: "2026-10-21",
    content: `<p class="article-lead">清水湾社区乐龄共建服务平台，以「邻里互助、积分激励、共建共享」为核心，把居民的一件件小事、一次次志愿，汇聚成社区看得见的美好。</p>
<h2>从一次搭把手开始</h2>
<p>无论是为独居老人预约一顿助餐，还是参与一次花园养护，每一份付出都会被记录、被看见，也能兑换成身边的温暖回报。</p>
<figure><img src="${assets.neighbor}" alt="邻里互助场景" /><figcaption>邻里互助，让温暖在楼栋间流动</figcaption></figure>
<h2>平台能为你做什么</h2>
<h3>乐龄服务，邻里搭把手</h3>
<p>助餐、助医、家电维修等需求经社区审核后由志愿者响应，完成后获得相应积分。</p>
<h3>志愿服务，付出有回响</h3>
<p>报名身边的志愿服务，完成并经社区确认后获得积分，让善意形成温暖的循环。</p>
<h3>积分通兑，一份积分全社区通用</h3>
<p>社区好礼、公共活动名额与公共服务，统一使用社区积分兑换，收获身边的美好。</p>
<figure><img src="${assets.garden}" alt="社区花园共建活动" /><figcaption>一起打理花园，让公共空间更美好</figcaption></figure>
<h2>如何参与共建</h2>
<ul>
<li>在「乐龄服务」发布需求，或响应邻里发布的帮扶需求。</li>
<li>在「志愿服务」报名感兴趣的活动，按时参与完成。</li>
<li>在「积分通兑」用好每一份积分，兑换商家好礼与公共服务。</li>
<li>在「意见反馈」为国家大事和社区小事提出您的建议，社区逐条回应。</li>
</ul>
<blockquote>本页为功能汇报演示内容，活动、积分与商家均为示例数据。正式规则与服务清单以社区最终公告为准。</blockquote>`,
  },
  {
    id: "home-banner-points",
    title: "一份积分，兑换身边的美好",
    cover: assets.coffee,
    source: "清水湾社区",
    publishDate: "2026-10-18",
    updatedAt: "2026-10-18",
    content: `<p class="article-lead">社区积分不只是一串数字，更是邻里互助的温暖回响。参与志愿服务、完成帮扶需求，都能累积积分，兑换身边实实在在的美好。</p>
<h2>积分从哪里来</h2>
<p>报名并完成一次志愿服务，或响应邻里发布的帮扶需求，经社区确认后即可获得相应积分。每一次付出都会被认真记录。</p>
<figure><img src="${assets.volunteer}" alt="志愿服务场景" /><figcaption>参与志愿服务，让善意形成循环</figcaption></figure>
<h2>积分能换什么</h2>
<h3>合作商家好礼</h3>
<p>邻里咖啡体验券、便民理发服务券、新鲜蔬菜抵扣券等多份好礼，随时兑换。</p>
<h3>公共活动名额</h3>
<p>周末手作体验、邻里节活动等公共名额，用积分即可预约参与。</p>
<h3>公共服务时段</h3>
<p>阅读空间优先预约、健康咨询时段等公共服务，让积分兑现为日常便利。</p>
<blockquote>兑换规则与权益清单以居民端「积分通兑」页面展示为准，本页内容为原型演示。</blockquote>`,
  },
  {
    id: "home-banner-garden",
    title: "一起打理我们的社区花园",
    cover: assets.garden,
    source: "清水湾社区",
    publishDate: "2026-10-15",
    updatedAt: "2026-10-15",
    content: `<p class="article-lead">屋顶花园是社区共同的绿色角落。从季节植物养护到花园标识布置，每一位邻居的搭把手，都让公共空间更美好。</p>
<h2>我们在花园里做什么</h2>
<p>一起完成翻土、种植、浇水与标识布置，在协作中认识邻里，也让屋顶空间四季有景。</p>
<figure><img src="${assets.garden}" alt="社区花园共建活动" /><figcaption>一起打理花园，让公共空间更美好</figcaption></figure>
<h2>如何加入</h2>
<ul>
<li>在居民端「志愿服务」找到花园共建活动并报名。</li>
<li>按时到场，现场领取示例工具，听从安排分工协作。</li>
<li>完成服务并经社区确认后，获得相应积分。</li>
</ul>
<blockquote>活动安排为原型演示内容，正式活动以社区公告为准。</blockquote>`,
  },
];

/** 积分激励：现金兑换申请示例。 */
export const cashRequests: CashRequest[] = [
  {
    id: "cash-demo-1",
    points: 200,
    amount: 20,
    date: "2026-10-20",
    status: "待审核",
  },
  {
    id: "cash-demo-2",
    points: 80,
    amount: 8,
    date: "2026-10-16",
    status: "已通过",
  },
];
