import { useState } from "react";
import { Link } from "wouter";
import { Heart, MessageCircle, Plus } from "lucide-react";
import { PageHeader } from "@/components/community/UI";
import { useCommunity } from "@/contexts/CommunityContext";

export default function Neighborhood() {
  const { state, addComment, likePost } = useCommunity();
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const handleComment = (postId: string) => {
    const result = addComment(postId, commentDrafts[postId] || "");
    if (result.ok) setCommentDrafts(prev => ({ ...prev, [postId]: "" }));
  };

  const handleLike = (postId: string) => {
    likePost(postId);
  };

  // 前台信息流：已发布优先；自己发的待审核也展示并标注
  const visiblePosts = state.posts.filter(
    post =>
      post.status === "已发布" ||
      (post.author === "林晓" && post.status === "待审核")
  );

  return (
    <main className="community-page neighborhood-page">
      <PageHeader
        title="邻里动态"
        subtitle="分享身边的小美好，让邻里更靠近"
      />

      {visiblePosts.map(post => {
        // 评论无需审核，直接展示；兼容历史本人待审核评论，已下架/驳回的评论不展示。
        const visibleComments = post.comments.filter(
          comment =>
            comment.status === "已发布" ||
            (comment.status === "待审核" && comment.author === "林晓")
        );
        return (
          <article className="post-card card" key={post.id}>
            <header className="post-head">
              <span className="post-avatar">{post.author.slice(0, 1)}</span>
              <div>
                <strong>{post.author}</strong>
                <span>{post.date}</span>
              </div>
              {post.status === "待审核" && (
                <span className="status-pill is-pending">待审核</span>
              )}
            </header>
            <p className="post-content">{post.content}</p>
            {post.image && (
              <img
                className="post-image"
                src={post.image}
                alt={`${post.author}分享的图片`}
              />
            )}
            <div className="post-actions">
              <button
                type="button"
                onClick={() => handleLike(post.id)}
                aria-label="点赞该动态"
              >
                <Heart size={17} />
                {post.likes}
              </button>
              <span>
                <MessageCircle size={17} />
                {visibleComments.length}
              </span>
            </div>

            {visibleComments.length > 0 && (
              <div className="post-comments">
                {visibleComments.map(comment => (
                  <p key={comment.id}>
                    <strong>{comment.author}</strong>
                    {comment.content}
                  </p>
                ))}
              </div>
            )}

            <div className="comment-input">
              <input
                value={commentDrafts[post.id] || ""}
                placeholder="友善评论，传递邻里温度…"
                maxLength={200}
                onChange={e =>
                  setCommentDrafts(prev => ({
                    ...prev,
                    [post.id]: e.target.value,
                  }))
                }
              />
              <button
                type="button"
                onClick={() => handleComment(post.id)}
                disabled={!(commentDrafts[post.id] || "").trim()}
              >
                评论
              </button>
            </div>
          </article>
        );
      })}

      <Link href="/neighborhood/publish" className="fab" aria-label="发布动态">
        <Plus size={19} strokeWidth={2.4} />
        发布动态
      </Link>
    </main>
  );
}
