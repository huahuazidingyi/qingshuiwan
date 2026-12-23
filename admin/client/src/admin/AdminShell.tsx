import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BellRing,
  BookOpen,
  CalendarHeart,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Coins,
  FileClock,
  Gift,
  HandHeart,
  HeartHandshake,
  Home,
  LayoutDashboard,
  LogOut,
  Maximize2,
  Megaphone,
  MessageSquareHeart,
  Newspaper,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Smartphone,
  Ticket,
  Users,
  Mailbox,
} from "lucide-react";

export const ADMIN_GROUPS = [
  {
    label: "工作台",
    items: [{ key: "overview", label: "工作台", Icon: LayoutDashboard }],
  },
  {
    label: "用户管理",
    items: [{ key: "residents", label: "居民管理", Icon: Users }],
  },
  {
    label: "乐龄服务",
    items: [{ key: "needs", label: "乐龄服务需求", Icon: HandHeart }],
  },
  {
    label: "志愿服务",
    items: [
      { key: "services", label: "服务项目管理", Icon: HeartHandshake },
      { key: "records", label: "服务记录", Icon: ClipboardCheck },
    ],
  },
  {
    label: "内容管理",
    items: [
      { key: "content", label: "邻里动态管理", Icon: MessageSquareHeart },
      { key: "bannerArticle", label: "首页图文", Icon: Newspaper },
      { key: "notices", label: "通知公告", Icon: Megaphone },
    ],
  },
  {
    label: "意见管理",
    items: [{ key: "topics", label: "意见反馈", Icon: Mailbox }],
  },
  {
    label: "活动管理",
    items: [
      { key: "activities", label: "社区活动", Icon: CalendarHeart },
    ],
  },
  {
    label: "积分管理",
    items: [
      { key: "points", label: "积分流水", Icon: Coins },
      { key: "rewards", label: "兑换权益", Icon: Gift },
      { key: "orders", label: "兑换记录", Icon: Ticket },
    ],
  },
  {
    label: "系统管理",
    items: [
      { key: "admins", label: "管理员与角色", Icon: ShieldCheck },
      { key: "logs", label: "操作日志", Icon: FileClock },
      { key: "config", label: "首页配置", Icon: Home },
      { key: "settings", label: "系统参数", Icon: Settings2 },
      { key: "help", label: "使用帮助", Icon: BookOpen },
    ],
  },
] as const;

export type AdminModuleKey =
  (typeof ADMIN_GROUPS)[number]["items"][number]["key"];

export const ADMIN_NAV = ADMIN_GROUPS.flatMap(group =>
  group.items.map(item => ({ ...item, group: group.label }))
);

export const ADMIN_LABELS = Object.fromEntries(
  ADMIN_NAV.map(item => [item.key, item.label])
) as Record<AdminModuleKey, string>;

type Tab = { key: AdminModuleKey };

