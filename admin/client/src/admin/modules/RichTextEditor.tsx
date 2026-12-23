import { getErrorMessage, uploadAdminImage } from "@/lib/api";
import { useEffect, useRef, useState } from "react";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  RemoveFormatting,
  Underline,
} from "lucide-react";

/**
 * 轻量富文本编辑器（基于 contentEditable + document.execCommand）。
 * 用于后台创建公众号式图文，输出 HTML 交由居民端只读渲染。
 * 命令在浏览器原型环境可用，满足演示需求。
 */
export default function RichTextEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (html: string) => void;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [urlOpen, setUrlOpen] = useState(false);
  const [imgUrl, setImgUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");

  // 外部值（如初始载入、重置）变化时同步到编辑区，避免光标跳动。
  useEffect(() => {
    const el = editorRef.current;
    if (el && el.innerHTML !== value) el.innerHTML = value;
  }, [value]);

  const emit = () => onChange(editorRef.current?.innerHTML ?? "");

  const run = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    emit();
  };

  const handleFile = async (file?: File) => {
    if (!file || uploading) return;
    const selection = window.getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
    setUploadError("");
    setUploading(true);
    try {
      const src = await uploadAdminImage(file);
      const editor = editorRef.current;
      if (!editor) return;
      editor.focus();
      if (range && selection && editor.contains(range.commonAncestorContainer)) {
        selection.removeAllRanges();
        selection.addRange(range);
      } else {
        selection?.selectAllChildren(editor);
        selection?.collapseToEnd();
      }
      run("insertImage", src);
    } catch (error) { setUploadError(getErrorMessage(error)); }
    finally { setUploading(false); }
  };

  const applyLink = () => {
    const url = linkUrl.trim();
    if (url) run("createLink", url);
    setLinkUrl("");
    setUrlOpen(false);
  };

  const applyImageUrl = () => {
    const url = imgUrl.trim();
    if (/^https?:\/\//i.test(url)) run("insertImage", url);
    else if (url) setUploadError("请输入 HTTP 或 HTTPS 图片地址。");
    setImgUrl("");
    setUrlOpen(false);
  };

  const tools = [
    { label: "加粗", Icon: Bold, action: () => run("bold"), title: "加粗" },
    { label: "斜体", Icon: Italic, action: () => run("italic"), title: "斜体" },
    { label: "下划线", Icon: Underline, action: () => run("underline"), title: "下划线" },
    { label: "标题", Icon: Heading2, action: () => run("formatBlock", "h2"), title: "二级标题" },
    { label: "小标题", Icon: Heading3, action: () => run("formatBlock", "h3"), title: "三级标题" },
    { label: "列表", Icon: List, action: () => run("insertUnorderedList"), title: "无序列表" },
    { label: "编号", Icon: ListOrdered, action: () => run("insertOrderedList"), title: "有序列表" },
    { label: "引用", Icon: Quote, action: () => run("formatBlock", "blockquote"), title: "引用" },
    { label: "链接", Icon: Link2, action: () => { setUrlOpen(true); setImgUrl(""); }, title: "插入链接" },
    { label: "图片", Icon: ImagePlus, action: () => fileRef.current?.click(), title: "上传图片" },
    { label: "清除格式", Icon: RemoveFormatting, action: () => run("removeFormat"), title: "清除格式" },
  ];

  return (
    <div className="rte">
      {uploading && <p role="status">正在上传配图，请等待插入后再保存。</p>}
      {uploadError && <p role="alert">{uploadError}</p>}
      <div className="rte-toolbar">
        {tools.map(({ label, Icon, action, title }) => (
          <button
            key={label}
            type="button"
            className="rte-tool"
            title={title || label}
            onMouseDown={e => e.preventDefault()}
            disabled={uploading}
            onClick={action}
          >
            <Icon size={15} />
          </button>
        ))}
        <button
          type="button"
          className="rte-tool rte-tool-text"
          title="填写图片地址"
          onMouseDown={e => e.preventDefault()}
          onClick={() => { setUrlOpen(true); setLinkUrl(""); }}
        >
          图片地址
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          hidden
          onChange={e => {
            handleFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {urlOpen && (
        <div className="rte-urlbar">
          <input
            autoFocus
            value={linkUrl || imgUrl}
            placeholder={linkUrl !== "" ? "输入链接地址，如 https://..." : "输入图片地址，如 https://..."}
            onChange={e => (imgUrl ? setImgUrl(e.target.value) : setLinkUrl(e.target.value))}
            onKeyDown={e => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (linkUrl) applyLink();
                else applyImageUrl();
              }
            }}
          />
          <button type="button" onClick={() => { if (linkUrl) applyLink(); else applyImageUrl(); }}>插入</button>
          <button type="button" className="is-ghost" onClick={() => { setUrlOpen(false); setLinkUrl(""); setImgUrl(""); }}>取消</button>
        </div>
      )}
      <div
        ref={editorRef}
        className="rte-editor"
        contentEditable
        suppressContentEditableWarning
        onInput={emit}
        onBlur={emit}
        data-placeholder="在这里撰写文章正文，可设置标题、加粗、列表、引用并插入图片…"
      />
      <p className="rte-hint">提示：选中文字后可加粗 / 设标题 / 插入链接；图片支持本地上传或填写地址。</p>
    </div>
  );
}
