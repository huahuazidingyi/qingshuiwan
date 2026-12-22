import { useState } from "react";
import { Link } from "wouter";
import { ChevronRight, Gift } from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";
import { PageHeader, RewardCard } from "@/components/community/UI";
export default function Exchange() {
  const { state, rewards } = useCommunity();
  const [filter, setFilter] = useState("全部");
  const filtered = rewards.filter(
    r => filter === "全部" || r.category === filter
  );
  return (
    <div className="page-pad">
      <div className="exchange-head">
        <PageHeader title="积分通兑" subtitle="让每一份善意，兑换身边的美好" />
        <Link href="/points" className="exchange-balance" aria-label="查看积分明细">
          <strong>{state.balance}</strong>
          <span>积分</span>
          <ChevronRight size={13} />
        </Link>
      </div>
      <div className="tabs exchange-tabs">
        {["全部", "合作商家", "公共活动", "公共服务"].map(label => (
          <button
            key={label}
            className={filter === label ? "active" : ""}
            onClick={() => setFilter(label)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="result-caption">
        为您精选 <strong>{filtered.length}</strong> 项社区权益
      </div>
      <div className="reward-grid">
        {filtered.map(r => (
          <RewardCard reward={r} key={r.id} />
        ))}
      </div>
      {!filtered.length && (
        <div className="empty-state">
          <Gift size={30} />
          <h3>没有找到相关项目</h3>
          <p>试试其他关键词或选择“全部”。</p>
        </div>
      )}
    </div>
  );
}
