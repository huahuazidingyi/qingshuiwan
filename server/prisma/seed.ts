import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/common/crypto.js';

const prisma = new PrismaClient();

const img = (name: string) => `/images/${name}.webp`;

async function seedRoles() {
  const roles = [
    {
      code: 'SUPER_ADMIN',
      name: '超级管理员',
      permissions: ['*'],
    },
    {
      code: 'CONTENT_REVIEWER',
      name: '内容审核员',
      permissions: ['content:review', 'need:review', 'feedback:manage'],
    },
    {
      code: 'COMMUNITY_STAFF',
      name: '社区工作人员',
      permissions: ['service:manage', 'activity:manage', 'resident:manage', 'banner:manage'],
    },
    {
      code: 'POINTS_AUDITOR',
      name: '积分审核员',
      permissions: ['points:adjust', 'order:manage', 'audit:read'],
    },
  ];

  for (const role of roles) {
    await prisma.adminRole.upsert({
      where: { code: role.code },
      update: { name: role.name, permissions: role.permissions },
      create: role,
    });
  }
}

async function seedAdmin() {
  const role = await prisma.adminRole.findUniqueOrThrow({ where: { code: 'SUPER_ADMIN' } });
  await prisma.adminUser.upsert({
    where: { username: 'admin' },
    update: {
      displayName: '社区管理员',
      status: 'ACTIVE',
      roleId: role.id,
      passwordHash: await hashPassword('123456'),
    },
    create: {
      username: 'admin',
      passwordHash: await hashPassword('123456'),
      displayName: '社区管理员',
      status: 'ACTIVE',
      roleId: role.id,
    },
  });
}

async function seedResident() {
  await prisma.resident.upsert({
    where: { id: 'dev-resident' },
    update: {
      openid: 'dev_dev-resident',
      nickname: '演示居民',
      phone: '13800000000',
      status: 'ACTIVE',
    },
    create: {
      id: 'dev-resident',
      openid: 'dev_dev-resident',
      nickname: '演示居民',
      phone: '13800000000',
      status: 'ACTIVE',
    },
  });

  await prisma.pointAccount.upsert({
    where: { residentId: 'dev-resident' },
    update: { balance: 360, totalEarned: 580, totalSpent: 220 },
    create: { residentId: 'dev-resident', balance: 360, totalEarned: 580, totalSpent: 220 },
  });

  await prisma.interactionProgress.upsert({
    where: { residentId: 'dev-resident' },
    update: {},
    create: { residentId: 'dev-resident' },
  });

  await prisma.pointLedgerEntry.upsert({
    where: { referenceKey: 'welcome-earn:dev-resident' },
    update: {},
    create: {
      accountId: 'dev-resident',
      type: 'EARN',
      amount: 580,
      balanceAfter: 580,
      title: '欢迎积分与历史公益记录',
      referenceKey: 'welcome-earn:dev-resident',
    },
  });

  await prisma.pointLedgerEntry.upsert({
    where: { referenceKey: 'welcome-spend:dev-resident' },
    update: {},
    create: {
      accountId: 'dev-resident',
      type: 'SPEND',
      amount: -220,
      balanceAfter: 360,
      title: '历史权益兑换',
      referenceKey: 'welcome-spend:dev-resident',
    },
  });
}

