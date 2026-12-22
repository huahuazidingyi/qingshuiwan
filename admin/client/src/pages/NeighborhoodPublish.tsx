import { useState } from "react";
import { useLocation } from "wouter";
import { AlertCircle, Camera, CheckCircle2, PenLine } from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";

export default function NeighborhoodPublish() {
  const { publishPost } = useCommunity();
  const [, navigate] = useLocation();
  const [content, setContent] = useState("");
  const [uploadedImage, setUploadedImage] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const readImage = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("请选择图片文件。");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedImage(String(reader.result || ""));
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const submit = () => {
    const result = publishPost(content, uploadedImage);
    if (result.ok) {
      setError(null);
      setDone(true);
    } else {
      setError(result.message);
    }
  };

  if (done) {
    return (
      <main className="community-page publish-page">
        <div className="publish-done">
          <span className="done-icon">
            <CheckCircle2 size={28} />
          </span>
          <h2>动态已发布</h2>
          <p>
            已发布到邻里动态，
            <br />
            邻里们可以在信息流中看到啦。
          </p>
          <div className="done-actions">
            <button
              type="button"
              className="primary-button full-width"
              onClick={() => navigate("/neighborhood")}
            >
              返回邻里动态
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setContent("");
                setUploadedImage(undefined);
                setDone(false);
              }}
            >
              再发一条
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="community-page publish-page">
      <div className="publish-form">
        <div className="compose-head">
          <span className="compose-avatar">
            <PenLine size={17} />
          </span>
          <textarea
            className="compose-input compose-input-lg"
            value={content}
            maxLength={300}
            autoFocus
            placeholder="今天社区发生了什么？和大家分享一下吧…"
            onChange={e => setContent(e.target.value)}
          />
        </div>
        <div className="counter-row" style={{ marginTop: 8 }}>
          {content.length}/300
        </div>

        <div className="compose-image-title">上传配图（单张）</div>
        <div className="compose-images compose-images-flat" aria-label="上传配图">
          <label className="compose-thumb compose-thumb-lg">
            {uploadedImage ? (
              <img src={uploadedImage} alt="本地上传配图" />
            ) : (
              <span>
                <Camera size={17} />
                上传图片
              </span>
            )}
            <input
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={e => {
                readImage(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <p className="compose-hint" style={{ paddingLeft: 0, marginTop: 8 }}>
          发布动态需上传一张配图
        </p>

        {error && (
          <div className="error-message" style={{ marginTop: 14 }}>
            <AlertCircle size={16} />
            <p>{error}</p>
          </div>
        )}

        <div className="publish-submit">
          <button
            type="button"
            className="primary-button full-width"
            onClick={submit}
            disabled={!content.trim() || !uploadedImage}
          >
            发布动态
          </button>
        </div>
      </div>

    </main>
  );
}
