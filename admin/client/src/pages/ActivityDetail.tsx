import { useCommunity } from "@/contexts/CommunityContext";

/**
 * 过往活动详情页：以公众号文章样式只读展示活动回顾富文本。
 * 正文由活动数据（后台可编辑）提供。
 */
export default function ActivityDetail({ id }: { id: string }) {
  const { activities } = useCommunity();
  const activity = activities.find(item => item.id === id);

  if (!activity) {
    return (
      <main className="community-page detail-page article-view activity-detail">
        <div className="empty-state">
          <p>未找到该活动回顾</p>
        </div>
      </main>
    );
  }

  const html =
    activity.article ||
    `<p class="article-lead">${activity.description}</p>`;

  return (
    <main className="community-page detail-page article-view activity-detail">
      <article className="article">
        <header className="article-header">
          <h1 className="article-title">{activity.title}</h1>
          <div className="article-meta">
            {activity.image && (
              <img className="article-avatar" src={activity.image} alt="" />
            )}
            <span className="article-source">清水湾社区</span>
            <span className="article-date">{activity.date}</span>
          </div>
        </header>

        {activity.image && (
          <img
            className="article-cover"
            src={activity.image}
            alt={`${activity.title}活动封面`}
          />
        )}

        <div
          className="article-body rich-content"
          dangerouslySetInnerHTML={{ __html: html }}
        />

        <footer className="article-footer">
          <span>清水湾社区 · 活动回顾</span>
          <span>{activity.location}</span>
        </footer>
      </article>
    </main>
  );
}
