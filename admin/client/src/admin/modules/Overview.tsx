import {
  ArrowRight,
  CalendarHeart,
  ClipboardCheck,
  Coins,
  HandHeart,
  Mailbox,
  MessageCircle,
  Users,
} from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";
import { AdminPanel, AdminStat, AdminEmpty, StatusPill } from "../ui";
import type { AdminModuleKey } from "../AdminShell";

export default function AdminOverview({
  onJump,
}: {
  onJump: (key: AdminModuleKey) => void;
}) {
  const { state, activities } = useCommunity();

  const pendingNeeds = state.needs.filter(n => n.status === "待审核");
  const offlinePosts = state.posts.filter(p => p.status === "已下架");
  const pendingTotal = pendingNeeds.length;

  const publishedPosts = state.posts.filter(p => p.status === "已发布").length;
  const activeNeeds = state.needs.filter(
    n => n.status === "待响应" || n.status === "处理中"
  ).length;

  const todo = [
    {
      key: "content" as AdminModuleKey,
      label: "邻里动态管理",
      detail: `共 ${state.posts.length} 条动态 · ${offlinePosts.length} 条已下架`,
      count: 0,
      Icon: ClipboardCheck,
      tone: "amber",
    },
    {
      key: "needs" as AdminModuleKey,
      label: "待审核乐龄服务需求",
      detail: `${activeNeeds} 条正在响应中`,
      count: pendingNeeds.length,
      Icon: HandHeart,
      tone: "green",
    },
    {
      key: "activities" as AdminModuleKey,
      label: "社区活动",
      detail: `${activities.length} 个活动 · ${state.activitySignups.length} 人次报名`,
      count: state.activitySignups.length,
      Icon: CalendarHeart,
      tone: "rose",
    },
  ];

  const recent = [
    ...pendingNeeds.map(need => ({
      id: `need-${need.id}`,
      kind: "服务需求",
      who: need.requester,
      text: `【${need.category}】${need.title}`,
      status: need.status,
      to: "needs" as AdminModuleKey,
    })),
  ].slice(0, 6);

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
          value={state.activitySignups.length}
          hint={`${activities.length} 场活动`}
          tone="rose"
        />
      </div>

      <div className="admin-two-col">
        <AdminPanel title="待办事项" desc="点击进入对应模块处理">
          <div className="admin-todo-list">
            {todo.map(({ key, label, detail, count, Icon, tone }) => (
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

        <AdminPanel title="最新待审核" desc="按提交时间排列">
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

      <AdminPanel title="社区参与概览" desc="原型演示数据，非真实统计">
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
            <strong>{state.activitySignups.length}</strong>
            <span>活动报名</span>
          </div>
          <div>
            <Coins size={18} />
            <strong>{state.balance}</strong>
            <span>演示账户余额</span>
          </div>
        </div>
      </AdminPanel>
    </>
  );
}
