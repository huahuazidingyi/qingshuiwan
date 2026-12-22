import { useState } from "react";
import { CheckCircle2, Clock, MapPin, XCircle } from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";
import type { NeedStatus } from "@/contexts/CommunityContext";
import {
  AdminEmpty,
  AdminFlash,
  AdminPanel,
  FilterTabs,
  StatusPill,
} from "../ui";

const FILTERS = ["全部", "待审核", "待响应", "处理中", "已完成", "已驳回"] as const;
type Filter = (typeof FILTERS)[number];

const NEXT_ON_APPROVE: NeedStatus = "待响应";

export default function NeedsAdmin({
  flash,
  setFlash,
}: {
  flash: { ok: boolean; text: string } | null;
  setFlash: (value: { ok: boolean; text: string } | null) => void;
}) {
  const { state, review } = useCommunity();
  const [filter, setFilter] = useState<Filter>("待审核");

  const visible =
    filter === "全部"
      ? state.needs
      : state.needs.filter(need => need.status === filter);

  const act = (id: string, next: NeedStatus) => {
    const result = review("need", id, next);
    setFlash({ ok: result.ok, text: result.message });
  };

  return (
    <AdminPanel
      title="服务需求管理"
      desc="审核通过后转为「待响应」，由志愿者接单；已完成的帮扶自动结算积分"
      action={<FilterTabs options={FILTERS} value={filter} onChange={setFilter} />}
    >
      <AdminFlash flash={flash} />

      {visible.length === 0 ? (
        <AdminEmpty text="该状态下没有服务需求" />
      ) : (
        <div className="admin-rows">
          {visible.map(need => (
            <article className="admin-row" key={need.id}>
              <div className="admin-row-body">
                <div className="admin-row-meta">
                  <span className="admin-kind">{need.category}</span>
                  <strong>{need.requester}</strong>
                  <StatusPill status={need.status} />
                  <span className="admin-points">{need.points} 积分</span>
                </div>
                <h3 className="admin-row-title">{need.title}</h3>
                <p className="admin-row-text">{need.description}</p>
                <div className="admin-row-facts">
                  <span>
                    <Clock size={13} />
                    期望时间：{need.expectTime}
                  </span>
                  <span>
                    <MapPin size={13} />
                    提交日期：{need.date}
                  </span>
                  {need.responder && <span>响应人：{need.responder}</span>}
                </div>
              </div>

              <div className="admin-row-actions">
                {need.status === "待审核" && (
                  <>
                    <button
                      type="button"
                      className="admin-btn is-primary"
                      onClick={() => act(need.id, NEXT_ON_APPROVE)}
                    >
                      <CheckCircle2 size={14} />
                      审核通过
                    </button>
                    <button
                      type="button"
                      className="admin-btn is-danger"
                      onClick={() => act(need.id, "已驳回")}
                    >
                      <XCircle size={14} />
                      驳回
                    </button>
                  </>
                )}
                {need.status === "已驳回" && (
                  <button
                    type="button"
                    className="admin-btn is-ghost"
                    onClick={() => act(need.id, NEXT_ON_APPROVE)}
                  >
                    恢复发布
                  </button>
                )}
                {(need.status === "待响应" || need.status === "处理中") && (
                  <button
                    type="button"
                    className="admin-btn is-ghost"
                    onClick={() => act(need.id, "已下架")}
                  >
                    下架需求
                  </button>
                )}
                {need.status === "已完成" && (
                  <span className="admin-row-done">已完成并结算</span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </AdminPanel>
  );
}
