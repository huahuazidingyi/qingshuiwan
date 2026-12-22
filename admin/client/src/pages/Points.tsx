import { useState } from "react";
import { ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";

export default function Points() {
  const { state } = useCommunity();
  const [filter, setFilter] = useState("全部");
  const rows = [...state.transactions]
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter(
      t =>
        filter === "全部" ||
        (filter === "获得积分" ? t.amount > 0 : t.amount < 0)
    );
  return (
    <div className="page-pad">
      <div className="account-card">
        <span>可用积分</span>
        <strong>
          {state.balance.toLocaleString()}
          <small>积分</small>
        </strong>
        <div>
          <span>
            累计获得<b>{state.totalEarned}</b>
          </span>
          <i />
          <span>
            累计使用<b>{state.totalSpent}</b>
          </span>
        </div>
      </div>
      <div className="section-head">
        <h2>积分明细</h2>
        <span className="muted">全部时间</span>
      </div>
      <div className="tabs">
        {["全部", "获得积分", "使用积分"].map(label => (
          <button
            key={label}
            className={filter === label ? "active" : ""}
            onClick={() => setFilter(label)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="transaction-list">
        {rows.map(t => (
          <div className="transaction-row" key={t.id}>
            <span className={`transaction-icon ${t.amount < 0 ? "spend" : ""}`}>
              {t.amount > 0 ? (
                <ArrowDownLeft size={20} />
              ) : (
                <ArrowUpRight size={20} />
              )}
            </span>
            <div>
              <h3>{t.title}</h3>
              <p>{t.date}</p>
            </div>
            <strong className={t.amount > 0 ? "earned" : ""}>
              {t.amount > 0 ? "+" : ""}
              {t.amount}
            </strong>
          </div>
        ))}
        {rows.length === 0 && (
          <div className="empty-state">暂无此类积分记录</div>
        )}
      </div>
      <div className="rules-card">
        <h3>积分如何获得与使用？</h3>
        <p>
          报名志愿服务并完成活动，经社区确认后获得积分。兑换商家权益、公共活动名额或公共服务时扣除相应积分。
        </p>
      </div>
    </div>
  );
}