async function seedServices() {
  const services = [
    {
      id: 'river',
      title: '河畔净滩志愿行动',
      category: '环境保护',
      description: '和邻里一起完成河岸清洁与分类记录，在自然水岸留下更整洁的公共空间。',
      timeText: '2026-10-24 09:00-11:30',
      location: '滨河步道集合点',
      points: 80,
      capacity: 30,
      duration: '2.5小时',
      requirements: ['建议穿着便于活动的衣物', '现场领取工具', '未成年人需由监护人陪同'],
      image: img('neighbor'),
    },
    {
      id: 'elder',
      title: '长者智能助餐协助',
      category: '邻里关爱',
      description: '协助长者了解助餐取餐流程，在服务站完成温暖细致的邻里陪伴。',
      timeText: '2026-10-18 10:00-12:00',
      location: '邻里服务站',
      points: 120,
      capacity: 16,
      duration: '2小时',
      requirements: ['完成服务说明阅读', '保持耐心并遵从现场安排'],
      image: img('meal'),
    },
    {
      id: 'library',
      title: '共享书屋整理日',
      category: '文化服务',
      description: '整理图书、制作索引并维护借阅角，为共享阅读空间添一份秩序。',
      timeText: '2026-10-28 14:00-16:00',
      location: '社区共享书屋',
      points: 60,
      capacity: 20,
      duration: '2小时',
      requirements: ['请提前10分钟签到', '可自带无痕便签'],
      image: img('library'),
    },
    {
      id: 'garden',
      title: '屋顶花园共建',
      category: '环境保护',
      description: '完成季节植物养护和花园标识布置，一起照料社区屋顶的绿色角落。',
      timeText: '2026-10-30 09:30-12:00',
      location: '社区屋顶花园',
      points: 100,
      capacity: 24,
      duration: '2.5小时',
      requirements: ['建议自备饮水', '根据天气做好防晒或防雨准备'],
      image: img('garden'),
    },
  ];

  for (const service of services) {
    await prisma.service.upsert({
      where: { id: service.id },
      update: { ...service, active: true },
      create: { ...service, active: true },
    });
  }
}

async function seedRewards() {
  const rewards = [
    {
      id: 'coffee',
      title: '邻里咖啡体验券',
      category: '合作商家',
      provider: '邻里咖啡',
      points: 60,
      stock: 40,
      description: '兑换一杯手冲或美式咖啡，在社区转角享受轻松片刻。',
      rules: ['每笔订单限兑换1张', '兑换码仅限本人使用', '使用规则以页面展示为准'],
      image: img('coffee'),
    },
    {
      id: 'craft',
      title: '周末手作体验名额',
      category: '公共活动',
      provider: '邻里手作工作坊',
      points: 90,
      stock: 18,
      description: '周末手作工作坊入场名额，与邻里一起完成一件小作品。',
      rules: ['单次仅可兑换1个名额', '请按活动说明到场', '兑换后不支持退款'],
      image: img('workshop'),
    },
    {
      id: 'haircut',
      title: '便民理发服务券',
      category: '合作商家',
      provider: '街角便民理发店',
      points: 80,
      stock: 12,
      description: '为日常修剪准备的一份便民服务券，适合在家门口轻松使用。',
      rules: ['每位居民可多次兑换', '兑换码仅限本人使用', '服务内容以页面说明为准'],
      image: img('haircut'),
    },
    {
      id: 'vegetable',
      title: '新鲜蔬菜抵扣券',
      category: '合作商家',
      provider: '社区蔬菜市集',
      points: 80,
      stock: 20,
      description: '为一餐新鲜蔬菜准备的小小抵扣，让日常采购更有温度。',
      rules: ['每次兑换生成一张兑换券', '不可与其他优惠叠加', '兑换码仅限本人使用'],
      image: img('vegetable'),
    },
    {
      id: 'reading',
      title: '阅读空间预约优先',
      category: '公共服务',
      provider: '共享书屋',
      points: 40,
      stock: 25,
      description: '为安静阅读和亲子共读保留更从容的预约时段。',
      rules: ['每份对应一次预约', '请按预约时段到场', '兑换码仅限本人使用'],
      image: img('reading'),
    },
    {
      id: 'health',
      title: '健康咨询时段',
      category: '公共服务',
      provider: '邻里健康站',
      points: 110,
      stock: 10,
      description: '预约邻里健康站的咨询时段，了解日常健康管理建议。',
      rules: ['不替代专业医疗服务', '请按预约时段到场', '兑换码仅限本人使用'],
      image: img('health'),
    },
  ];

  for (const reward of rewards) {
    await prisma.reward.upsert({
      where: { id: reward.id },
      update: { ...reward, active: true },
      create: { ...reward, initialStock: reward.stock, active: true },
    });
  }
}

