import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useSearch } from "wouter";
import {
  Home,
  Bell,
  HeartHandshake,
  MessageCircle,
  Gift,
  UserRound,
  ArrowLeft,
  Signal,
  Wifi,
  BatteryFull,
  MoreHorizontal,
  Circle,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Coins,
  ALargeSmall,
} from "lucide-react";
import { assets } from "@/lib/assets";
import {
  DAILY_CHECKIN_POINTS,
  useCommunity,
} from "@/contexts/CommunityContext";
import { Modal } from "./UI";

/* 一级页面（底部 tab 常驻） */
const nav = [
  { path: "/", label: "社区首页", short: "首页", Icon: Home },
  {
    path: "/care",
    label: "乐龄服务",
    short: "乐龄",
    Icon: HeartHandshake,
  },
  {
    path: "/neighborhood",
    label: "邻里动态",
    short: "邻里",
    Icon: MessageCircle,
  },
  { path: "/exchange", label: "积分通兑", short: "通兑", Icon: Gift },
  { path: "/profile", label: "个人中心", short: "我的", Icon: UserRound },
];

const profileViews: Record<string, string> = {
  services: "志愿记录",
  orders: "兑换记录",
  feedback: "我的意见反馈",
  notifications: "社区通知",
  "my-needs": "我的服务需求",
  "my-posts": "我的邻里动态",
};

type PageMeta = { tab: boolean; title: string; back?: string };

/** 依据路由判定页面层级：一级（tab）/ 二级、三级（顶部返回 + 隐藏 tab） */
export function resolvePage(location: string, search: string): PageMeta {
  const path = location.replace(/\/+$/, "") || "/";
  if (path === "/") return { tab: true, title: "清水湾社区" };
  if (path === "/care") return { tab: true, title: "乐龄服务" };
  if (path === "/neighborhood") return { tab: true, title: "邻里动态" };
  if (path === "/exchange") return { tab: true, title: "积分通兑" };
  if (path === "/profile") {
    const view = new URLSearchParams(search).get("view");
    if (!view || view === "overview") return { tab: true, title: "我的社区" };
    return {
      tab: false,
      title: profileViews[view] ?? "我的社区",
      back: "/profile",
    };
  }
  if (path === "/banner-detail")
    return { tab: false, title: "共建清水湾", back: "/" };
  if (path === "/care/publish")
    return { tab: false, title: "发布服务需求", back: "/care" };
  if (path === "/neighborhood/publish")
    return { tab: false, title: "发布动态", back: "/neighborhood" };
  if (path === "/volunteer")
    return { tab: false, title: "社区志愿服务", back: "/" };
  if (path.startsWith("/volunteer/"))
    return { tab: false, title: "服务详情", back: "/volunteer" };
  if (path === "/activities") return { tab: false, title: "社区活动", back: "/" };
  if (path.startsWith("/activities/"))
    return { tab: false, title: "活动回顾", back: "/activities" };
  if (path === "/points")
    return { tab: false, title: "我的积分", back: "/profile" };
  if (path === "/feedback") return { tab: false, title: "社区意见箱", back: "/" };
  if (path === "/feedback/submit")
    return { tab: false, title: "我要提意见", back: "/" };
  if (path.startsWith("/feedback/"))
    return { tab: false, title: "意见详情", back: "/feedback" };
  if (path.startsWith("/exchange/"))
    return { tab: false, title: "兑换详情", back: "/exchange" };
  if (path.startsWith("/orders/"))
    return { tab: false, title: "兑换凭证", back: "/profile?view=orders" };
  return { tab: false, title: "页面未找到", back: "/" };
}

const TEXT_MODE_KEY = "qswpoints.text-mode.v1";

