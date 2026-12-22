import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Inbox,
  Mailbox,
  MessageSquareText,
  PenLine,
  Send,
  UserRound,
} from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";
import type {
  CommunityFeedback,
  FeedbackCategory,
  FeedbackStatus,
} from "@/contexts/CommunityContext";

const CATEGORIES: FeedbackCategory[] = [
  "环境卫生",
  "设施维护",
  "社区服务",
  "邻里互助",
  "其他建议",
];

const STATUS_TABS = ["全部", "待处理", "处理中", "已回复"] as const;
type StatusTab = (typeof STATUS_TABS)[number];

const statusTag: Record<FeedbackStatus, string> = {
  待处理: "tag-neutral",
  处理中: "tag-blue",
  已回复: "tag-green",
  已归档: "tag-neutral",
};

function StatusTag({ status }: { status: FeedbackStatus }) {
  return <span className={`tag ${statusTag[status]}`}>{status}</span>;
}

/** 意见箱列表（一级页） */
export default function Feedback() {
  const { state } = useCommunity();
  const [tab, setTab] = useState<StatusTab>("全部");
  const list = state.feedbacks.filter(
    item => tab === "全部" || item.status === tab
  );

  return (
    <div className="page-pad feedback-page">
      <div className="feedback-banner">
        <span className="eyebrow">您的声音 · 社区来回应</span>
        <h2>
          社区意见箱
          <br />
          有话好好说，我们认真听。
        </h2>
        <Mailbox size={62} strokeWidth={1.2} />
        <p>写下的每条意见都会被登记，社区将逐条回复处理结果。</p>
      </div>

      <div className="tabs">
        {STATUS_TABS.map(t => (
          <button
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {list.map(item => (
        <Link
          key={item.id}
          href={`/feedback/${item.id}`}
          className="feedback-card"
        >
          <div className="feedback-card-top">
            <span className="tag tag-blue">{item.category}</span>
            <StatusTag status={item.status} />
          </div>
          <h3>{item.title}</h3>
          <p>{item.content}</p>
          {item.reply && (
            <div className="feedback-reply-preview">
              <MessageSquareText size={13} />
              社区已回复：{item.reply}
            </div>
          )}
          <div className="feedback-card-footer">
            <span>
              <UserRound size={13} />
              {item.anonymous ? "匿名居民" : item.author}
            </span>
            <span>
              <Clock3 size={13} />
              {item.date}
            </span>
            <strong>
              查看详情
              <ChevronRight size={13} />
            </strong>
          </div>
        </Link>
      ))}

      {!list.length && (
        <div className="empty-state">
          <Inbox size={34} />
          <h3>这里还没有意见</h3>
          <p>点击下方按钮，把您的想法投进意见箱。</p>
        </div>
      )}

      <Link href="/feedback/submit" className="feedback-fab">
        <PenLine size={20} />
        我要提意见
      </Link>
    </div>
  );
}

/** 提交意见（二级页） */
export function FeedbackSubmit() {
  const { submitFeedback } = useCommunity();
  const [, navigate] = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({
    category: "环境卫生" as FeedbackCategory,
    title: "",
    content: "",
  });

  const submit = () => {
    const result = submitFeedback({
      ...form,
      contact: "",
      anonymous: false,
    });
    if (result.ok) {
      setError(null);
      setDone(true);
    } else {
      setError(result.message);
    }
  };

  if (done) {
    return (
      <main className="community-page publish-page">
        <div className="publish-done">
          <span className="done-icon">
            <CheckCircle2 size={28} />
          </span>
          <h2>意见已投入意见箱</h2>
          <p>
            感谢您的反馈，社区工作人员会逐条查看并回复，
            <br />
            处理结果可在意见箱中查看。
          </p>
          <div className="done-actions">
            <button
              type="button"
              className="primary-button full-width"
              onClick={() => navigate("/feedback")}
            >
              返回意见箱
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="community-page publish-page">
      <section className="publish-intro">
        <span className="intro-icon">
          <Mailbox size={19} />
        </span>
        <div>
          <h2>把您的想法告诉我们</h2>
          <p>无论是环境、设施还是服务建议，都欢迎写下来，社区会认真对待。</p>
        </div>
      </section>

      <div className="publish-form">
        <div className="form-stack">
          <label className="form-field">
            <span>
              意见分类<em>*</em>
            </span>
            <select
              value={form.category}
              onChange={e =>
                setForm(prev => ({
                  ...prev,
                  category: e.target.value as FeedbackCategory,
                }))
              }
            >
              {CATEGORIES.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>
              意见标题<em>*</em>
            </span>
            <input
              value={form.title}
              maxLength={40}
              placeholder="一句话说清您的建议"
              onChange={e =>
                setForm(prev => ({ ...prev, title: e.target.value }))
              }
            />
            <span className="counter-row">{form.title.length}/40</span>
          </label>

          <label className="form-field">
            <span>
              意见内容<em>*</em>
            </span>
            <textarea
              value={form.content}
              maxLength={500}
              rows={5}
              placeholder="请详细描述您的意见或建议，方便社区了解和处理"
              onChange={e =>
                setForm(prev => ({ ...prev, content: e.target.value }))
              }
            />
            <span className="counter-row">{form.content.length}/500</span>
          </label>

          {error && (
            <div className="error-message">
              <AlertCircle size={16} />
              <p>{error}</p>
            </div>
          )}

          <div className="publish-submit">
            <button
              type="button"
              className="primary-button full-width"
              onClick={submit}
            >
              <Send size={16} style={{ marginRight: 6 }} />
              投入意见箱
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

/** 意见详情（三级页）：展示意见与社区回复 */
export function FeedbackDetail({ id }: { id: string }) {
  const { state } = useCommunity();
  const item: CommunityFeedback | undefined = state.feedbacks.find(
    f => f.id === id
  );

  if (!item) {
    return (
      <div className="page-pad">
        <div className="empty-state">
          <h3>未找到该意见</h3>
          <p className="muted">这条意见可能已被删除，返回意见箱看看吧。</p>
          <Link href="/feedback" className="primary-button">
            返回意见箱
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-pad feedback-detail">
      <div className="feedback-detail-head">
        <div className="topic-tags">
          <span className="tag tag-blue">{item.category}</span>
          <StatusTag status={item.status} />
        </div>
        <h1>{item.title}</h1>
        <p className="meta">
          <UserRound size={14} />
          {item.anonymous ? "匿名居民" : item.author}
          <span>·</span>
          <Clock3 size={14} />
          {item.date}
        </p>
      </div>

      <div className="card detail-section">
        <h2>意见内容</h2>
        <p className="body-copy">{item.content}</p>
        {item.contact && (
          <p className="body-copy muted">联系方式：{item.contact}</p>
        )}
      </div>

      <div className="card detail-section feedback-reply-card">
        <h2>
          <MessageSquareText size={16} style={{ marginRight: 6 }} />
          社区回复
        </h2>
        {item.reply ? (
          <p className="body-copy">{item.reply}</p>
        ) : (
          <p className="body-copy muted">
            {item.status === "待处理"
              ? "工作人员尚未回复，请稍后再来查看。"
              : "工作人员正在处理您的意见，请耐心等待。"}
          </p>
        )}
        <div className="feedback-status-line">
          <span className={`dot ${item.reply ? "done" : ""}`} />
          已登记
          <span className="line" />
          <span className={`dot ${item.status !== "待处理" ? "done" : ""}`} />
          处理中
          <span className="line" />
          <span className={`dot ${item.status === "已回复" ? "done" : ""}`} />
          已回复
        </div>
      </div>

    </div>
  );
}