async function seedTopics() {
  const topics = [
    {
      id: 'park',
      title: '公共绿地改造',
      tag: '公共空间',
      description: '为社区公共绿地改造选择优先方向。每位居民限选一项。',
      deadline: '2026-10-31 18:00',
      multiple: false,
      options: [
        { id: 'park-shade', label: '增加遮荫座椅与休憩区', votes: 52 },
        { id: 'park-play', label: '更新儿童活动与无障碍设施', votes: 43 },
        { id: 'park-rain', label: '建设雨水花园和科普标识', votes: 33 },
      ],
    },
    {
      id: 'festival',
      title: '邻里秋日节共创内容',
      tag: '文化共建',
      description: '选择秋日节最希望出现的内容，可多选，最多选择两项。',
      deadline: '2026-11-02 18:00',
      multiple: true,
      options: [
        { id: 'festival-market', label: '邻里市集', votes: 39 },
        { id: 'festival-music', label: '露天音乐时段', votes: 35 },
        { id: 'festival-swap', label: '旧物交换角', votes: 31 },
        { id: 'festival-workshop', label: '亲子手作区', votes: 28 },
      ],
    },
  ];

  for (const { options, ...topic } of topics) {
    await prisma.topic.upsert({
      where: { id: topic.id },
      update: { ...topic, active: true },
      create: { ...topic, active: true },
    });
    for (const option of options) {
      await prisma.topicOption.upsert({
        where: { id: option.id },
        update: { label: option.label, votes: option.votes },
        create: { ...option, topicId: topic.id },
      });
    }
  }
}

async function seedActivities() {
  const activities = [
    {
      id: 'act-festival',
      title: '邻里秋日节',
      type: 'CULTURAL' as const,
      description: '社区年度邻里节，设市集、露天音乐与亲子手作，欢迎居民报名参与。',
      date: '2026-11-08 14:00',
      location: '社区中心广场',
      quota: 120,
      points: 30,
      status: 'SIGNUP' as const,
      image: img('festival'),
    },
    {
      id: 'act-river',
      title: '河畔净滩志愿行动',
      type: 'VOLUNTEER' as const,
      description: '和邻里一起完成河岸清洁与分类记录，守护身边的自然水岸。',
      date: '2026-10-24 09:00',
      location: '滨河步道集合点',
      quota: 30,
      points: 80,
      status: 'SIGNUP' as const,
      image: img('neighbor'),
    },
    {
      id: 'act-garden',
      title: '屋顶花园共建日',
      type: 'VOLUNTEER' as const,
      description: '一起完成季节植物养护和花园标识布置，照料社区的绿色角落。',
      date: '2026-10-30 09:30',
      location: '社区屋顶花园',
      quota: 24,
      points: 100,
      status: 'SIGNUP' as const,
      image: img('garden'),
    },
    {
      id: 'act-program-call',
      title: '重阳节文艺汇演节目征集',
      type: 'CULTURAL' as const,
      description: '面向社区居民征集歌曲、舞蹈、器乐与语言类节目，共同筹备重阳节文艺汇演。',
      date: '2026-10-29 19:00',
      location: '社区礼堂',
      quota: 80,
      points: 20,
      status: 'PROGRAM_CALL' as const,
      image: img('festival'),
    },
    {
      id: 'act-river-past',
      title: '上期河畔净滩志愿行动',
      type: 'VOLUNTEER' as const,
      description: '28 位邻里一起清理河岸垃圾、完成分类记录，让水岸重新清爽起来。',
      date: '2026-09-26 09:00',
      location: '滨河步道集合点',
      quota: 30,
      points: 80,
      status: 'ENDED' as const,
      image: img('neighbor'),
      album: [
        { image: img('neighbor'), caption: '净滩志愿者合影' },
        { image: img('garden'), caption: '分类记录现场' },
        { image: img('festival'), caption: '邻里协作瞬间' },
      ],
      article: '<p class="article-lead">九月的清晨，28 位邻居在滨河步道集合，用一上午的时间把河岸收拾得干干净净。</p><h2>两小时，清理岸线 1.2 公里</h2><p>大家共清理岸线约 1.2 公里，分类回收 26 袋杂物。</p>',
    },
  ];

  for (const activity of activities) {
    await prisma.activity.upsert({
      where: { id: activity.id },
      update: { ...activity },
      create: { ...activity },
    });
  }
}

