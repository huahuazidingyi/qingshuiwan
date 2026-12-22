import { useState } from "react";
import { Link, useSearch } from "wouter";
import {
  UserRound,
  ChevronRight,
  HeartHandshake,
  HandHeart,
  MessageCircle,
  Gift,
  Mailbox,
  ArrowRight,
  Ticket,
  Leaf,
} from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";
import { ServiceCard, RewardIcon } from "@/components/community/UI";
export default function Profile() {
  const { state, services, rewards } = useCommunity();
  const query = useSearch();
  const view = new URLSearchParams(query).get("view") || "overview";
  const [orderFilter, setOrderFilter] = useState<
    "全部" | "已使用" | "未使用"
  >("全部");
  const filteredOrders = state.orders.filter(order => {
    if (orderFilter === "已使用") return order.status === "used";
    if (orderFilter === "未使用") return order.status === "unused";
    return true;
  });
  return (
    <div className="page-pad">
      {view === "overview" && (
        <>
          <div className="profile-card">
            <div className="avatar">
              <UserRound size={36} strokeWidth={1.5} />
            </div>
            <div>
              <h1>林晓</h1>
              <p>清水湾社区 · 已认证居民</p>
              <span className="resident-badge">
                <Leaf size={12} />
                社区志愿者
              </span>
            </div>
          </div>
          <div className="profile-stats">
            <Link href="/points">
              <strong>{state.balance}</strong>
              <span>可用积分</span>
            </Link>
            <Link href="/profile?view=services">
              <strong>
                {
                  state.serviceRecords.filter(r => r.status === "completed")
                    .length
                }
              </strong>
              <span>已完成服务</span>
            </Link>
            <Link href="/profile?view=orders">
              <strong>{state.orders.length}</strong>
              <span>兑换权益</span>
            </Link>
          </div>
        </>
      )}
      {view === "overview" && (
        <>
          <div className="profile-menu">
            <Link href="/points">
              <span className="menu-icon mint">
                <Gift size={19} />
              </span>
              <div>
                <strong>我的积分账户</strong>
                <small>统一账户，查看收支明细</small>
              </div>
              <ChevronRight size={17} />
            </Link>
            <Link href="/profile?view=orders">
              <span className="menu-icon sky">
                <Ticket size={19} />
              </span>
              <div>
                <strong>我的兑换凭证</strong>
                <small>查看权益与兑换码</small>
              </div>
              <ChevronRight size={17} />
            </Link>
            <Link href="/profile?view=services">
              <span className="menu-icon mint">
                <HeartHandshake size={19} />
              </span>
              <div>
                <strong>我的志愿服务</strong>
                <small>查看已报名与完成记录</small>
              </div>
              <ChevronRight size={17} />
            </Link>
            <Link href="/profile?view=feedback">
              <span className="menu-icon sky">
                <Mailbox size={19} />
              </span>
              <div>
                <strong>我的意见反馈</strong>
                <small>查看我提交的意见与社区回复</small>
              </div>
              <ChevronRight size={17} />
            </Link>
            <Link href="/profile?view=my-needs">
              <span className="menu-icon sky">
                <HandHeart size={19} />
              </span>
              <div>
                <strong>我的服务需求</strong>
                <small>查看我发布的需求与处理状态</small>
              </div>
              <ChevronRight size={17} />
            </Link>
            <Link href="/profile?view=my-posts">
              <span className="menu-icon mint">
                <MessageCircle size={19} />
              </span>
              <div>
                <strong>我的邻里动态</strong>
                <small>查看我发布的动态与评论</small>
              </div>
              <ChevronRight size={17} />
            </Link>
          </div>
        </>
      )}
      {view === "services" && (
        <>
          <div className="section-head">
            <h2>我的志愿服务</h2>
            <span className="muted">{state.serviceRecords.length} 条记录</span>
          </div>
          {state.serviceRecords.map(record => {
            const service = services.find(s => s.id === record.serviceId);
            return service ? (
              <div key={record.serviceId}>
                <ServiceCard service={service} />
                <p className="record-caption">
                  {record.status === "completed"
                    ? "已完成 · 已获积分"
                    : "待参与 · 完成后获积分"}
                  <span>{record.date}</span>
                </p>
              </div>
            ) : null;
          })}
          {!state.serviceRecords.length && (
            <Empty
              title="还没有报名志愿服务"
              text="从身边的小事开始，为社区添一份美好。"
              href="/volunteer"
              label="寻找志愿服务"
            />
          )}
        </>
      )}
      {view === "orders" && (
        <>
          <div className="tabs">
            {(["全部", "已使用", "未使用"] as const).map(label => (
              <button
                key={label}
                className={orderFilter === label ? "active" : ""}
                onClick={() => setOrderFilter(label)}
              >
                {label}
              </button>
            ))}
          </div>
          {filteredOrders.map(order => {
            const reward = rewards.find(r => r.id === order.rewardId);
            return reward ? (
              <div key={order.id} className="order-list-card is-static">
                <span className="order-icon">
                  <RewardIcon id={reward.id} size={26} />
                </span>
                <div>
                  <h3>{reward.title}</h3>
                  <p>{reward.provider}</p>
                  <small>兑换时间：{order.date}</small>
                  <small>兑换码：{order.code}</small>
                  <small>凭证编号：{order.id}</small>
                  <span className="tag tag-green">
                    {order.status === "unused" ? "待使用" : "已使用"} ·{" "}
                    {reward.points}积分
                  </span>
                </div>
              </div>
            ) : null;
          })}
          {!filteredOrders.length && (
            <div className="empty-state">
              <Ticket size={35} />
              <h3>暂无{orderFilter === "全部" ? "" : orderFilter}兑换记录</h3>
              <p>您的积分可兑换商家好礼、公共活动与社区服务。</p>
              <Link href="/exchange" className="secondary-button">
                去积分通兑
                <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </>
      )}
      {view === "feedback" && (
        <>
          <div className="section-head">
            <h2>我的意见反馈</h2>
            <span className="muted">
              {state.feedbacks.filter(f => !f.anonymous).length} 条已提交意见
            </span>
          </div>
          {state.feedbacks
            .filter(f => !f.anonymous)
            .map(item => (
              <Link
                key={item.id}
                href={`/feedback/${item.id}`}
                className="topic-card"
              >
                <div className="topic-tags">
                  <span className="tag tag-blue">{item.category}</span>
                  <span className="tag tag-green">{item.status}</span>
                </div>
                <h2>{item.title}</h2>
                <p>{item.content}</p>
                <div className="topic-footer">
                  <span>{item.date}</span>
                  <strong>
                    查看回复
                    <ArrowRight size={14} />
                  </strong>
                </div>
              </Link>
            ))}
          {!state.feedbacks.filter(f => !f.anonymous).length && (
            <Empty
              title="还没有提交意见"
              text="把您的好建议投入社区意见箱。"
              href="/feedback/submit"
              label="我要提意见"
            />
          )}
        </>
      )}
      {view === "my-needs" && (
        <>
          {state.needs.filter(n => n.requester === "林晓").length ? (
            state.needs
              .filter(n => n.requester === "林晓")
              .map(need => (
                <div className="my-content-card card" key={need.id}>
                  <div className="my-content-head">
                    <span className="tag tag-green">{need.category}</span>
                    <span className="status-pill is-processing">{need.status}</span>
                  </div>
                  <h3>{need.title}</h3>
                  <p className="muted">{need.description}</p>
                  <div className="my-content-foot">
                    <span>发布于 {need.date}</span>
                    <strong>+{need.points} 积分</strong>
                  </div>
                </div>
              ))
          ) : (
            <Empty
              title="还没有发布服务需求"
              text="有需要时，可在乐龄服务页发布，邻里来搭把手。"
              href="/care"
              label="去发布需求"
            />
          )}
        </>
      )}
      {view === "my-posts" && (
        <>
          {state.posts.filter(p => p.author === "林晓").length ? (
            state.posts
              .filter(p => p.author === "林晓")
              .map(post => (
                <div className="my-content-card card" key={post.id}>
                  <div className="my-content-head">
                    <span className="tag tag-blue">邻里动态</span>
                    <span
                      className={`status-pill ${
                        post.status === "已发布" ? "is-complete" : "is-pending"
                      }`}
                    >
                      {post.status}
                    </span>
                  </div>
                  <p className="my-content-text">{post.content}</p>
                  <div className="my-content-foot">
                    <span>{post.date}</span>
                    <span>{post.comments.length} 条评论</span>
                  </div>
                </div>
              ))
          ) : (
            <Empty
              title="还没有发布邻里动态"
              text="分享身边的小美好，让邻里更靠近。"
              href="/neighborhood"
              label="去发布动态"
            />
          )}
        </>
      )}
      {view === "notifications" && (
        <>
          <div className="notification-card">
            <span className="tag tag-green">积分通兑</span>
            <h3>社区积分，让志愿付出更有回响</h3>
            <p>
              志愿服务完成并经确认后获得积分。合作商家、公共活动与公共服务统一使用社区积分。
            </p>
            <small>2026.10.21 · 社区公告</small>
          </div>
          <div className="notification-card">
            <span className="tag tag-blue">温馨提醒</span>
            <h3>参加服务前，请留意活动安排</h3>
            <p>
              查看服务地点与报名条件，按时参与。服务完成后经确认，积分将发放到您的账户。
            </p>
            <small>2026.10.21 · 社区公告</small>
          </div>
        </>
      )}
    </div>
  );
}
function Empty({
  title,
  text,
  href,
  label,
}: {
  title: string;
  text: string;
  href: string;
  label: string;
}) {
  return (
    <div className="empty-state">
      <HeartHandshake size={35} />
      <h3>{title}</h3>
      <p>{text}</p>
      <Link href={href} className="secondary-button">
        {label}
        <ArrowRight size={15} />
      </Link>
    </div>
  );
}
