import { getErrorMessage, uploadAdminImage } from "@/lib/api";
import { useState } from "react";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { useAdminCommunity, type BannerArticle } from "@/contexts/CommunityContext";
import {
  AdminButton,
  AdminCard,
  AdminFlash,
  AdminFormField,
  AdminModal,
  AdminTable,
  LinkButton,
} from "../ui";
import RichTextEditor from "./RichTextEditor";

type EditorForm = {
  title: string;
  cover: string;
  source: string;
  publishDate: string;
  content: string;
};

const emptyForm: EditorForm = {
  title: "",
  cover: "",
  source: "清水湾社区",
  publishDate: "",
  content: "",
};

function toForm(article: BannerArticle): EditorForm {
  return {
    title: article.title,
    cover: article.cover || "",
    source: article.source || "",
    publishDate: article.publishDate || "",
    content: article.content || "",
  };
}

/**
 * 首页轮播图文管理器：列表 + 富文本编辑弹窗。
 * 内容管理「首页图文」与 系统管理「首页配置 → 轮播图」共用此组件，
 * 二者操作同一份 bannerArticles 数据，避免重复配置。
 */
export function BannerArticleManager() {
  const { bannerArticles, saveBannerArticle, removeBannerArticle, reorderBannerArticles } =
    useAdminCommunity();
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<BannerArticle | null>(null);
  const [form, setForm] = useState<EditorForm>(emptyForm);
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);

  const set = <K extends keyof EditorForm>(key: K, value: EditorForm[K]) =>
    setForm(prev => ({ ...prev, [key]: value }));

  const readCover = async (file?: File) => {
    if (!file || uploading) return;
    setUploading(true);
    setFlash(null);
    try { set("cover", await uploadAdminImage(file)); }
    catch (error) { setFlash({ ok: false, text: getErrorMessage(error) }); }
    finally { setUploading(false); }
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm });
    setOpen(true);
  };

  const openEdit = (article: BannerArticle) => {
    setEditing(article);
    setForm(toForm(article));
    setOpen(true);
  };

  const save = async () => {
    if (!form.title.trim()) {
      setFlash({ ok: false, text: "请填写文章标题。" });
      return;
    }
    const payload = {
      title: form.title,
      cover: form.cover,
      source: form.source,
      publishDate: form.publishDate,
      content: form.content,
      ...(editing ? { id: editing.id } : {}),
    };
    const result = await saveBannerArticle(payload);
    setFlash({ ok: result.ok, text: result.message });
    if (result.ok) {
      setOpen(false);
      setForm({ ...emptyForm });
      setEditing(null);
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= bannerArticles.length) return;
    const ids = bannerArticles.map(item => item.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    const result = await reorderBannerArticles(ids);
    setFlash({ ok: result.ok, text: result.message });
  };

  return (
    <>
      <AdminFlash flash={flash} />
      <AdminCard
        title="首页轮播图文"
        desc="居民端首页轮播展示，点击轮播进入公众号式富文本文章（只读）；可上传封面、编写正文"
        action={
          <AdminButton onClick={openCreate}>
            <Plus size={14} /> 新增轮播
          </AdminButton>
        }
      >
        <AdminTable<BannerArticle>
          columns={[
            {
              title: "封面",
              width: "84px",
              render: r =>
                r.cover ? (
                  <img className="admin-thumb" src={r.cover} alt="封面" />
                ) : (
                  <span className="admin-thumb is-empty">无</span>
                ),
            },
            {
              title: "标题",
              render: r => (
                <div>
                  <span className="cell-title">{r.title}</span>
                  <div className="cell-sub">
                    来源：{r.source || "—"} · 发布：{r.publishDate || "—"}
                  </div>
                </div>
              ),
            },
            { title: "更新", width: "112px", render: r => r.updatedAt || "—" },
            {
              title: "排序",
              width: "92px",
              render: r => {
                const index = bannerArticles.findIndex(item => item.id === r.id);
                return (
                  <div className="admin-order-btns">
                    <button
                      type="button"
                      aria-label="上移"
                      disabled={index <= 0}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label="下移"
                      disabled={index >= bannerArticles.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDown size={13} />
                    </button>
                  </div>
                );
              },
            },
            {
              title: "操作",
              width: "120px",
              render: r => (
                <>
                  <LinkButton label="编辑" onClick={() => openEdit(r)} />
                  <LinkButton
                    label="删除"
                    tone="danger"
                    onClick={async () => {
                      const result = await removeBannerArticle(r.id);
                      setFlash({ ok: result.ok, text: result.message });
                    }}
                  />
                </>
              ),
            },
          ]}
          rows={bannerArticles}
          rowKey={r => r.id}
          emptyText="暂无轮播，点击右上角新增"
        />
      </AdminCard>

      <AdminModal
        open={open}
        title={editing ? "编辑轮播图文" : "新增轮播图文"}
        onClose={() => { if (!uploading) setOpen(false); }}
        onSave={() => save()}
      >
        <div className="admin-article-layout is-modal">
          <div className="admin-article-fields">
            {uploading && <p>正在上传封面…</p>}
        {flash && !flash.ok && <AdminFlash flash={flash} />}
        <AdminFormField label="文章标题">
              <input
                value={form.title}
                onChange={e => set("title", e.target.value)}
                placeholder="例如：把小小善意变成社区的美好"
              />
            </AdminFormField>
            <div className="admin-inline-form">
              <AdminFormField label="来源 / 署名">
                <input
                  value={form.source}
                  onChange={e => set("source", e.target.value)}
                  placeholder="清水湾社区"
                />
              </AdminFormField>
              <AdminFormField label="发布日期">
                <input
                  value={form.publishDate}
                  onChange={e => set("publishDate", e.target.value)}
                  placeholder="2026-10-21"
                />
              </AdminFormField>
            </div>
            <AdminFormField label="封面图片（上传或填写图片地址）">
              <div className="admin-image-picker">
                <div className="admin-image-preview">
                  {form.cover ? (
                    <img src={form.cover} alt="封面预览" />
                  ) : (
                    <span>暂无封面</span>
                  )}
                </div>
                <div className="admin-image-controls">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploading}
                    onChange={e => {
                      void readCover(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  <input
                    value={form.cover.startsWith("data:") ? "" : form.cover}
                    onChange={e => set("cover", e.target.value)}
                    placeholder="或粘贴图片 URL"
                  />
                  {form.cover && (
                    <button
                      type="button"
                      className="admin-link-btn is-danger"
                      onClick={() => set("cover", "")}
                    >
                      清除图片
                    </button>
                  )}
                </div>
              </div>
            </AdminFormField>
          </div>

          <div className="admin-article-editor">
            <AdminFormField label="文章正文（富文本）">
              <RichTextEditor
                value={form.content}
                onChange={html => set("content", html)}
              />
            </AdminFormField>
          </div>
        </div>
      </AdminModal>
    </>
  );
}

/** 内容管理「首页图文」入口。 */
export function BannerArticleAdmin() {
  return <BannerArticleManager />;
}
