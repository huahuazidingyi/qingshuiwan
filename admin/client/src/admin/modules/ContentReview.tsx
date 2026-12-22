import { useState } from "react";
import { CheckCircle2, MessageSquare, XCircle } from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";
import {
  AdminEmpty,
  AdminFlash,
  AdminPanel,
  FilterTabs,
  StatusPill,
} from "../ui";

const FILTERS = ["全部", "待审核", "已发布", "已驳回", "已下架"] as const;
type Filter = (typeof FILTERS)[number];

interface Row {
  key: string;
  kind: "动态" | "评论";
  id: string;
  postId: string;
  author: string;
  content: string;
  image?: string;
  likes?: number;
  status: string;
}

export default function ContentReview({
  flash,
  setFlash,
}: {
  flash: { ok: boolean; text: string } | null;
  setFlash: (value: { ok: boolean; text: string } | null) => void;
}) {
  const { state, review } = useCommunity();
  const [filter, setFilter] = useState<Filter>("待审核");

  const rows: Row[] = [];
  state.posts.forEach(post => {
    rows.push({
      key: `post-${post.id}`,
      kind: "动态",
      id: post.id,
      postId: post.id,
      author: post.author,
      content: post.content,
      image: post.image,
      likes: post.likes,
      status: post.status,
    });
    post.comments.forEach(comment => {
      rows.push({
        key: `comment-${comment.id}`,
        kind: "评论",
        id: comment.id,
        postId: post.id,
        author: comment.author,
        content: comment.content,
        status: comment.status,
      });
    });
  });

  const visible =
    filter === "全部" ? rows : rows.filter(row => row.status === filter);

  const act = (row: Row, next: "已发布" | "已驳回" | "已下架") => {
    const result = review(
      row.kind === "动态" ? "post" : "comment",
      row.id,
      next,
      row.postId
    );
    setFlash({ ok: result.ok, text: result.message });
  };

  return (
    <AdminPanel
      title="内容审核队列"
      desc="居民发布的动态与评论需审核通过后才在前台展示"
      action={<FilterTabs options={FILTERS} value={filter} onChange={setFilter} />}
    >
      <AdminFlash flash={flash} />

      {visible.length === 0 ? (
        <AdminEmpty text="该状态下没有内容" />
      ) : (
        <div className="admin-rows">
          {visible.map(row => (
            <article className="admin-row" key={row.key}>
              <div className="admin-row-body">
                <div className="admin-row-meta">
                  <span className={`admin-kind ${row.kind === "评论" ? "is-comment" : ""}`}>
                    {row.kind === "评论" ? (
                      <MessageSquare size={13} />
                    ) : (
                      <ClipboardIcon />
                    )}
                    {row.kind}
                  </span>
                  <strong>{row.author}</strong>
                  <StatusPill status={row.status} />
                </div>
                <p className="admin-row-text">{row.content}</p>
                {row.image && (
                  <img className="admin-row-image" src={row.image} alt="动态配图" />
                )}
                {row.kind === "动态" && (
                  <span className="admin-row-sub">获赞 {row.likes ?? 0}</span>
                )}
              </div>

              <div className="admin-row-actions">
                {row.status === "待审核" && (
                  <>
                    <button
                      type="button"
                      className="admin-btn is-primary"
                      onClick={() => act(row, "已发布")}
                    >
                      <CheckCircle2 size={14} />
                      通过
                    </button>
                    <button
                      type="button"
                      className="admin-btn is-danger"
                      onClick={() => act(row, "已驳回")}
                    >
                      <XCircle size={14} />
                      驳回
                    </button>
                  </>
                )}
                {(row.status === "已发布" || row.status === "已通过") && (
                  <button
                    type="button"
                    className="admin-btn is-ghost"
                    onClick={() => act(row, "已下架")}
                  >
                    下架
                  </button>
                )}
                {(row.status === "已驳回" || row.status === "已下架") && (
                  <button
                    type="button"
                    className="admin-btn is-ghost"
                    onClick={() => act(row, "已发布")}
                  >
                    恢复发布
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </AdminPanel>
  );
}

function ClipboardIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    </svg>
  );
}
