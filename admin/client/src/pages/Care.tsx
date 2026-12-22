import { useState } from "react";
import { Link } from "wouter";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock3,
  HandHeart,
  Plus,
  Wrench,
} from "lucide-react";
import { Modal, PageHeader } from "@/components/community/UI";
import { useCommunity } from "@/contexts/CommunityContext";
import type { NeedCategory } from "@/contexts/CommunityContext";

const categories: (NeedCategory | "全部")[] = [
  "全部",
  "助餐",
  "助医",
  "家电维修",
  "其他帮扶",
];

const statusLabel: Record<string, string> = {
  待审核: "待审核",
  待响应: "待响应",
  处理中: "处理中",
  已完成: "已完成",
  已驳回: "已驳回",
  已下架: "已下架",
};

export default function Care() {
  const { state, respondNeed, completeNeed } = useCommunity();
  const [activeCategory, setActiveCategory] =
    useState<(typeof categories)[number]>("全部");
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [respondFor, setRespondFor] = useState<string | null>(null);
  const [completeFor, setCompleteFor] = useState<string | null>(null);
  const [completeNote, setCompleteNote] = useState("");
  const [completeImage, setCompleteImage] = useState<string | undefined>();
  const [completeError, setCompleteError] = useState<string | null>(null);

  const respondTarget = state.needs.find(need => need.id === respondFor);
  const completeTarget = state.needs.find(need => need.id === completeFor);

  // 公开列表：未驳回、未下架、非本人待审核的需求
  const visibleNeeds = state.needs.filter(need => {
    if (need.status === "已驳回" || need.status === "已下架") return false;
    if (need.status === "待审核" && need.requester !== "林晓") return false;
    return activeCategory === "全部" || need.category === activeCategory;
  });

  const confirmRespond = () => {
    if (!respondFor) return;
    const result = respondNeed(respondFor);
    setFlash({ ok: result.ok, text: result.message });
    if (result.ok) setRespondFor(null);
  };

  const openComplete = (id: string) => {
    setCompleteNote("");
    setCompleteImage(undefined);
    setCompleteError(null);
    setCompleteFor(id);
  };

  const closeComplete = () => {
    setCompleteFor(null);
    setCompleteNote("");
    setCompleteImage(undefined);
    setCompleteError(null);
  };

  const readCompleteImage = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setCompleteError("请选择图片文件。");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCompleteImage(String(reader.result || ""));
      setCompleteError(null);
    };
    reader.readAsDataURL(file);
  };

  const confirmComplete = () => {
    if (!completeFor) return;
    const result = completeNeed(completeFor, completeImage, completeNote);
    setFlash({ ok: result.ok, text: result.message });
    if (result.ok) closeComplete();
  };

  return (
    <main className="community-page care-page">
      <PageHeader
        title="乐龄服务"
        subtitle="助餐助医、家电维修，邻里互助在身边"
      />

      {flash && (
        <section
          className={flash.ok ? "success-block" : "error-message"}
          aria-live="polite"
        >
          <CheckCircle2 size={18} />
          <p>{flash.text}</p>
        </section>
      )}

      <div className="tabs" aria-label="需求分类筛选">
        {categories.map(category => (
          <button
            type="button"
            key={category}
            className={activeCategory === category ? "active" : ""}
            onClick={() => setActiveCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {visibleNeeds.length === 0 ? (
        <div className="empty-state card">
          <HandHeart size={30} />
          <h3>暂无该分类需求</h3>
          <p className="muted">换一个分类看看，或点击右下角按钮发布新需求。</p>
        </div>
      ) : (
        <div className="need-list">
          {visibleNeeds.map(need => {
            const isRepair = need.category === "家电维修";
            return (
              <article className="need-card card" key={need.id}>
                <div className="need-head">
                  <span
                    className={`tag ${isRepair ? "tag-orange" : "tag-green"}`}
                  >
                    {isRepair && <Wrench size={12} />}
                    {need.category}
                  </span>
                  <span
                    className={`status-pill ${
                      need.status === "已完成"
                        ? "is-complete"
                        : need.status === "处理中"
                          ? "is-processing"
                          : need.status === "待审核"
                            ? "is-pending"
                            : ""
                    }`}
                  >
                    {statusLabel[need.status]}
                  </span>
                  <span className="points-badge">
                    {need.status === "待审核" ? "积分待核定" : `+${need.points} 积分`}
                  </span>
                </div>
                <h3>{need.title}</h3>
                <p className="muted need-desc">{need.description}</p>
                <div className="need-meta">
                  <span>
                    <Clock3 size={14} />
                    {need.expectTime}
                  </span>
                  <span>发布人：{need.requester}</span>
                  {need.responder && <span>响应人：{need.responder}</span>}
                </div>
                <div className="need-actions">
                  {need.status === "待响应" && (
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => setRespondFor(need.id)}
                    >
                      我来响应
                    </button>
                  )}
                  {need.status === "处理中" && (
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => openComplete(need.id)}
                    >
                      标记完成
                    </button>
                  )}
                  {need.status === "已完成" && (
                    <span className="need-done">
                      <CheckCircle2 size={16} />
                      已完成并结算积分
                    </span>
                  )}
                  {need.status === "待审核" && (
                    <span className="need-note">
                      <AlertCircle size={15} />
                      待社区审核后公开
                    </span>
                  )}
                </div>
                {need.status === "已完成" &&
                  (need.completionNote || need.completionImage) && (
                    <div className="need-completion">
                      {need.completionNote && (
                        <p>{need.completionNote}</p>
                      )}
                      {need.completionImage && (
                        <img
                          src={need.completionImage}
                          alt={`${need.title}完成图片`}
                        />
                      )}
                    </div>
                  )}
              </article>
            );
          })}
        </div>
      )}

      <Link href="/care/publish" className="fab" aria-label="发布服务需求">
        <Plus size={19} strokeWidth={2.4} />
        发布需求
      </Link>

      <Modal
        open={!!respondFor}
        title="确认响应需求"
        onClose={() => setRespondFor(null)}
      >
        <div className="need-confirm">
          <p className="body-copy">
            确认响应「{respondTarget?.title ?? ""}」吗？响应后需求将标记为处理中，由您继续跟进并完成服务。
          </p>
          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setRespondFor(null)}
            >
              取消
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={confirmRespond}
            >
              确认响应
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!completeFor}
        title={`标记完成 · ${completeTarget?.title ?? ""}`}
        onClose={closeComplete}
      >
        <div className="form-stack">
          <div className="form-field">
            <span>完成图片</span>
            {completeImage ? (
              <div className="need-proof-preview">
                <img src={completeImage} alt="完成图片预览" />
                <div className="need-proof-actions">
                  <label className="secondary-button small">
                    更换图片
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={e => {
                        readCompleteImage(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setCompleteImage(undefined)}
                  >
                    移除图片
                  </button>
                </div>
              </div>
            ) : (
              <label className="need-proof-upload">
                <Camera size={20} />
                <span>点击上传图片</span>
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={e => {
                    readCompleteImage(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            )}
          </div>
          <label className="form-field">
            <span>完成说明</span>
            <textarea
              rows={3}
              maxLength={200}
              value={completeNote}
              placeholder="简单说明服务完成情况，例如送达时间、老人反馈等"
              onChange={e => setCompleteNote(e.target.value)}
            />
          </label>
          {completeError && <p className="form-error">{completeError}</p>}
          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={closeComplete}
            >
              取消
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={confirmComplete}
            >
              确认完成
            </button>
          </div>
        </div>
      </Modal>
    </main>
  );
}