export default function AdminShell({
  current,
  canAccess,
  onChange,
  onLogout,
  operator,
  roleName,
  pending,
  title,
  subtitle,
  children,
}: {
  current: AdminModuleKey;
  canAccess: (key: AdminModuleKey) => boolean;
  onChange: (key: AdminModuleKey) => void;
  onLogout: () => void;
  operator: string;
  roleName: string;
  pending: Partial<Record<AdminModuleKey, number>>;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const [tabs, setTabs] = useState<Tab[]>([{ key: "overview" }]);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [userMenu, setUserMenu] = useState(false);
  const [noticeMenu, setNoticeMenu] = useState(false);

  useEffect(() => {
    setTabs(prev =>
      prev.some(tab => tab.key === current) ? prev : [...prev, { key: current }]
    );
  }, [current]);

  const totalPending = useMemo(
    () => Object.values(pending).reduce((sum, value) => sum + (value || 0), 0),
    [pending]
  );

  const closeTab = (key: AdminModuleKey) => {
    const next = tabs.filter(tab => tab.key !== key && canAccess(tab.key));
    if (!next.length) return;
    setTabs(next);
    if (key === current) onChange(next[next.length - 1].key);
  };

  const toggleGroup = (label: string) =>
    setCollapsed(prev =>
      prev.includes(label) ? prev.filter(item => item !== label) : [...prev, label]
    );

  return (
    <div className="admin-workspace">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <img src="/community-logo.png" alt="清水湾社区标志" />
          <div>
            <strong>清水湾社区</strong>
            <span>乐龄共建服务平台</span>
          </div>
        </div>

        <nav className="admin-nav-groups">
          {ADMIN_GROUPS.map(group => {
            const items = group.items.filter(item => canAccess(item.key));
            if (!items.length) return null;
            const isCollapsed = collapsed.includes(group.label);
            const hasActive = group.items.some(item => item.key === current);
            return (
              <div className="admin-nav-group" key={group.label}>
                <button
                  type="button"
                  className={`admin-nav-group-head ${hasActive ? "has-active" : ""}`}
                  onClick={() => toggleGroup(group.label)}
                >
                  <span>{group.label}</span>
                  {isCollapsed ? (
                    <ChevronRight size={14} />
                  ) : (
                    <ChevronDown size={14} />
                  )}
                </button>
                {!isCollapsed && (
                  <div className="admin-nav-group-items">
                    {items.map(({ key, label, Icon }) => (
                      <button
                        key={key}
                        type="button"
                        className={current === key ? "active" : ""}
                        onClick={() => onChange(key)}
                      >
                        <Icon size={15} />
                        <span>{label}</span>
                        {!!pending[key] && <b>{pending[key]}</b>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="admin-sidebar-foot">
          <div className="admin-role-card">
            <span className="admin-role-icon">
              <ShieldCheck size={16} />
            </span>
            <div>
              <strong>{operator}</strong>
              <small>{roleName}</small>
            </div>
          </div>
          <a className="admin-foot-link" href="/">
            <Smartphone size={14} />
            居民端原型
          </a>
        </div>
      </aside>

      <div className="admin-main">
        <div className="admin-tabbar">
          <div className="admin-tabs">
            {tabs.filter(tab => canAccess(tab.key)).map(tab => (
              <span
                key={tab.key}
                className={`admin-tab ${tab.key === current ? "active" : ""}`}
              >
                <button type="button" onClick={() => onChange(tab.key)}>
                  {ADMIN_LABELS[tab.key]}
                </button>
                <button
                  type="button"
                  className="admin-tab-close"
                  aria-label={`关闭${ADMIN_LABELS[tab.key]}`}
                  onClick={() => closeTab(tab.key)}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="admin-tabbar-tools">
            <button
              type="button"
              className="admin-icon-btn"
              aria-label="系统消息"
              onClick={() => {
                setNoticeMenu(v => !v);
                setUserMenu(false);
              }}
            >
              <BellRing size={17} />
              {totalPending > 0 && <i>{totalPending}</i>}
            </button>
            {noticeMenu && (
              <div className="admin-popover admin-notice-pop">
                <strong>待处理事项</strong>
                <p>当前共有 {totalPending} 项待处理内容，请到对应模块处理。</p>
                {canAccess("needs") && <button type="button" onClick={() => onChange("needs")}>
                  前往乐龄服务需求
                </button>}
              </div>
            )}
            <button
              type="button"
              className="admin-icon-btn"
              aria-label="全屏显示"
              onClick={() => {
                if (document.fullscreenElement) document.exitFullscreen();
                else document.documentElement.requestFullscreen?.();
              }}
            >
              <Maximize2 size={16} />
            </button>
            <div className="admin-user-wrap">
              <button
                type="button"
                className="admin-user-btn"
                onClick={() => {
                  setUserMenu(v => !v);
                  setNoticeMenu(false);
                }}
              >
                <span className="admin-avatar">{operator.slice(0, 1)}</span>
                <span>{operator}</span>
                <ChevronDown size={13} />
              </button>
              {userMenu && (
                <div className="admin-popover admin-user-pop">
                  <div>
                    <strong>{operator}</strong>
                    <small>{roleName}</small>
                  </div>
                  {canAccess("settings") && <button type="button" onClick={() => onChange("settings")}>
                    <Settings2 size={14} /> 系统设置
                  </button>}
                  <button type="button" onClick={onLogout}>
                    <LogOut size={14} /> 退出登录
                  </button>
                </div>
              )}
            </div>
            {canAccess("settings") && <button
              type="button"
              className="admin-icon-btn"
              aria-label="系统设置"
              onClick={() => onChange("settings")}
            >
              <Settings2 size={16} />
            </button>}
          </div>
        </div>

        <header className="admin-topbar">
          <div>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <span className="admin-demo-stamp">
            <i />
            清水湾社区 · 运营管理
          </span>
        </header>

        <div className="admin-content">{children}</div>
        <footer className="admin-footer">
          坎墩街道清水湾社区 · 管理后台
          <small>
            所有数据与素材均用于原型示意，不代表正式政策或真实居民信息
          </small>
        </footer>
      </div>
    </div>
  );
}
