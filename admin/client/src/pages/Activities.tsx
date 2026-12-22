import { useState } from "react";
import { Link } from "wouter";
import { CalendarDays, CheckCircle2, Images, MapPin, Users } from "lucide-react";
import { Modal } from "@/components/community/UI";
import { useCommunity } from "@/contexts/CommunityContext";

type ActivityTab = "ongoing" | "past";

export default function Activities() {
  const { state, activities, signupActivity } = useCommunity();
  const [tab, setTab] = useState<ActivityTab>("ongoing");
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [signupFor, setSignupFor] = useState<string | null>(null);
  const [signupNote, setSignupNote] = useState("");

  const signupTarget = activities.find(item => item.id === signupFor);

  const ongoing = activities.filter(item => item.status !== "已结束");
  const past = activities.filter(item => item.status === "已结束");
  const visible = tab === "ongoing" ? ongoing : past;

  const closeSignup = () => {
    setSignupFor(null);
    setSignupNote("");
  };

  const confirmSignup = () => {
    if (!signupFor) return;
    const result = signupActivity(signupFor, signupNote);
    setFlash({ ok: result.ok, text: result.message });
    if (result.ok) closeSignup();
  };

  return (
    <main className="community-page activities-page">
      <div className="activity-tabs" role="tablist" aria-label="活动分类">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "ongoing"}
          className={tab === "ongoing" ? "active" : ""}
          onClick={() => {
            setTab("ongoing");
            setFlash(null);
          }}
        >
          进行中
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "past"}
          className={tab === "past" ? "active" : ""}
          onClick={() => {
            setTab("past");
            setFlash(null);
          }}
        >
          过往活动
        </button>
      </div>

      <p className="page-lead">志愿同行、文化共庆，一起把日子过热闹</p>

      {flash && (
        <section
          className={flash.ok ? "success-block" : "error-message"}
          aria-live="polite"
        >
          <CheckCircle2 size={18} />
          <p>{flash.text}</p>
        </section>
      )}

      {visible.length === 0 ? (
        <div className="activity-past-empty">
          {tab === "ongoing"
            ? "当前没有进行中的活动，敬请期待。"
            : "暂无过往活动，精彩回顾将在这里呈现。"}
        </div>
      ) : (
        <div className="activity-list">
          {visible.map(activity => {
            const isPast = activity.status === "已结束";
            const signed = state.activitySignups.includes(activity.id);
            const remaining = Math.max(
              0,
              activity.quota - activity.enrolled - (signed ? 1 : 0)
            );
            const joined = Math.min(
              activity.quota,
              activity.enrolled + (signed ? 1 : 0)
            );
            return (
              <article className="activity-card" key={activity.id}>
                {activity.image && (
                  <img
                    className="activity-cover"
                    src={activity.image}
                    alt={`${activity.title}活动图`}
                  />
                )}
                <div className="activity-body">
                  <div className="activity-tags">
                    <span
                      className={`tag ${
                        activity.type === "志愿活动" ? "tag-green" : "tag-blue"
                      }`}
                    >
                      {activity.type}
                    </span>
                    <span
                      className={`status-pill ${
                        activity.status === "报名中" ? "is-processing" : ""
                      }`}
                    >
                      {activity.status}
                    </span>
                    {signed && !isPast && (
                      <span className="status-pill is-complete">已报名</span>
                    )}
                  </div>
                  <h3>{activity.title}</h3>
                  <p className="muted activity-desc">{activity.description}</p>
                  <div className="activity-meta">
                    <span>
                      <CalendarDays size={14} />
                      {activity.date}
                    </span>
                    <span>
                      <MapPin size={14} />
                      {activity.location}
                    </span>
                    <span>
                      <Users size={14} />
                      {isPast
                        ? `参与 ${joined} / ${activity.quota}`
                        : `剩余 ${remaining} / ${activity.quota}`}
                    </span>
                  </div>
                  <div className="activity-footer">
                    <span className="points-badge">
                      {Number(activity.costPoints ?? 0) > 0
                        ? `需 ${activity.costPoints} 积分报名`
                        : `+${activity.points} 积分`}
                    </span>
                    <div className="activity-buttons">
                      {isPast ? (
                        <Link
                          href={`/activities/${activity.id}`}
                          className="primary-button small"
                        >
                          <Images size={15} />
                          活动影集
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className="primary-button small"
                          disabled={signed || remaining <= 0}
                          onClick={() => {
                            setSignupNote("");
                            setSignupFor(activity.id);
                          }}
                        >
                          {signed
                            ? "已报名"
                            : remaining <= 0
                              ? "名额已满"
                              : "立即报名"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={!!signupFor}
        title={`报名活动 · ${signupTarget?.title ?? ""}`}
        onClose={closeSignup}
      >
        <div className="form-stack">
          {(Number(signupTarget?.costPoints ?? 0) > 0 ||
            Number(signupTarget?.points ?? 0) > 0) && (
            <div className="signup-points-hint">
              {Number(signupTarget?.costPoints ?? 0) > 0 && (
                <span className="is-cost">
                  报名扣减 {signupTarget?.costPoints} 积分
                </span>
              )}
              {Number(signupTarget?.points ?? 0) > 0 && (
                <span className="is-earn">
                  参与获得 {signupTarget?.points} 积分
                </span>
              )}
              {Number(signupTarget?.costPoints ?? 0) > state.balance && (
                <span className="is-warn">
                  当前积分不足（余额 {state.balance}）
                </span>
              )}
            </div>
          )}
          <label className="form-field">
            <span>报名内容（选填）</span>
            <textarea
              value={signupNote}
              rows={3}
              maxLength={150}
              placeholder="可填写参加人数、特殊需求等"
              onChange={e => setSignupNote(e.target.value)}
            />
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={closeSignup}
            >
              取消
            </button>
            <button
              type="button"
              className="primary-button"
              disabled={Number(signupTarget?.costPoints ?? 0) > state.balance}
              onClick={confirmSignup}
            >
              确认报名
            </button>
          </div>
        </div>
      </Modal>
    </main>
  );
}
