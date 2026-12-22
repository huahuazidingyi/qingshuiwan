import { useCallback, useState } from "react";
import { CommunityProvider, useCommunity } from "@/contexts/CommunityContext";
import AdminLogin from "./AdminLogin";
import AdminShell, { type AdminModuleKey } from "./AdminShell";
import AdminOverview from "./modules/Overview";
import {
  ActivitiesAdmin,
  ContentAdmin,
  HelpAdmin,
  NeedsAdmin,
  NoticesAdmin,
  OrdersAdmin,
  PointsAdmin,
  RecordsAdmin,
  ResidentsAdmin,
  RewardsAdmin,
  ServicesAdmin,
  TopicsAdmin,
} from "./modules/Management";
import {
  AdminsAdmin,
  ConfigAdmin,
  LogsAdmin,
  SettingsAdmin,
} from "./modules/SystemAdmin";
import { BannerArticleAdmin } from "./modules/BannerArticleAdmin";

const SESSION_KEY = "qswpoints.admin.session.v1";

const MODULE_META: Record<AdminModuleKey, { title: string; subtitle: string }> = {
  overview: { title: "工作台", subtitle: "社区运营数据与待处理事项一览" },
  residents: { title: "居民管理", subtitle: "居民档案与账户状态维护" },
  services: { title: "服务项目管理", subtitle: "志愿服务目录、积分与名额配置" },
  records: { title: "服务记录", subtitle: "居民志愿服务报名与积分结算" },
  needs: { title: "乐龄服务需求", subtitle: "乐龄服务需求审核、派发与结项跟踪" },
  content: { title: "邻里动态管理", subtitle: "邻里动态的审核发布与评论上下架管理" },
  bannerArticle: { title: "首页图文", subtitle: "首页 banner 富文本文章创建、编辑与发布" },
  topics: { title: "意见反馈", subtitle: "居民意见的登记、查看、回复与处理跟踪" },
  notices: { title: "通知公告", subtitle: "居民端社区通知内容维护" },
  activities: { title: "社区活动", subtitle: "社区活动发布、报名进度与报名人员查看" },
  points: { title: "积分流水", subtitle: "居民积分账户收支明细与统计" },
  rewards: { title: "兑换权益", subtitle: "合作商家、公共活动与公共服务权益目录" },
  orders: { title: "兑换记录", subtitle: "兑换码生成、发放与核销记录" },
  admins: { title: "管理员与角色", subtitle: "后台账号、角色权限与登录状态" },
  logs: { title: "操作日志", subtitle: "后台关键操作记录与审计追踪" },
  config: { title: "首页配置", subtitle: "轮播图、金刚区与公告栏展示配置" },
  settings: { title: "系统参数", subtitle: "基础信息、审核策略与积分规则设置" },
  help: { title: "使用帮助", subtitle: "后台模块说明与演示数据提示" },
};

function AdminConsole({
  operator,
  onLogout,
  onReset,
}: {
  operator: string;
  onLogout: () => void;
  onReset: () => void;
}) {
  const { state } = useCommunity();
  const [module, setModule] = useState<AdminModuleKey>("overview");

  const pending: Partial<Record<AdminModuleKey, number>> = {
    needs: state.needs.filter(need => need.status === "待审核").length,
  };

  const jump = useCallback((key: AdminModuleKey) => setModule(key), []);
  const meta = MODULE_META[module];

  return (
    <AdminShell
      current={module}
      onChange={jump}
      onLogout={onLogout}
      onReset={onReset}
      operator={operator}
      pending={pending}
      title={meta.title}
      subtitle={meta.subtitle}
    >
      {module === "overview" && <AdminOverview onJump={jump} />}
      {module === "residents" && <ResidentsAdmin />}
      {module === "services" && <ServicesAdmin />}
      {module === "records" && <RecordsAdmin />}
      {module === "needs" && <NeedsAdmin />}
      {module === "content" && <ContentAdmin />}
      {module === "bannerArticle" && <BannerArticleAdmin />}
      {module === "topics" && <TopicsAdmin />}
      {module === "notices" && <NoticesAdmin />}
      {module === "activities" && <ActivitiesAdmin />}
      {module === "points" && <PointsAdmin />}
      {module === "rewards" && <RewardsAdmin />}
      {module === "orders" && <OrdersAdmin />}
      {module === "admins" && <AdminsAdmin />}
      {module === "logs" && <LogsAdmin />}
      {module === "config" && <ConfigAdmin />}
      {module === "settings" && <SettingsAdmin />}
      {module === "help" && <HelpAdmin />}
    </AdminShell>
  );
}

function AdminGate() {
  const { reset } = useCommunity();
  const [operator, setOperator] = useState<string | null>(() => {
    try {
      return window.sessionStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });

  const login = (name: string) => {
    try {
      window.sessionStorage.setItem(SESSION_KEY, name);
    } catch {
      /* sessionStorage 不可用时仍允许本次演示 */
    }
    setOperator(name);
  };

  const logout = () => {
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
    setOperator(null);
  };

  if (!operator) return <AdminLogin onSuccess={login} />;

  return (
    <AdminConsole
      operator={operator}
      onLogout={logout}
      onReset={() => {
        reset();
        window.alert("演示数据已恢复初始状态，居民端与后台同步生效。");
      }}
    />
  );
}

export default function AdminApp() {
  return (
    <CommunityProvider>
      <AdminGate />
    </CommunityProvider>
  );
}
