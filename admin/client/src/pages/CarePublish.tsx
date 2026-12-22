import { useState } from "react";
import { useLocation } from "wouter";
import { AlertCircle, CheckCircle2, HandHeart } from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";
import type { NeedCategory } from "@/contexts/CommunityContext";

const categoryOptions: NeedCategory[] = [
  "助餐",
  "助医",
  "家电维修",
  "其他帮扶",
];

export default function CarePublish() {
  const { publishNeed } = useCommunity();
  const [, navigate] = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({
    category: "助餐" as NeedCategory,
    title: "",
    description: "",
    expectTime: "",
  });

  const submit = () => {
    const result = publishNeed({ ...form, points: 0 });
    if (result.ok) {
      setError(null);
      setDone(true);
    } else {
      setError(result.message);
    }
  };

  const resetForm = () => {
    setForm({
      category: "助餐",
      title: "",
      description: "",
      expectTime: "",
    });
    setDone(false);
    setError(null);
  };

  if (done) {
    return (
      <main className="community-page publish-page">
        <div className="publish-done">
          <span className="done-icon">
            <CheckCircle2 size={28} />
          </span>
          <h2>需求已提交</h2>
          <p>
            社区工作人员审核通过并核定积分后，需求将对邻里公开，
            <br />
            志愿者即可响应接单。
          </p>
          <div className="done-actions">
            <button
              type="button"
              className="primary-button full-width"
              onClick={() => navigate("/care")}
            >
              返回需求列表
            </button>
            <button type="button" className="text-button" onClick={resetForm}>
              再发布一条
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="community-page publish-page">
      <section className="publish-intro">
        <span className="intro-icon">
          <HandHeart size={19} />
        </span>
        <div>
          <h2>有需要，邻里来搭把手</h2>
          <p>
            填写需求信息，社区审核通过并核定积分后由志愿者响应，服务完成后发放积分。
          </p>
        </div>
      </section>

      <div className="publish-form">
        <div className="form-stack">
          <label className="form-field">
            <span>
              需求类型<em>*</em>
            </span>
            <select
              value={form.category}
              onChange={e =>
                setForm(prev => ({
                  ...prev,
                  category: e.target.value as NeedCategory,
                }))
              }
            >
              {categoryOptions.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>
              需求标题<em>*</em>
            </span>
            <input
              value={form.title}
              maxLength={40}
              placeholder="例如：为独居母亲预约助餐"
              onChange={e =>
                setForm(prev => ({ ...prev, title: e.target.value }))
              }
            />
            <span className="counter-row">{form.title.length}/40</span>
          </label>

          <label className="form-field">
            <span>需求说明</span>
            <textarea
              value={form.description}
              maxLength={200}
              rows={4}
              placeholder="补充说明具体情况，方便志愿者提前准备"
              onChange={e =>
                setForm(prev => ({ ...prev, description: e.target.value }))
              }
            />
            <span className="counter-row">
              {form.description.length}/200
            </span>
          </label>

          <label className="form-field">
            <span>
              期望时间<em>*</em>
            </span>
            <input
              value={form.expectTime}
              placeholder="例如：2026-10-27 工作日上午"
              onChange={e =>
                setForm(prev => ({ ...prev, expectTime: e.target.value }))
              }
            />
          </label>

          {error && (
            <div className="error-message">
              <AlertCircle size={16} />
              <p>{error}</p>
            </div>
          )}

          <div className="publish-submit">
            <button
              type="button"
              className="primary-button full-width"
              onClick={submit}
            >
              提交需求
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => navigate("/care")}
            >
              取消，返回列表
            </button>
          </div>
        </div>
      </div>

    </main>
  );
}