export default function Shell({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const search = useSearch();
  const { reset, claimDailyCheckIn, hasCheckedInToday } = useCommunity();
  const [resetOpen, setResetOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [largeText, setLargeText] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(TEXT_MODE_KEY) === "large";
  });
  const scroll = useRef<HTMLDivElement>(null);

  const page = resolvePage(location, search);
  const isHome = location.replace(/\/+$/, "") === "";

  const toggleTextMode = () => {
    setLargeText(prev => {
      const next = !prev;
      try {
        window.localStorage.setItem(TEXT_MODE_KEY, next ? "large" : "normal");
      } catch {
        // 隐私模式下无法写入时，仅在当前会话生效。
      }
      return next;
    });
  };

  // 每天首次打开时弹出签到领积分弹窗（同一天只提示一次）。
  useEffect(() => {
    if (!hasCheckedInToday()) setCheckInOpen(true);
    // 仅在首次挂载时判断，避免路由切换重复弹出。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scroll.current?.scrollTo({ top: 0 });
  }, [location, search]);

  const signIn = () => {
    const result = claimDailyCheckIn();
    if (result.ok) setCheckInOpen(false);
  };

  const active = (path: string) =>
    path === "/"
      ? location === "/"
      : path === "/profile"
        ? location.startsWith("/profile") || location === "/points"
        : location.startsWith(path);

  return (
    <div className="app-workspace">
      <button
        type="button"
        className="stage-reset"
        onClick={() => setResetOpen(true)}
        aria-label="重置演示数据"
      >
        <RotateCcw size={15} />
        <span>重置演示数据</span>
      </button>

      <section className={`device${largeText ? " text-large" : ""}`}>
        <div className="phone-status">
          <strong>9:41</strong>
          <div>
            <Signal size={13} />
            <Wifi size={13} />
            <BatteryFull size={21} />
          </div>
        </div>

        {page.tab ? (
          <header className="mini-header">
            <Link href="/" className="mini-brand">
              <img src={assets.logo} alt="社区标志" />
              <span>清水湾社区</span>
            </Link>
            <div className="mini-header-actions">
              {isHome && (
                <Link
                  href="/profile?view=notifications"
                  className="notification-button"
                  aria-label="查看社区通知"
                >
                  <Bell size={18} />
                  <i />
                </Link>
              )}
              <button
                className="wechat-capsule"
                aria-label="更多选项"
                onClick={() => setHelpOpen(true)}
              >
                <MoreHorizontal size={20} />
                <i />
                <Circle size={16} />
              </button>
            </div>
          </header>
        ) : (
          <header className="sub-header">
            <button
              type="button"
              className="sub-back"
              aria-label="返回上一页"
              onClick={() => setLocation(page.back ?? "/")}
            >
              <ArrowLeft size={21} />
            </button>
            <h1>{page.title}</h1>
            <button
              className="wechat-capsule"
              aria-label="更多选项"
              onClick={() => setHelpOpen(true)}
            >
              <MoreHorizontal size={20} />
              <i />
              <Circle size={16} />
            </button>
          </header>
        )}

        <div ref={scroll} className="phone-content">
          {children}
        </div>

        {isHome && (
          <button
            type="button"
            className={`text-mode-toggle${largeText ? " is-large" : ""}`}
            aria-pressed={largeText}
            aria-label={largeText ? "切换为标准版" : "切换为大字版"}
            onClick={toggleTextMode}
          >
            <ALargeSmall size={20} strokeWidth={2.1} />
            <span>{largeText ? "标准版" : "大字版"}</span>
          </button>
        )}

        {page.tab && (
          <nav className="bottom-nav">
            {nav.map(({ path, short, Icon }) => (
              <Link
                key={path}
                href={path}
                className={active(path) ? "active" : ""}
              >
                <Icon size={22} strokeWidth={active(path) ? 2.1 : 1.65} />
                <span>{short}</span>
                {active(path) && <i />}
              </Link>
            ))}
          </nav>
        )}

        <div className="home-indicator" />

        <Modal
          open={checkInOpen}
          title="每日签到"
          onClose={() => setCheckInOpen(false)}
        >
          <div className="checkin-modal">
            <div className="checkin-emoji">
              <Sparkles size={52} strokeWidth={1.6} />
            </div>
            <h2>每日签到</h2>
            <p className="checkin-subtitle">
              每天登录清水湾，都能领一份积分奖励
            </p>
            <div className="checkin-reward">
              <Coins size={22} />
              +{DAILY_CHECKIN_POINTS} 积分
            </div>
            <button
              className="primary-button full-width"
              onClick={signIn}
            >
              立即签到领积分
            </button>
          </div>
        </Modal>

        <Modal
          open={resetOpen}
          title="重置演示数据"
          onClose={() => setResetOpen(false)}
        >
          <p className="body-copy">
            恢复初始 360
            积分，清除当前的报名、兑换及投票记录，回到初始状态。
          </p>
          <div className="modal-actions">
            <button
              className="secondary-button"
              onClick={() => setResetOpen(false)}
            >
              保留当前
            </button>
            <button
              className="primary-button"
              onClick={() => {
                reset();
                setResetOpen(false);
                setLocation("/");
              }}
            >
              确认重置
            </button>
          </div>
        </Modal>

        <Modal
          open={helpOpen}
          title="关于清水湾社区"
          onClose={() => setHelpOpen(false)}
        >
          <div className="notice">
            <ShieldCheck size={21} />
            <p>
              清水湾社区，让邻里相伴、共建美好家园。
            </p>
          </div>
          <p className="body-copy">
            在这里报名志愿服务、参与乐龄服务、记录邻里动态，用积分兑换社区权益，一起把社区建设得更好。
          </p>
          <p className="body-copy">
            使用指引：志愿服务报名 → 服务完成确认 → 积分查询 → 权益兑换 → 意见反馈。
          </p>
          <button
            className="primary-button full-width"
            onClick={() => setHelpOpen(false)}
          >
            我知道了
          </button>
        </Modal>
      </section>
    </div>
  );
}