async function seedCommunityContent() {
  const feedbacks = [
    {
      id: 'fb-garden-light',
      category: '设施维护',
      title: '建议增加花园夜间照明',
      content: '屋顶花园傍晚比较暗，希望能加装几盏太阳能小灯，方便饭后散步。',
      authorName: '王阿姨',
      anonymous: false,
      status: 'REPLIED' as const,
      reply: '感谢建议，物业已列入本月维修计划，预计月底前完成安装。',
      date: '2026-10-20',
    },
    {
      id: 'fb-garbage-sort',
      category: '环境卫生',
      title: '垃圾分类点位会增加指引吗',
      content: '新设的分类投放点缺少图示，老年居民不太分得清，希望贴上大字标识。',
      authorName: '匿名居民',
      anonymous: true,
      status: 'PROCESSING' as const,
      date: '2026-10-22',
    },
    {
      id: 'fb-activity',
      category: '社区服务',
      title: '希望多办健康讲座',
      content: '想请社区多安排一些针对老年人的健康养生讲座，最好在上午。',
      authorName: '林晓',
      contact: '138****6621',
      anonymous: false,
      status: 'PENDING' as const,
      date: '2026-10-23',
    },
  ];

  for (const feedback of feedbacks) {
    await prisma.feedback.upsert({ where: { id: feedback.id }, update: feedback, create: feedback });
  }

  const posts = [
    {
      id: 'post-garden',
      authorName: '王阿姨',
      content: '屋顶花园的月季开得真好，感谢上周一起打理花园的邻居们，欢迎傍晚来坐坐。',
      image: img('garden'),
      likes: 26,
      date: '2026-10-21',
      status: 'PUBLISHED' as const,
    },
    {
      id: 'post-meal',
      authorName: '陈奶奶',
      content: '今天社区的助餐志愿者把热饭送到家里，饭菜很合口味，谢谢孩子们。',
      image: img('meal'),
      likes: 41,
      date: '2026-10-20',
      status: 'PUBLISHED' as const,
    },
    {
      id: 'post-festival',
      authorName: '社区工作人员',
      content: '邻里秋日节正在筹备，期待大家一起把市集和音乐角办热闹。',
      image: img('festival'),
      likes: 18,
      date: '2026-10-19',
      status: 'PUBLISHED' as const,
    },
    {
      id: 'post-cat',
      authorName: '小杨',
      content: '3 号楼楼下捡到一只橘猫，已带去宠物医院做过检查。有认识主人的邻居麻烦联系我。',
      likes: 0,
      date: '2026-10-23',
      status: 'OFFLINE' as const,
    },
  ];

  for (const post of posts) {
    await prisma.post.upsert({ where: { id: post.id }, update: post, create: post });
  }

  const comments = [
    {
      id: 'c-garden-1', postId: 'post-garden', authorName: '李叔',
      content: '太漂亮了，周末我也去帮忙浇水。', status: 'PUBLISHED' as const,
    },
    {
      id: 'c-garden-2', postId: 'post-garden', authorName: '访客 138****6621',
      content: '高价回收旧家电，有意私聊，微信同手机号。', status: 'PENDING' as const,
    },
    {
      id: 'c-meal-1', postId: 'post-meal', authorName: '小林',
      content: '奶奶要按时吃饭呀，有需要随时叫我们。', status: 'PUBLISHED' as const,
    },
  ];

  for (const comment of comments) {
    await prisma.comment.upsert({ where: { id: comment.id }, update: comment, create: comment });
  }

  const needs = [
    {
      id: 'need-meal',
      category: '助餐',
      title: '为独居母亲预约一周助餐',
      description: '母亲独居在 3 号楼，希望工作日中午能有人帮忙送餐上门，饭菜清淡即可。',
      expectTime: '2026-10-27 起 工作日午餐',
      points: 40,
      requesterName: '张先生',
      responderName: '志愿者小林',
      status: 'PROCESSING' as const,
      date: '2026-10-22',
    },
    {
      id: 'need-repair',
      category: '家电维修',
      title: '厨房热水器不出热水',
      description: '家里的燃气热水器最近打不着火，希望有维修经验的朋友上门看看。',
      expectTime: '2026-10-26 下午',
      points: 60,
      requesterName: '刘阿姨',
      status: 'PENDING_RESPONSE' as const,
      date: '2026-10-22',
    },
    {
      id: 'need-medical',
      category: '助医',
      title: '陪老人去医院复查',
      description: '需要有人陪同到街道卫生服务中心做常规复查，来回约 2 小时。',
      expectTime: '2026-10-25 上午',
      points: 50,
      requesterName: '赵女士',
      responderName: '志愿者阿明',
      status: 'COMPLETED' as const,
      date: '2026-10-21',
    },
    {
      id: 'need-grocery',
      category: '其他帮扶',
      title: '帮独居老人代买米面油',
      description: '母亲腿脚不便，希望有人帮忙到超市代买一袋米和一桶油送上楼。',
      expectTime: '2026-10-25 前任意时段',
      points: 30,
      requesterName: '孙先生',
      status: 'PENDING_REVIEW' as const,
      date: '2026-10-23',
    },
  ];

  for (const need of needs) {
    await prisma.serviceNeed.upsert({ where: { id: need.id }, update: need, create: need });
  }

  const banners = [
    {
      id: 'home-banner',
      title: '把小小善意变成社区的美好',
      cover: img('neighbor'),
      source: '清水湾社区',
      publishDate: '2026-10-21',
      content: '<p class="article-lead">清水湾社区乐龄共建服务平台，以「邻里互助、积分激励、共建共享」为核心，把居民的一件件小事汇聚成社区看得见的美好。</p><h2>从一次搭把手开始</h2><p>无论是为独居老人预约一顿助餐，还是参与一次花园养护，每一份付出都会被记录、被看见。</p>',
      sortOrder: 0,
      published: true,
    },
    {
      id: 'home-banner-points',
      title: '一份积分，兑换身边的美好',
      cover: img('coffee'),
      source: '清水湾社区',
      publishDate: '2026-10-18',
      content: '<p class="article-lead">社区积分不只是一串数字，更是邻里互助的温暖回响。</p><h2>积分从哪里来</h2><p>参与志愿服务、完成帮扶需求，经社区确认后即可获得积分。</p><h2>积分能换什么</h2><p>社区好礼、公共活动名额与公共服务，统一使用社区积分兑换。</p>',
      sortOrder: 1,
      published: true,
    },
    {
      id: 'home-banner-garden',
      title: '一起打理我们的社区花园',
      cover: img('garden'),
      source: '清水湾社区',
      publishDate: '2026-10-15',
      content: '<p class="article-lead">屋顶花园是社区共同的绿色角落。</p><h2>我们在花园里做什么</h2><p>一起完成翻土、种植、浇水与标识布置，在协作中认识邻里。</p>',
      sortOrder: 2,
      published: true,
    },
  ];

  for (const banner of banners) {
    await prisma.bannerArticle.upsert({ where: { id: banner.id }, update: banner, create: banner });
  }

  await prisma.notice.upsert({
    where: { id: 'notice-platform-launch' },
    update: {
      title: '清水湾社区积分平台上线公告',
      content: '清水湾社区积分平台现已上线。居民可报名志愿服务、发布邻里需求、参与社区议事并使用积分兑换权益。',
      status: '已发布',
      publishedAt: new Date('2026-10-01T00:00:00.000Z'),
    },
    create: {
      id: 'notice-platform-launch',
      title: '清水湾社区积分平台上线公告',
      content: '清水湾社区积分平台现已上线。居民可报名志愿服务、发布邻里需求、参与社区议事并使用积分兑换权益。',
      status: '已发布',
      publishedAt: new Date('2026-10-01T00:00:00.000Z'),
    },
  });

  await prisma.setting.upsert({
    where: { key: 'interactionRules' },
    update: {},
    create: {
      key: 'interactionRules',
      value: { likeThreshold: 5, likePoints: 5, commentThreshold: 3, commentPoints: 5 },
    },
  });

  await prisma.setting.upsert({
    where: { key: 'system' },
    update: {},
    create: {
      key: 'system',
      value: {
        communityName: '清水湾社区',
        hotline: '0574-8888 0123',
        reviewPost: '开启',
        pointsEnabled: '开启',
        dataDays: '365',
      },
    },
  });
}

async function main() {
  await seedRoles();
  await seedAdmin();
  await seedResident();
  await seedServices();
  await seedRewards();
  await seedTopics();
  await seedActivities();
  await seedCommunityContent();
  console.log('Seed completed: admin / 123456 and dev-resident are ready.');
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });