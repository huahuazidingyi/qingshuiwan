import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Clock3,
  MapPin,
  Leaf,
  HeartHandshake,
  BookOpen,
  Coffee,
  Scissors,
  ShoppingBasket,
  Stethoscope,
  Users,
  X,
  Sprout,
} from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";

type Service = ReturnType<typeof useCommunity>["services"][number];
type Reward = ReturnType<typeof useCommunity>["rewards"][number];

export function PageHeader({
  title,
  subtitle,
  back,
}: {
  title: string;
  subtitle?: string;
  back?: string;
}) {
  return (
    <header className="page-heading">
      {back && (
        <Link className="back-button" href={back} aria-label="返回">
          <ArrowLeft size={21} />
        </Link>
      )}
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </header>
  );
}
export function SectionHeading({
  title,
  to,
  linkText = "查看全部",
}: {
  title: string;
  to?: string;
  linkText?: string;
}) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {to && (
        <Link href={to}>
          {linkText}
          <ChevronRight size={14} />
        </Link>
      )}
    </div>
  );
}
export function ServiceCard({ service }: { service: Service }) {
  const { state } = useCommunity();
  const record = state.serviceRecords.find(s => s.serviceId === service.id);
  const Icon =
    service.category === "环境保护"
      ? Leaf
      : service.category === "邻里关爱"
        ? HeartHandshake
        : BookOpen;
  return (
    <Link href={`/volunteer/${service.id}`} className="service-card">
      {service.image ? (
        <img
          className="service-photo"
          src={service.image}
          alt="环境志愿服务示意"
        />
      ) : (
        <div
          className={`service-photo service-art ${service.category === "邻里关爱" ? "blue-art" : ""}`}
        >
          <Icon size={33} strokeWidth={1.5} />
        </div>
      )}
      <div className="service-body">
        <div className="service-tags">
          <span className="tag tag-green">{service.category}</span>
          {record && (
            <span className="tag tag-blue">
              {record.status === "completed" ? "已完成" : "已报名"}
            </span>
          )}
        </div>
        <h3>{service.title}</h3>
        <p className="meta">
          <Clock3 size={12} />
          {service.time}
        </p>
        <div className="service-bottom">
          <span className="meta">
            <MapPin size={12} />
            {service.location}
          </span>
          <span className="points-badge">
            +{service.points}
            <small>积分</small>
          </span>
        </div>
      </div>
    </Link>
  );
}
export function RewardIcon({ id, size = 38 }: { id: string; size?: number }) {
  const Icon =
    (
      {
        coffee: Coffee,
        craft: Sprout,
        haircut: Scissors,
        vegetable: ShoppingBasket,
        reading: BookOpen,
        health: Stethoscope,
      } as Record<string, typeof Coffee>
    )[id] || Users;
  return <Icon size={size} strokeWidth={1.4} />;
}
export function RewardCard({ reward }: { reward: Reward }) {
  return (
    <Link className="reward-card" href={`/exchange/${reward.id}`}>
      <div
        className={`reward-image ${reward.category === "公共服务" ? "blue-art" : ""}`}
      >
        {reward.image ? (
          <img src={reward.image} alt={`${reward.title}示意图`} />
        ) : (
          <RewardIcon id={reward.id} />
        )}
        <span className="image-tag">{reward.category}</span>
      </div>
      <div className="reward-body">
        <h3>{reward.title}</h3>
        <p>{reward.provider}</p>
        <div className="reward-price">
          <strong>{reward.points}</strong>
          <span>积分</span>
          <ArrowUpRight size={17} />
        </div>
      </div>
    </Link>
  );
}
export function Modal({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const root = ref.current;
    root?.focus();
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !root) return;
      const buttons = root.querySelectorAll<HTMLElement>(
        'button,a[href],input,select,textarea,[tabindex="0"]'
      );
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === root)
      ) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("keydown", handler);
      previous?.focus();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-layer" onClick={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button
            className="icon-button"
            aria-label="关闭弹窗"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
