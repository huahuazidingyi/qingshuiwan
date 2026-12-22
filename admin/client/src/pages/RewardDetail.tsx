import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  CheckCircle2,
  Gift,
  MapPin,
  ShieldCheck,
  Ticket,
  ChevronRight,
} from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";
import { Modal, RewardIcon } from "@/components/community/UI";
export default function RewardDetail({ id }: { id: string }) {
  const { state, rewards, redeem } = useCommunity();
  const [, navigate] = useLocation();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const reward = rewards.find(r => r.id === id);
  if (!reward)
    return (
      <div className="page-pad">
        <div className="empty-state">
          <h3>兑换项目未找到</h3>
          <p className="muted">该权益可能已下架，返回列表看看其他好礼。</p>
        </div>
        <Link href="/exchange" className="primary-button">
          返回积分通兑
        </Link>
      </div>
    );
  const stock =
    reward.stock - state.orders.filter(o => o.rewardId === id).length;
  const affordable = state.balance >= reward.points;
  const submit = () => {
    const result = redeem(id);
    if (result.ok && result.orderId) {
      setConfirm(false);
      navigate(`/orders/${result.orderId}`);
    } else {
      setError(result.message);
    }
  };
  return (
    <div className="page-pad">
      <div className="reward-detail-image">
        {reward.image ? (
          <img src={reward.image} alt={`${reward.title}示意图`} />
        ) : (
          <RewardIcon id={reward.id} size={72} />
        )}
        <span className="image-tag">{reward.category}</span>
      </div>
      <div className="detail-summary">
        <h1 className="detail-title">{reward.title}</h1>
        <p className="provider-line">
          <MapPin size={14} />
          {reward.provider}
        </p>
        <div className="detail-price">
          <strong>
            {reward.points}
            <small>积分</small>
          </strong>
          <span>剩余 {stock} 份</span>
        </div>
      </div>
      <div className="notice compact">
        <ShieldCheck size={18} />
        <p>社区统一积分账户 · 无需现金支付</p>
      </div>
      <div className="card detail-section">
        <h2>权益介绍</h2>
        <p className="body-copy">{reward.description}</p>
        <div className="detail-row">
          <span>服务提供方</span>
          <strong>{reward.provider}</strong>
        </div>
        <div className="detail-row">
          <span>兑换方式</span>
          <strong>积分兑换，凭码使用</strong>
        </div>
      </div>
      <div className="card detail-section">
        <h2>兑换与使用规则</h2>
        <ol className="bullet-list">
          {reward.rules.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ol>
      </div>
      <div className="action-dock">
        <div>
          <span>
            可用 <strong>{state.balance}</strong> 积分
          </span>
          {!affordable && (
            <small className="error-message">
              积分不足，还差 {reward.points - state.balance} 积分
            </small>
          )}
        </div>
        <button
          className="primary-button"
          disabled={!affordable || stock <= 0}
          onClick={() => {
            setError("");
            setConfirm(true);
          }}
        >
          {stock <= 0 ? "暂时兑完" : !affordable ? "积分不足" : "立即兑换"}
        </button>
      </div>
      <Modal
        open={confirm}
        title="确认积分兑换"
        onClose={() => setConfirm(false)}
      >
        <div className="confirm-reward">
          <span>
            <RewardIcon id={reward.id} size={30} />
          </span>
          <div>
            <h3>{reward.title}</h3>
            <p>{reward.provider}</p>
          </div>
        </div>
        <div className="confirm-cost">
          <span>本次使用</span>
          <strong>
            {reward.points}
            <small>积分</small>
          </strong>
        </div>
        <div className="detail-row">
          <span>兑换后余额</span>
          <strong>{state.balance - reward.points} 积分</strong>
        </div>
        <p className="body-copy">
          确认后将从统一积分账户扣除相应积分，并生成兑换凭证。
        </p>
        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <button
            className="secondary-button"
            onClick={() => setConfirm(false)}
          >
            再看看
          </button>
          <button className="primary-button" onClick={submit}>
            确认兑换
          </button>
        </div>
      </Modal>
    </div>
  );
}
export function OrderDetail({ id }: { id: string }) {
  const { state, rewards } = useCommunity();
  const order = state.orders.find(o => o.id === id);
  const reward = rewards.find(r => r.id === order?.rewardId);
  if (!order || !reward)
    return (
      <div className="page-pad">
        <div className="empty-state">未找到此兑换记录</div>
      </div>
    );
  return (
    <div className="page-pad">
      <div className="success-block">
        <span className="success-icon">
          <CheckCircle2 size={36} />
        </span>
        <h1>兑换成功</h1>
        <p>一份善意，兑换一份美好</p>
      </div>
      <div className="ticket-card">
        <div className="ticket-top">
          <span className="tag tag-green">
            {order.status === "unused" ? "待使用" : "已使用"}
          </span>
          <Ticket size={23} />
        </div>
        <h2>{reward.title}</h2>
        <p>{reward.provider}</p>
        <div className="ticket-code">
          <span>兑换码</span>
          <strong>{order.code}</strong>
        </div>
        <div className="ticket-meta">
          <span>消耗积分</span>
          <strong>{reward.points} 积分</strong>
          <span>兑换时间</span>
          <strong>{order.date}</strong>
          <span>凭证编号</span>
          <strong>{order.id}</strong>
        </div>
      </div>
      <div className="notice">
        <ShieldCheck size={19} />
        <p>
          正式上线后，商家或社区工作人员核验兑换码后提供对应权益。当前不接入真实核销系统。
        </p>
      </div>
      <Link className="primary-button full-width" href="/exchange">
        继续兑换
        <Gift size={17} />
      </Link>
      <Link className="text-button" href="/points">
        查看积分变化
        <ChevronRight size={14} />
      </Link>
    </div>
  );
}
