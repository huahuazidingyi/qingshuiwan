import {
  ArrowRight,
  ClipboardCheck,
  Coins,
  HandHeart,
  Mailbox,
  MessageCircle,
  Users,
} from "lucide-react";
import { useAdminCommunity } from "@/contexts/CommunityContext";
import { AdminPanel, AdminStat, AdminEmpty, StatusPill } from "../ui";
import type { AdminModuleKey } from "../AdminShell";

export default function AdminOverview({
  onJump,
  canAccess,
}: {
  onJump: (key: AdminModuleKey) => void;
  canAccess: (key: AdminModuleKey) => boolean;
}) {
  const { state, activities } = useAdminCommunity();

  const pendingNeeds = state.needs.filter(n => n.status === "待审核");
  const offlinePosts = state.posts.filter(p => p.status === "已下架");
  const pendingPosts = state.posts.filter(post => post.status === "待审核");
  const pendingComments = state.posts.flatMap(post => post.comments).filter(comment => comment.status === "待审核");
  const pendingFeedback = state.feedbacks.filter(item => item.status === "待处理");
  const pendingContent = pendingPosts.length + pendingComments.length;
  const pendingTotal = pendingNeeds.length + pendingContent + pendingFeedback.length;
  const signupCount = state.activitySignupRecords.length;

  const publishedPosts = state.posts.filter(p => p.status === "已发布").length;
  const activeNeeds = state.needs.filter(
    n => n.status === "待响应" || n.status === "处理中"
  ).length;

  const todo = [
    {
      key: "content" as AdminModuleKey,
      label: "待审核动态和评论",
      detail: `共 ${state.posts.length} 条动态 · ${offlinePosts.length} 条已下架`,
      count: pendingContent,
      Icon: ClipboardCheck,
      tone: "amber",
    },
    {
      key: "needs" as AdminModuleKey,
      label: "待审核乐龄服务需求",
      detail: `${activeNeeds} 条等待响应或处理中`,
      count: pendingNeeds.length,
      Icon: HandHeart,
      tone: "green",
    },
    {
      key: "topics" as AdminModuleKey,
      label: "待处理意见反馈",
      detail: `共 ${state.feedbacks.length} 条反馈`,
      count: pendingFeedback.length,
      Icon: Mailbox,
      tone: "rose",
    },
  ];

  const recent = [
    ...pendingNeeds.map(need => ({
      id: `need-${need.id}`,
      kind: "服务需求",
      date: need.date,
      who: need.requester,
      text: `【${need.category}】${need.title}`,
      status: need.status,
      to: "needs" as AdminModuleKey,
    })),
    ...pendingPosts.map(post => ({ id: `post-${post.id}`, kind: "邻里动态", date: post.date, who: post.author, text: post.content, status: post.status, to: "content" as AdminModuleKey })),
    ...pendingComments.map(comment => ({ id: `comment-${comment.id}`, kind: "动态评论", date: comment.date ?? "", who: comment.author, text: comment.content, status: comment.status, to: "content" as AdminModuleKey })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  return (
    <>
      <div className="admin-stat-grid">
        <AdminStat
          label="待处理事项"
          value={pendingTotal}
          hint="需要工作人员处置"
          tone="amber"
        />
        <AdminStat
          label="已发布动态"
          value={publishedPosts}
          hint={`共 ${state.posts.length} 条动态`}
          tone="green"
        />
        <AdminStat
          label="服务需求"
          value={state.needs.length}
          hint={`${activeNeeds} 条响应中`}
          tone="blue"
        />
        <AdminStat
          label="活动报名人次"
          value={signupCount}
          hint={`${activities.length} 场活动`}
          tone="rose"
        />
      </div>

      <div className="admin-two-col">
        <AdminPanel title="待办事项" desc="点击进入对应模块处理">
          <div className="admin-todo-list">
            {todo.filter(item => canAccess(item.key)).map(({ key, label, detail, count, Icon, tone }) => (
              <button
                key={key}
                type="button"
                className="admin-todo"
                onClick={() => onJump(key)}
              >
                <span className={`admin-todo-icon is-${tone}`}>
                  <Icon size={18} />
                </span>
                <div>
                  <strong>{label}</strong>
                  <small>{detail}</small>
                </div>
                {count > 0 ? (
                  <b className="admin-todo-count">{count}</b>
                ) : (
                  <span className="admin-todo-done">已清空</span>
                )}
                <ArrowRight size={15} />
              </button>
            ))}
          </div>
        </AdminPanel>

        <AdminPanel title="最新待审核" desc="按提交日期倒序展示">
          {recent.length === 0 ? (
            <AdminEmpty text="当前没有待审核内容" />
          ) : (
            <div className="admin-mini-list">
              {recent.map(item => (
                <button
                  key={item.id}
                  type="button"
                  className="admin-mini-row"
                  onClick={() => onJump(item.to)}
                >
                  <div>
                    <span className="admin-mini-kind">{item.kind}</span>
                    <strong>{item.who}</strong>
                    <p>{item.text}</p>
                  </div>
                  <StatusPill status={item.status} />
                </button>
              ))}
            </div>
          )}
        </AdminPanel>
      </div>

      <AdminPanel title="社区参与概览" desc="来自当前社区运营数据">
        <div className="admin-metric-row">
          <div>
            <MessageCircle size={18} />
            <strong>{state.posts.length}</strong>
            <span>邻里动态</span>
          </div>
          <div>
            <Mailbox size={18} />
            <strong>{state.feedbacks.length}</strong>
            <span>意见反馈</span>
          </div>
          <div>
            <HandHeart size={18} />
            <strong>{state.needs.filter(n => n.status === "已完成").length}</strong>
            <span>已完成帮扶</span>
          </div>
          <div>
            <Users size={18} />
            <strong>{signupCount}</strong>
            <span>活动报名</span>
          </div>
          <div>
            <Coins size={18} />
            <strong>{state.balance}</strong>
            <span>居民积分余额合计</span>
          </div>
        </div>
      </AdminPanel>
    </>
  );
}
