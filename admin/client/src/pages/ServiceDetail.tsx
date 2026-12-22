import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Modal } from "@/components/community/UI";
import { useCommunity } from "@/contexts/CommunityContext";

export default function ServiceDetail({ id }: { id: string }) {
  const { state, services, enroll, completeService } = useCommunity();
  const [, navigate] = useLocation();
  const [isEnrollOpen, setIsEnrollOpen] = useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const service = services.find(item => item.id === id);

  if (!service) {
    return (
      <main className="community-page detail-page">
        <section className="empty-state card">
          <AlertCircle size={34} />
          <h2>未找到这项服务</h2>
          <p className="muted">
            它可能已结束或暂时下架，返回服务列表看看其他活动吧。
          </p>
          <button
            type="button"
            className="primary-button"
            onClick={() => navigate("/volunteer")}
          >
            返回服务列表
          </button>
        </section>
      </main>
    );
  }

  const record = state.serviceRecords.find(
    item => item.serviceId === service.id
  );
  const isCompleted = record?.status === "completed";
  const isRegistered = record?.status === "registered";
  const occupied = service.enrolled + (record ? 1 : 0);
  const remaining = Math.max(0, service.capacity - occupied);
  const isFull = remaining <= 0 && !record;

  const handleEnroll = () => {
    const result = enroll(service.id);
    setFeedback(result.message);
    if (result.ok) setIsEnrollOpen(false);
  };

  const handleComplete = () => {
    const result = completeService(service.id);
    setFeedback(result.message);
    if (result.ok) setIsCompleteOpen(false);
  };

  return (
    <main className="community-page detail-page">
      <section className="detail-cover" aria-label={`${service.title}封面`}>
        {service.image ? (
          <img src={service.image} alt={`${service.title}活动照片`} />
        ) : (
          <div className="detail-cover-placeholder" aria-hidden="true">
            <Sparkles size={44} />
          </div>
        )}
        <div className="detail-cover-overlay" />
        <div className="detail-cover-content">
          <div className="service-tags">
            <span className="tag tag-green">{service.category}</span>
            {isCompleted && (
              <span className="status-pill is-complete">已完成</span>
            )}
            {isRegistered && <span className="status-pill">已报名</span>}
          </div>
          <h1 className="detail-title">{service.title}</h1>
          <span className="points-badge">完成可得 +{service.points} 积分</span>
        </div>
      </section>

      <section className="detail-summary card" aria-label="服务简介">
        <p>{service.description}</p>
        <div className="detail-grid">
          <div className="detail-row">
            <CalendarDays size={19} />
            <div>
              <span>活动时间</span>
              <strong>{service.time}</strong>
            </div>
          </div>
          <div className="detail-row">
            <MapPin size={19} />
            <div>
              <span>服务地点</span>
              <strong>{service.location}</strong>
            </div>
          </div>
          <div className="detail-row">
            <Clock3 size={19} />
            <div>
              <span>服务时长</span>
              <strong>{service.duration}</strong>
            </div>
          </div>
          <div className="detail-row">
            <Users size={19} />
            <div>
              <span>报名情况</span>
              <strong>
                剩余 {remaining} / {service.capacity} 个名额
              </strong>
            </div>
          </div>
        </div>
      </section>

      <section className="card detail-content">
        <p className="eyebrow">SERVICE NOTES</p>
        <h2 className="section-title">参与说明</h2>
        <p className="body-copy">
          请在约定时间前抵达集合地点，与现场社区工作人员确认服务安排。服务完成后，社区将进行确认并记录你的志愿服务积分。
        </p>
        <ul className="bullet-list">
          {service.requirements.map(requirement => (
            <li key={requirement}>
              <CheckCircle2 size={17} />
              {requirement}
            </li>
          ))}
        </ul>
      </section>

      <section className="notice" aria-label="积分说明">
        <ShieldCheck size={20} />
        <div>
          <strong>积分温馨提示</strong>
          <p>报名仅保留活动名额；参加活动并经社区确认后，积分才会到账。</p>
        </div>
      </section>

      {feedback && (
        <section className="success-block" aria-live="polite">
          <CheckCircle2 size={22} />
          <div>
            <strong>{isCompleted ? "服务已完成" : "操作成功"}</strong>
            <p>{feedback}</p>
          </div>
          {isCompleted && (
            <Link href="/points" className="success-link">
              查看积分 <ArrowRight size={15} />
            </Link>
          )}
          {isRegistered && !isCompleted && (
            <Link href="/profile?view=services" className="success-link">
              我的服务 <ArrowRight size={15} />
            </Link>
          )}
        </section>
      )}

      <section className="action-dock" aria-label="服务操作">
        {isCompleted ? (
          <>
            <div className="action-status">
              <CheckCircle2 size={20} />
              <div>
                <strong>本次服务已完成</strong>
                <span>积分已记录，可前往积分中心查看</span>
              </div>
            </div>
            <Link href="/points" className="primary-button">
              查看我的积分
            </Link>
          </>
        ) : isRegistered ? (
          <>
            <div className="action-status">
              <CalendarDays size={20} />
              <div>
                <strong>你已成功报名</strong>
                <span>请按时参加，完成后等待社区确认</span>
              </div>
            </div>
            <div className="action-buttons">
              <Link href="/profile?view=services" className="secondary-button">
                我的服务
              </Link>
              <button
                type="button"
                className="primary-button"
                onClick={() => setIsCompleteOpen(true)}
              >
                确认完成服务
              </button>
            </div>
          </>
        ) : isFull ? (
          <>
            <div className="action-status">
              <Users size={20} />
              <div>
                <strong>当前名额已满</strong>
                <span>可返回列表浏览其他社区服务</span>
              </div>
            </div>
            <button
              type="button"
              className="secondary-button"
              onClick={() => navigate("/volunteer")}
            >
              返回服务列表
            </button>
          </>
        ) : (
          <>
            <div className="action-status">
              <Users size={20} />
              <div>
                <strong>尚余 {remaining} 个名额</strong>
                <span>报名成功后，可在“我的服务”查看</span>
              </div>
            </div>
            <button
              type="button"
              className="primary-button"
              onClick={() => setIsEnrollOpen(true)}
            >
              立即报名
            </button>
          </>
        )}
      </section>

      <Modal
        open={isEnrollOpen}
        title="确认报名"
        onClose={() => setIsEnrollOpen(false)}
      >
        <div className="modal-copy">
          <p>
            即将报名「{service.title}」。请确认你能在 {service.time} 到达{" "}
            {service.location}。
          </p>
          <div className="notice compact-notice">
            <AlertCircle size={18} />
            <p>参加活动并经社区确认后获得积分，报名不会直接发放积分。</p>
          </div>
          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setIsEnrollOpen(false)}
            >
              暂不报名
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={handleEnroll}
            >
              确认报名
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={isCompleteOpen}
        title="完成服务确认"
        onClose={() => setIsCompleteOpen(false)}
      >
        <div className="modal-copy">
          <div className="notice compact-notice">
            <AlertCircle size={18} />
            <p>确认后将把本次服务标记为已完成，积分将发放给志愿者。</p>
          </div>
          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setIsCompleteOpen(false)}
            >
              取消
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={handleComplete}
            >
              确认完成
            </button>
          </div>
        </div>
      </Modal>
    </main>
  );
}
