import { useSearch } from "wouter";
import { useCommunity } from "@/contexts/CommunityContext";

/**
 * 首页 banner 轮播点击后进入的富文本文章详情页。
 * 文章内容由后台「首页轮播图文」创建维护，以公众号图文样式展示。
 * 通过 ?id=xxx 定位具体文章；无 id 时回退第一篇，保证兼容。
 * 纯查看页：由 Shell 提供顶部返回导航并隐藏底部 tab，正文无任何操作入口。
 */
export default function BannerDetail() {
  const { bannerArticles } = useCommunity();
  const search = useSearch();
  const id = new URLSearchParams(search).get("id");
  const article = bannerArticles.find(item => item.id === id) ?? bannerArticles[0];

  return (
    <main className="community-page detail-page banner-detail article-view">
      <article className="article">
        <header className="article-header">
          <h1 className="article-title">{article.title || "共建清水湾"}</h1>
          <div className="article-meta">
            {article.cover && (
              <img className="article-avatar" src={article.cover} alt="" />
            )}
            <span className="article-source">{article.source || "清水湾社区"}</span>
            <span className="article-date">{article.publishDate}</span>
          </div>
        </header>

        {article.cover && (
          <img className="article-cover" src={article.cover} alt="文章封面" />
        )}

        <div
          className="article-body rich-content"
          dangerouslySetInnerHTML={{ __html: article.content || "" }}
        />

        <footer className="article-footer">
          <span>清水湾社区 · 共建共享</span>
          <span>本文为社区宣传内容</span>
        </footer>
      </article>
    </main>
  );
}
