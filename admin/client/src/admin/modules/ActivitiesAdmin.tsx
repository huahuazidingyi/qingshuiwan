import { useState } from "react";
import { CalendarHeart, MapPin, Music4, Users } from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";
import {
  AdminButton,
  AdminEmpty,
  AdminFlash,
  AdminFormField,
  AdminModal,
  AdminPanel,
  AdminStat,
  StatusPill,
} from "../ui";
import RichTextEditor from "./RichTextEditor";

export default function ActivitiesAdmin() {
  const { state, activities, saveActivityArticle } = useCommunity();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [articleContent, setArticleContent] = useState("");
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);

  const openArticle = (id: string, content: string) => {
    setEditingId(id);
    setArticleContent(content);
  };

  const saveArticle = () => {
    if (!editingId) return;
    const result = saveActivityArticle(editingId, articleContent);
    setFlash({ ok: result.ok, text: result.message });
    if (result.ok) setEditingId(null);
  };

  const totalQuota = activities.reduce((sum, item) => sum + item.quota, 0);
  const totalSignup = activities.reduce(
    (sum, item) => sum + state.activitySignups.filter(id => id === item.id).length,
    0
  );
  const programActivities = activities.filter(item => item.status === "节目征集中");

  return (
    <>
      <AdminFlash flash={flash} />
      <div className="admin-stat-grid">
        <AdminStat label="活动总数" value={activities.length} tone="green" />
        <AdminStat
          label="报名人次"
          value={totalSignup}
          hint={`共 ${totalQuota} 个名额`}
          tone="blue"
        />
        <AdminStat
          label="节目征集"
          value={state.programs.length}
          hint={`${programActivities.length} 场晚会征集中`}
          tone="rose"
        />
        <AdminStat
          label="已结束活动"
          value={activities.filter(item => item.status === "已结束").length}
          tone="amber"
        />
      </div>

      <AdminPanel title="活动管理" desc="活动发布、报名进度与状态一览">
        <div className="admin-rows">
          {activities.map(activity => {
            const signups = state.activitySignups.filter(
              id => id === activity.id
            ).length;
            const used = activity.enrolled + signups;
            const percent = Math.min(
              100,
              Math.round((used / Math.max(1, activity.quota)) * 100)
            );
            return (
              <article className="admin-row" key={activity.id}>
                <div className="admin-row-body">
                  <div className="admin-row-meta">
                    <span
                      className={`admin-kind ${
                        activity.type === "文化活动" ? "is-comment" : ""
                      }`}
                    >
                      {activity.type}
                    </span>
                    <StatusPill status={activity.status} />
                    <span className="admin-points">{activity.points} 积分</span>
                  </div>
                  <h3 className="admin-row-title">{activity.title}</h3>
                  <p className="admin-row-text">{activity.description}</p>
                  <div className="admin-row-facts">
                    <span>
                      <CalendarHeart size={13} />
                      {activity.date}
                    </span>
                    <span>
                      <MapPin size={13} />
                      {activity.location}
                    </span>
                    <span>
                      <Users size={13} />
                      {used} / {activity.quota} 人
                    </span>
                  </div>
                  <div className="admin-progress" aria-label={`报名进度 ${percent}%`}>
                    <i style={{ width: `${percent}%` }} />
                  </div>
                  {activity.status === "已结束" && (
                    <div className="admin-row-actions">
                      <AdminButton
                        tone="ghost"
                        size="small"
                        onClick={() => openArticle(activity.id, activity.article ?? "")}
                      >
                        编辑活动回顾
                      </AdminButton>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </AdminPanel>

      <AdminPanel
        title="晚会节目征集"
        desc="居民提交的节目报名，需工作人员线下联系确认彩排"
      >
        {state.programs.length === 0 ? (
          <AdminEmpty text="暂无节目报名" />
        ) : (
          <div className="admin-rows">
            {state.programs.map(program => {
              const activity = activities.find(
                item => item.id === program.activityId
              );
              return (
                <article className="admin-row" key={program.id}>
                  <div className="admin-row-body">
                    <div className="admin-row-meta">
                      <span className="admin-kind is-comment">
                        <Music4 size={13} />
                        {program.programType}
                      </span>
                      <strong>{program.applicant}</strong>
                    </div>
                    <h3 className="admin-row-title">{program.programName}</h3>
                    {program.note && (
                      <p className="admin-row-text">{program.note}</p>
                    )}
                    <div className="admin-row-facts">
                      <span>所属活动：{activity?.title ?? "未匹配"}</span>
                      <span>提交日期：{program.date}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </AdminPanel>

      <AdminModal
        open={!!editingId}
        title="编辑活动回顾"
        onClose={() => setEditingId(null)}
        onSave={saveArticle}
      >
        <AdminFormField label="回顾正文（富文本，居民端以公众号文章样式展示）">
          <RichTextEditor value={articleContent} onChange={setArticleContent} />
        </AdminFormField>
      </AdminModal>
    </>
  );
}
