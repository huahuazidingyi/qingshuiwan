import { useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  Users,
  MessageSquareText,
  Clock3,
  CheckCircle2,
  Check,
  Vote,
  ShieldCheck,
} from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";
import { Modal } from "@/components/community/UI";
export default function Discussion() {
  const { state, topics } = useCommunity();
  const [filter, setFilter] = useState("全部议题");
  const filtered = topics.filter(
    t => filter === "全部议题" || state.votes.some(v => v.topicId === t.id)
  );
  return (
    <div className="page-pad">
      <div className="discussion-banner">
        <span className="eyebrow">共商 · 共建 · 共享</span>
        <h2>
          你的声音，
          <br />
          让社区变得更好。
        </h2>
        <MessageSquareText size={65} strokeWidth={1.25} />
      </div>
      <div className="tabs">
        {["全部议题", "我参与的"].map(t => (
          <button
            key={t}
            className={filter === t ? "active" : ""}
            onClick={() => setFilter(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {filtered.map(topic => {
        const voted = state.votes.some(v => v.topicId === topic.id);
        return (
          <Link
            key={topic.id}
            href={`/discussion/${topic.id}`}
            className="topic-card"
          >
            <div className="topic-tags">
              <span className="tag tag-blue">{topic.tag}</span>
              <span className={`tag ${voted ? "tag-green" : "tag-neutral"}`}>
                {voted ? "已参与" : "进行中"}
              </span>
            </div>
            <h2>{topic.title}</h2>
            <p>{topic.description}</p>
            <div className="topic-meta">
              <span>
                <Users size={14} />
                {topic.participants + (voted ? 1 : 0)} 人参与
              </span>
              <span>{topic.multiple ? "多选 · 最多2项" : "单选"}</span>
            </div>
            <div className="topic-footer">
              <span>
                <Clock3 size={13} />
                {topic.deadline} 截止
              </span>
              <strong>
                {voted ? "查看结果" : "参与投票"}
                <ArrowRight size={14} />
              </strong>
            </div>
          </Link>
        );
      })}
      {!filtered.length && (
        <div className="empty-state">
          <Vote size={32} />
          <h3>还没有参与议题</h3>
          <p>选择“全部议题”，为社区提一份好建议。</p>
        </div>
      )}
      <p className="page-disclaimer">议题与投票结果为演示数据</p>
    </div>
  );
}
export function TopicDetail({ id }: { id: string }) {
  const { state, topics, castVote } = useCommunity();
  const topic = topics.find(t => t.id === id);
  const record = state.votes.find(v => v.topicId === id);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  if (!topic)
    return (
      <div className="page-pad">
        <div className="empty-state">
          <h3>未找到议题</h3>
          <p className="muted">该议题可能已结束，返回列表看看其他议题。</p>
        </div>
      </div>
    );
  const toggle = (optionId: string) => {
    setError("");
    if (!topic.multiple) {
      setSelected([optionId]);
      return;
    }
    if (selected.includes(optionId)) {
      setSelected(selected.filter(o => o !== optionId));
      return;
    }
    if (selected.length >= 2) {
      setError("本议题最多选择 2 项");
      return;
    }
    setSelected([...selected, optionId]);
  };
  const submit = () => {
    const result = castVote(id, selected);
    if (result.ok) {
      setConfirm(false);
      setError("");
    } else {
      setError(result.message);
    }
  };
  const participantCount = topic.participants + (record ? 1 : 0);
  const totalChoices =
    topic.options.reduce((sum, o) => sum + o.votes, 0) +
    (record ? record.optionIds.length : 0);
  return (
    <div className="page-pad">
      <div className="topic-detail-header">
        <div className="topic-tags">
          <span className="tag tag-blue">{topic.tag}</span>
          <span className="tag tag-green">
            {record ? "已参与" : "征集意见中"}
          </span>
        </div>
        <h1>{topic.title}</h1>
        <p className="meta">
          <Clock3 size={14} />
          {topic.deadline} 截止<span>·</span>
          <Users size={14} />
          {participantCount} 人参与
        </p>
      </div>
      <div className="card detail-section">
        <h2>议题说明</h2>
        <p className="body-copy">{topic.description}</p>
        <p className="body-copy">
          本次意见征集由社区发起，欢迎居民结合日常生活需求参与。投票用于收集意见，最终实施方案由社区综合评估后确定。
        </p>
      </div>
      {record ? (
        <>
          <div className="vote-success">
            <CheckCircle2 size={20} />
            <strong>投票成功，感谢您的参与</strong>
          </div>
          <div className="section-head">
            <h2>居民意见 · 演示结果</h2>
            <span className="muted">{participantCount} 人参与</span>
          </div>
          <div className="results-list">
            {topic.options.map(option => {
              const mine = record.optionIds.includes(option.id);
              const count = option.votes + (mine ? 1 : 0);
              const percent = Math.round(
                (count / (topic.multiple ? participantCount : totalChoices)) *
                  100
              );
              return (
                <div
                  className={`result-option ${mine ? "mine" : ""}`}
                  key={option.id}
                >
                  <div>
                    <strong>
                      {option.label}
                      {mine && <small>我的选择</small>}
                    </strong>
                    <span>{percent}%</span>
                  </div>
                  <div className="result-track">
                    <span style={{ width: `${Math.min(percent, 100)}%` }} />
                  </div>
                  <p>{count} 票</p>
                </div>
              );
            })}
          </div>
          <p className="muted">
            {topic.multiple
              ? "多选题的比例按参与人数计算，各选项比例之和可超过100%。"
              : "每位演示居民仅可提交一次，结果包含本次选择。"}
          </p>
          <Link href="/discussion" className="primary-button full-width">
            查看其他议题
            <ArrowRight size={16} />
          </Link>
        </>
      ) : (
        <>
          <div className="section-head">
            <h2>请选择您的意见</h2>
            <span className="tag tag-neutral">
              {topic.multiple ? "多选 · 最多2项" : "单选 · 选择1项"}
            </span>
          </div>
          <div
            className="vote-options"
            role={topic.multiple ? "group" : "radiogroup"}
            aria-label="议题投票选项"
          >
            {topic.options.map(option => (
              <button
                className={`vote-option ${selected.includes(option.id) ? "selected" : ""}`}
                key={option.id}
                role={topic.multiple ? "checkbox" : "radio"}
                aria-checked={selected.includes(option.id)}
                onClick={() => toggle(option.id)}
              >
                <span className={topic.multiple ? "checkbox" : "radio"}>
                  {selected.includes(option.id) && <Check size={13} />}
                </span>
                <strong>{option.label}</strong>
              </button>
            ))}
          </div>
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
          <div className="notice">
            <ShieldCheck size={18} />
            <p>
              本页仅模拟投票，不提交至社区系统。投票不获得或消耗积分，提交后不可重复投票。
            </p>
          </div>
          <div className="action-dock">
            <span>已选择 {selected.length} 项</span>
            <button
              className="primary-button"
              disabled={!selected.length}
              onClick={() => setConfirm(true)}
            >
              提交投票
            </button>
          </div>
        </>
      )}
      <Modal
        open={confirm}
        title="确认提交意见"
        onClose={() => setConfirm(false)}
      >
        <p className="body-copy">
          您的选择将计入本浏览器的演示投票结果，提交后不可再次投票。
        </p>
        <div className="chosen-options">
          {topic.options
            .filter(o => selected.includes(o.id))
            .map(o => (
              <p key={o.id}>
                <CheckCircle2 size={17} />
                {o.label}
              </p>
            ))}
        </div>
        {error && (
          <p role="alert" className="error-message">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <button
            className="secondary-button"
            onClick={() => setConfirm(false)}
          >
            重新选择
          </button>
          <button className="primary-button" onClick={submit}>
            确认投票
          </button>
        </div>
      </Modal>
    </div>
  );
}
