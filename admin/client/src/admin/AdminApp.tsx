import type { AdminPrincipal, AdminSnapshot } from "@/lib/admin-types";
import { adminApi, getErrorMessage } from "@/lib/api";
import { useCallback, useEffect, useState } from "react";
import { AdminCommunityProvider, useAdminCommunity } from "@/contexts/CommunityContext";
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

const MODULE_PERMISSIONS: Partial<Record<AdminModuleKey, readonly string[]>> = {
  residents: ["resident:manage", "points:adjust"],
  services: ["service:manage"], records: ["service:manage"], needs: ["need:review"],
  content: ["content:review"], topics: ["feedback:manage"], activities: ["activity:manage"],
  bannerArticle: ["banner:manage"], notices: ["banner:manage"], config: ["banner:manage"],
  points: ["points:adjust"], rewards: ["order:manage"], orders: ["order:manage"],
  admins: ["admin:manage"], logs: ["audit:read"], settings: ["system:manage"],
};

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
  help: { title: "使用帮助", subtitle: "后台模块和操作说明" },
};

function AdminConsole({
  operator,
  onLogout,
}: {
  operator: AdminPrincipal;
  onLogout: () => void;
}) {
  const { state } = useAdminCommunity();
  const [requestedModule, setModule] = useState<AdminModuleKey>("overview");

  const pending: Partial<Record<AdminModuleKey, number>> = {
    needs: state.needs.filter(need => need.status === "待审核").length,
  };

  const has = useCallback((permission: string) => operator.role.permissions.includes("*") || operator.role.permissions.includes(permission), [operator.role.permissions]);
  const canAccess = useCallback((key: AdminModuleKey) => MODULE_PERMISSIONS[key]?.some(has) ?? true, [has]);
  const module = canAccess(requestedModule) ? requestedModule : "overview";
  const jump = useCallback((key: AdminModuleKey) => { if (canAccess(key)) setModule(key); }, [canAccess]);
  const meta = MODULE_META[module];

  return (
    <AdminShell
      current={module}
      canAccess={canAccess}
      onChange={jump}
      onLogout={onLogout}
      operator={operator.displayName}
      roleName={operator.role.name}
      pending={pending}
      title={meta.title}
      subtitle={meta.subtitle}
    >
      {module === "overview" && <AdminOverview onJump={jump} canAccess={canAccess} />}
      {module === "residents" && <ResidentsAdmin canManage={has("resident:manage")} canAdjustPoints={has("points:adjust")} />}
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
  const [operator, setOperator] = useState<AdminPrincipal | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const expire = () => setOperator(null);
    window.addEventListener("qsw:admin-unauthorized", expire);
    void adminApi.me()
      .then(({ admin }) => setOperator(admin))
      .catch(() => setOperator(null))
      .finally(() => setChecking(false));
    return () => window.removeEventListener("qsw:admin-unauthorized", expire);
  }, []);

  const logout = async () => {
    try { await adminApi.logout(); setOperator(null); }
    catch (error) { window.alert(getErrorMessage(error)); }
  };

  if (checking) return <div className="admin-login"><div className="admin-login-card">正在验证后台会话…</div></div>;
  if (!operator) return <AdminLogin onSuccess={setOperator} />;
  return <ConnectedConsole operator={operator} onLogout={() => { void logout(); }} />;
}

function ConnectedConsole(props: { operator: AdminPrincipal; onLogout: () => void }) {
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => { setSnapshot(await adminApi.snapshot()); }, []);
  const load = useCallback(() => {
    setError("");
    void refresh().catch(cause => setError(getErrorMessage(cause)));
  }, [refresh]);
  useEffect(load, [load]);
  if (!snapshot) return <div className="admin-login"><div className="admin-login-card">
    {error ? <><p>{error}</p><button onClick={load}>重试</button></> : "正在加载社区数据…"}
    <button onClick={props.onLogout}>退出登录</button>
  </div></div>;
  return <AdminCommunityProvider state={snapshot} refresh={refresh}><AdminConsole {...props} /></AdminCommunityProvider>;
}

export default AdminGate;
