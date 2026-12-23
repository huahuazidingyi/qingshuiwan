import { apiRequest, getErrorMessage, uploadAdminImage } from "@/lib/api";
import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { useAdminCommunity, type CommunityService } from "@/contexts/CommunityContext";
import {
  AdminButton,
  AdminCard,
  AdminFlash,
  AdminFormField,
  AdminModal,
  AdminPager,
  AdminStat,
  AdminTable,
  FilterBar,
  LinkButton,
  StatusPill,
  type FilterField,
} from "../ui";
import RichTextEditor from "./RichTextEditor";

const PAGE_SIZE = 8;

function useList<T>(
  source: T[],
  match: (row: T, keyword: string, status: string) => boolean
) {
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("全部");
  const [query, setQuery] = useState({ keyword: "", status: "全部" });
  const [page, setPage] = useState(1);
  const rows = useMemo(
    () => source.filter(row => match(row, query.keyword, query.status)),
    [source, query, match]
  );
  return {
    keyword,
    setKeyword,
    status,
    setStatus,
    page,
    setPage,
    rows,
    paged: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    apply: () => {
      setQuery({ keyword, status });
      setPage(1);
    },
    reset: () => {
      setKeyword("");
      setStatus("全部");
      setQuery({ keyword: "", status: "全部" });
      setPage(1);
    },
  };
}

function filterFields(
  keyword: string,
  setKeyword: (value: string) => void,
  status: string,
  setStatus: (value: string) => void,
  options: string[],
  keywordLabel = "关键词",
  placeholder = "请输入关键词"
): FilterField[] {
  return [
    {
      label: keywordLabel,
      value: keyword,
      onChange: setKeyword,
      placeholder,
    },
    {
      label: "状态",
      value: status,
      onChange: setStatus,
      options: ["全部", ...options],
    },
  ];
}

function useFlash() {
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  return { flash, setFlash };
}

/* ---------------- 居民管理 ---------------- */

export function ResidentsAdmin({ canManage, canAdjustPoints }: { canManage: boolean; canAdjustPoints: boolean }) {
  const { state, setResidentStatus, adjustResidentPoints } = useAdminCommunity();
  const { flash, setFlash } = useFlash();
  const [pending, setPending] = useState(false);
  const [target, setTarget] = useState<{ id: string; name: string; status?: "ACTIVE" | "DISABLED" } | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const source = state.residents.map(row => ({ ...row, label: row.status === "DISABLED" ? "已禁用" : "正常" }));
  const list = useList(source, (row, keyword, status) =>
    (status === "全部" || row.label === status) && `${row.name}${row.phone}`.includes(keyword.trim())
  );
  const save = async () => {
    if (!target || pending || (target.status ? !canManage : !canAdjustPoints)) return;
    const value = Number(amount);
    if (!target.status && (!Number.isInteger(value) || !value || Math.abs(value) > 100000 || !reason.trim())) {
      setFlash({ ok: false, text: "请填写调整原因，积分须为非零整数，绝对值不超过 100000。" });
      return;
    }
    setPending(true);
    try {
      const result = target.status ? await setResidentStatus(target.id, target.status) : await adjustResidentPoints(target.id, value, reason.trim());
      setFlash(toFlash(result));
      if (result.ok) setTarget(null);
    } finally { setPending(false); }
  };
  return (
    <>
      <AdminFlash flash={flash} />
      <FilterBar fields={filterFields(list.keyword, list.setKeyword, list.status, list.setStatus, ["正常", "已禁用"], "姓名 / 手机", "输入姓名或手机号")} onSearch={list.apply} onReset={list.reset} />
      <AdminCard title="居民列表" desc="居民首次登录小程序时创建账号，可在此管理账号状态和积分。">
        <AdminTable columns={[
          { title: "居民", render: (row: (typeof source)[number]) => <span className="cell-title">{row.name}</span> },
          ...(canManage ? [{ title: "手机号", render: (row: (typeof source)[number]) => row.phone || "未登记" }] : []),
          ...(canAdjustPoints ? [{ title: "积分余额", render: (row: (typeof source)[number]) => row.points }] : []),
          { title: "注册时间", render: row => row.joinedAt },
          { title: "状态", render: row => <StatusPill status={row.label} /> },
          { title: "操作", render: row => <>
            {canAdjustPoints && <LinkButton label="调整积分" onClick={() => { setAmount(""); setReason(""); setTarget({ id: row.id, name: row.name }); }} />}
            {canManage && <LinkButton label={row.status === "DISABLED" ? "启用" : "禁用"} onClick={() => setTarget({ id: row.id, name: row.name, status: row.status === "DISABLED" ? "ACTIVE" : "DISABLED" })} />}
          </> },
        ]} rows={list.paged} rowKey={row => row.id} />
        <AdminPager total={list.rows.length} page={list.page} size={PAGE_SIZE} onPage={list.setPage} />
      </AdminCard>
      <AdminModal open={!!target} title={target?.status ? "更改居民状态" : "调整居民积分"} onClose={() => { if (!pending) setTarget(null); }} onSave={pending ? undefined : save}>
        {target?.status ? <p>确认{target.status === "ACTIVE" ? "启用" : "禁用"}居民「{target.name}」？</p> : <>
          <p>居民：{target?.name}</p>
          <AdminFormField label="积分变动（正数增加，负数扣减）"><input type="number" min={-100000} max={100000} step={1} value={amount} onChange={event => setAmount(event.target.value)} /></AdminFormField>
          <AdminFormField label="调整原因"><input value={reason} maxLength={100} onChange={event => setReason(event.target.value)} /></AdminFormField>
        </>}
        {flash && !flash.ok && <AdminFlash flash={flash} />}
      </AdminModal>
    </>
  );
}

/* ---------------- 志愿服务项目 ---------------- */

type ServiceForm = {
  id: string;
  title: string;
  category: string;
  description: string;
  time: string;
  location: string;
  duration: string;
  points: number;
  capacity: number;
  requirements: string;
  image: string;
};

const emptyServiceForm: ServiceForm = {
  id: "",
  title: "",
  category: "环境保护",
  description: "",
  time: "",
  location: "",
  duration: "",
  points: 50,
  capacity: 20,
  requirements: "",
  image: "",
};

export function ServicesAdmin() {
  const {
    services,
    state,
    addService,
    updateService,
    removeService,
  } = useAdminCommunity();
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [detail, setDetail] = useState<CommunityService | null>(null);
  const [form, setForm] = useState<ServiceForm>(emptyServiceForm);
  const { flash, setFlash } = useFlash();

  // services 已包含后台新增项目；标记哪些是后台新增以便编辑/删除
  const customIds = new Set(state.customServices.map(item => item.id));
  const all = services.map(item => ({ ...item, online: item.active !== false }));
  const list = useList(
    all,
    (row, keyword, status) =>
      (status === "全部" || (status === "已上架" ? row.online : !row.online)) &&
      `${row.title}${row.category}${row.location}`.includes(keyword)
  );

  const openCreate = () => {
    setForm({ ...emptyServiceForm });
    setOpen(true);
  };
  const openEdit = (row: CommunityService) => {
    setForm({
      id: row.id,
      title: row.title,
      category: row.category,
      description: row.description || "",
      time: row.time || "",
      location: row.location || "",
      duration: row.duration || "",
      points: row.points,
      capacity: row.capacity,
      requirements: (row.requirements || []).join("\n"),
      image: row.image || "",
    });
    setOpen(true);
  };
  const readImage = async (file?: File) => {
    if (!file || uploading) return;
    setUploading(true);
    setFlash(null);
    try {
      const image = await uploadAdminImage(file);
      setForm(prev => ({ ...prev, image }));
    } catch (error) { setFlash({ ok: false, text: getErrorMessage(error) }); }
    finally { setUploading(false); }
  };
  const save = async () => {
    const payload = {
      title: form.title,
      category: form.category,
      description: form.description.trim(),
      time: form.time.trim(),
      location: form.location.trim(),
      duration: form.duration.trim(),
      points: form.points,
      capacity: form.capacity,
      requirements: form.requirements
        .split("\n")
        .map(line => line.trim())
        .filter(Boolean),
      image: form.image.trim() || undefined,
    };
    const result = await (form.id ? updateService(form.id, payload) : addService(payload));
    setFlash(toFlash(result));
    if (result.ok) {
      setOpen(false);
      setForm({ ...emptyServiceForm });
    }
  };
  const remove = async (id: string) => {
    setFlash(toFlash(await removeService(id)));
  };

  return (
    <>
      <AdminFlash flash={flash} />
      <FilterBar
        fields={filterFields(list.keyword, list.setKeyword, list.status, list.setStatus, ["已上架", "已下架"], "服务名称", "输入服务名称或地点")}
        onSearch={list.apply}
        onReset={list.reset}
      />
      <AdminCard
        title="服务项目管理"
        desc="维护小程序「志愿服务」页的服务目录、图片、详情、积分与名额"
        action={<AdminButton onClick={openCreate}><Plus size={14} /> 新增服务</AdminButton>}
      >
        <AdminTable
          columns={[
            { title: "封面", render: (row: (typeof all)[number] & { online: boolean }) => row.image ? <img className="admin-thumb" src={row.image} alt="封面" /> : <span className="admin-muted">无图</span> },
            { title: "服务名称", render: (row: (typeof all)[number] & { online: boolean }) => <><span className="cell-title">{row.title}</span><span className="cell-sub">{row.category} · {row.duration || "未设时长"}</span></> },
            { title: "服务时间", render: (row: (typeof all)[number] & { online: boolean }) => row.time || "待设置" },
            { title: "地点", render: (row: (typeof all)[number] & { online: boolean }) => row.location || "待设置" },
            { title: "积分", render: (row: (typeof all)[number] & { online: boolean }) => <span className="cell-strong">+{row.points}</span> },
            { title: "名额", render: (row: (typeof all)[number] & { online: boolean }) => `${row.enrolled} / ${row.capacity}` },
            { title: "状态", render: (row: (typeof all)[number] & { online: boolean }) => <StatusPill status={row.online ? "已发布" : "已下架"} /> },
            {
              title: "操作",
              render: (row: (typeof all)[number] & { online: boolean }) => (
                <>
                  <LinkButton label="详情" onClick={() => setDetail(row)} />
                  {customIds.has(row.id) && <LinkButton label="编辑" onClick={() => openEdit(row)} />}
                  {customIds.has(row.id) && <LinkButton label="删除" tone="danger" onClick={() => remove(row.id)} />}
                  <LinkButton
                    label={row.online ? "下架" : "上架"}
                    tone={row.online ? "danger" : "primary"}
                    onClick={async () => setFlash(toFlash(await updateService(row.id, { active: !row.online })))}
                  />
                </>
              ),
            },
          ]}
          rows={list.paged}
          rowKey={row => row.id}
        />
        <AdminPager total={list.rows.length} page={list.page} size={PAGE_SIZE} onPage={list.setPage} />
        <p className="admin-table-note">共 {services.length} 个服务项目。下架后居民端不再开放报名。</p>
      </AdminCard>

      <AdminModal open={open} title={form.id ? "编辑服务项目" : "新增服务项目"} onClose={() => { if (!uploading) setOpen(false); }} onSave={uploading ? undefined : save}>
        <div className="admin-form-field">
          <span>封面图片（上传或填写图片地址）</span>
          <div className="admin-image-picker">
            <div className="admin-image-preview">
              {form.image ? <img src={form.image} alt="封面预览" /> : <span>暂无封面</span>}
            </div>
            <div className="admin-image-controls">
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading} onChange={e => { void readImage(e.target.files?.[0]); e.target.value = ""; }} />
              {uploading && <span>正在上传图片…</span>}
              {flash && !flash.ok && <AdminFlash flash={flash} />}
              <input value={form.image.startsWith("data:") ? "" : form.image} onChange={e => setForm({ ...form, image: e.target.value })} placeholder="或粘贴图片 URL" />
              {form.image && <button type="button" className="admin-link-btn is-danger" onClick={() => setForm({ ...form, image: "" })}>清除图片</button>}
            </div>
          </div>
        </div>
        <div className="admin-inline-form">
          <AdminFormField label="服务名称"><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="例如 社区花园养护" /></AdminFormField>
          <AdminFormField label="分类"><select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{["环境保护", "邻里关爱", "文化服务", "助老帮扶", "社区服务"].map(i => <option key={i}>{i}</option>)}</select></AdminFormField>
          <AdminFormField label="服务时间"><input value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} placeholder="例如 2026-12-20 09:00" /></AdminFormField>
          <AdminFormField label="服务地点"><input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} /></AdminFormField>
          <AdminFormField label="服务时长"><input value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} placeholder="例如 2 小时" /></AdminFormField>
          <AdminFormField label="积分"><input type="number" value={form.points} onChange={e => setForm({ ...form, points: Number(e.target.value) || 0 })} /></AdminFormField>
          <AdminFormField label="名额"><input type="number" value={form.capacity} onChange={e => setForm({ ...form, capacity: Number(e.target.value) || 0 })} /></AdminFormField>
        </div>
        <AdminFormField label="服务详情简介（展示在居民端详情页）"><textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="介绍这项服务的内容与意义" /></AdminFormField>
        <AdminFormField label="参与说明 / 要求（每行一条）"><textarea value={form.requirements} onChange={e => setForm({ ...form, requirements: e.target.value })} placeholder={"准时到达集合地点\n服从现场工作人员安排"} /></AdminFormField>
      </AdminModal>

      <AdminModal open={!!detail} title="服务项目详情" onClose={() => setDetail(null)}>
        {detail && (
          <div className="admin-service-detail">
            {detail.image && <img className="admin-detail-cover" src={detail.image} alt="服务封面" />}
            <h3>{detail.title}</h3>
            <p className="admin-modal-copy">{detail.description || "暂无详情简介"}</p>
            <div className="admin-detail-facts">
              <span>分类：{detail.category}</span>
              <span>时间：{detail.time || "待设置"}</span>
              <span>地点：{detail.location || "待设置"}</span>
              <span>时长：{detail.duration || "未设置"}</span>
              <span>积分：+{detail.points}</span>
              <span>名额：{detail.capacity}</span>
            </div>
            {detail.requirements?.length > 0 && (
              <ul className="admin-detail-requirements">
                {detail.requirements.map((req, i) => <li key={i}>{req}</li>)}
              </ul>
            )}
          </div>
        )}
      </AdminModal>
    </>
  );
}

/* ---------------- 服务记录 ---------------- */

export function RecordsAdmin() {
  const { state, services, completeService } = useAdminCommunity();
  const { flash, setFlash } = useFlash();
  const source = state.serviceRecords.map(record => {
    const service = services.find(item => item.id === record.serviceId);
    return { ...record, title: service?.title ?? record.serviceId, points: service?.points ?? 0 };
  });
  const list = useList(
    source,
    (row, keyword, status) =>
      (status === "全部" || row.status === status) && row.title.includes(keyword)
  );
  return (
    <>
      <AdminFlash flash={flash} />
      <div className="admin-stat-grid is-three">
        <AdminStat label="报名记录" value={state.serviceRecords.length} />
        <AdminStat label="已完成" value={state.serviceRecords.filter(r => r.status === "completed").length} tone="green" />
        <AdminStat label="待参加" value={state.serviceRecords.filter(r => r.status === "registered").length} tone="amber" />
      </div>
      <FilterBar fields={filterFields(list.keyword, list.setKeyword, list.status, list.setStatus, ["registered", "completed", "cancelled"], "服务项目", "输入服务名称")} onSearch={list.apply} onReset={list.reset} />
      <AdminCard title="服务记录" desc="报名、完成与积分发放记录">
        <AdminTable
          columns={[
            { title: "服务项目", render: (r: (typeof source)[number]) => <span className="cell-title">{r.title}</span> },
            { title: "居民", render: (r: (typeof source)[number]) => r.residentName || "—" },
            { title: "报名时间", render: (r: (typeof source)[number]) => r.date },
            { title: "积分", render: (r: (typeof source)[number]) => <span className="cell-strong">+{r.points}</span> },
            { title: "状态", render: (r: (typeof source)[number]) => <StatusPill status={r.status === "completed" ? "已完成" : r.status === "cancelled" ? "已取消" : "待响应"} /> },
            {
              title: "操作",
              render: (r: (typeof source)[number]) => r.status === "completed" ? (
                <span className="admin-muted">已结算</span>
              ) : r.status === "cancelled" ? (
                <span className="admin-muted">不可结算</span>
              ) : (
                <LinkButton label="确认完成并发积分" onClick={async () => {
                  const result = await completeService(r.id ?? "");
                  setFlash({ ok: result.ok, text: result.message });
                }} />
              ),
            },
          ]}
          rows={list.paged}
          rowKey={r => r.id ?? r.serviceId}
        />
        <AdminPager total={list.rows.length} page={list.page} size={PAGE_SIZE} onPage={list.setPage} />
      </AdminCard>
    </>
  );
}

/* ---------------- 服务需求 ---------------- */

export function NeedsAdmin() {
  const { state, review } = useAdminCommunity();
  const { flash, setFlash } = useFlash();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [approveId, setApproveId] = useState<string | null>(null);
  const [approvePoints, setApprovePoints] = useState(50);
  const list = useList(
    state.needs,
    (row, keyword, status) =>
      (status === "全部" || row.status === status) &&
      `${row.title}${row.requester}${row.category}`.includes(keyword)
  );
  const act = async (id: string, next: "已驳回" | "已下架") => {
    const result = await review("need", id, next);
    setFlash({ ok: result.ok, text: result.message });
  };
  // 审核通过时由工作人员核定积分。
  const openApprove = (id: string) => {
    setApprovePoints(50);
    setApproveId(id);
  };
  const confirmApprove = async () => {
    if (!approveId) return;
    if (!Number.isFinite(approvePoints) || approvePoints <= 0) {
      setFlash({ ok: false, text: "请填写大于 0 的核定积分。" });
      return;
    }
    const result = await review(
      "need",
      approveId,
      "待响应",
      undefined,
      Math.floor(approvePoints)
    );
    setFlash({ ok: result.ok, text: result.message });
    if (result.ok) setApproveId(null);
  };
  const approveTarget = state.needs.find(need => need.id === approveId);
  const detail = state.needs.find(need => need.id === detailId);
  const needStatusText: Record<string, string> = {
    待审核: "居民已提交，等待社区审核发布。",
    待响应: "已发布，正在等待志愿者响应。",
    处理中: "志愿者已响应，服务正在处理中。",
    已完成: "服务已完成，积分已发放给完成人员。",
    已驳回: "需求已被驳回，不再展示。",
    已下架: "需求已下架，不再展示。",
  };
  return (
    <>
      <AdminFlash flash={flash} />
      <div className="admin-stat-grid is-three">
        <AdminStat label="需求总数" value={state.needs.length} />
        <AdminStat label="待审核" value={state.needs.filter(n => n.status === "待审核").length} tone="amber" />
        <AdminStat label="处理中" value={state.needs.filter(n => n.status === "处理中").length} tone="blue" />
      </div>
      <FilterBar fields={filterFields(list.keyword, list.setKeyword, list.status, list.setStatus, ["待审核", "待响应", "处理中", "已完成", "已驳回", "已下架"], "需求标题", "输入需求标题或发布人")} onSearch={list.apply} onReset={list.reset} />
      <AdminCard title="乐龄服务需求" desc="审核居民发布的助餐、助医、维修等需求，可查看完成人员与处理情况">
        <AdminTable
          columns={[
            { title: "需求标题", render: (r: (typeof state.needs)[number]) => <><span className="cell-title">{r.title}</span><span className="cell-sub">{r.description}</span></> },
            { title: "分类", render: (r: (typeof state.needs)[number]) => r.category },
            { title: "发布人", render: (r: (typeof state.needs)[number]) => r.requester },
            { title: "完成人员", render: (r: (typeof state.needs)[number]) => r.responder ? <span className="cell-strong">{r.responder}</span> : <span className="admin-muted">暂无</span> },
            { title: "积分", render: (r: (typeof state.needs)[number]) => r.status === "待审核" ? <span className="admin-muted">待核定</span> : <span className="cell-strong">+{r.points}</span> },
            { title: "状态", render: (r: (typeof state.needs)[number]) => <StatusPill status={r.status} /> },
            {
              title: "操作",
              render: (r: (typeof state.needs)[number]) => (
                <>
                  <LinkButton label="查看" onClick={() => setDetailId(r.id)} />
                  {r.status === "待审核" && <LinkButton label="通过并核定积分" onClick={() => openApprove(r.id)} />}
                  {r.status !== "已驳回" && r.status !== "已下架" && <LinkButton label="驳回" tone="danger" onClick={() => act(r.id, "已驳回")} />}
                  {(r.status === "待响应" || r.status === "处理中" || r.status === "已完成") && <LinkButton label="下架" tone="danger" onClick={() => act(r.id, "已下架")} />}
                </>
              ),
            },
          ]}
          rows={list.paged}
          rowKey={r => r.id}
        />
        <AdminPager total={list.rows.length} page={list.page} size={PAGE_SIZE} onPage={list.setPage} />
      </AdminCard>
      <AdminModal open={!!detail} title="服务需求详情" onClose={() => setDetailId(null)}>
        {detail && (
          <div className="admin-service-detail">
            <h3>{detail.title}</h3>
            <p className="admin-modal-copy">{detail.description || "暂无需求说明"}</p>
            <div className="admin-detail-facts">
              <span>分类：{detail.category}</span>
              <span>发布人：{detail.requester}</span>
              <span>期望时间：{detail.expectTime}</span>
              <span>积分奖励：{detail.status === "待审核" ? "待核定" : `+${detail.points}`}</span>
              <span>提交日期：{detail.date}</span>
              <span>处理状态：{detail.status}</span>
            </div>
            <div className="admin-need-completion">
              <div className="admin-need-completion-row">
                <span>完成人员</span>
                <strong>{detail.responder || "暂无（尚未有志愿者响应）"}</strong>
              </div>
              <div className="admin-need-completion-row">
                <span>完成情况</span>
                <strong>{needStatusText[detail.status] || "处理中"}</strong>
              </div>
              {detail.completionNote && (
                <div className="admin-need-completion-row">
                  <span>完成说明</span>
                  <strong>{detail.completionNote}</strong>
                </div>
              )}
              {detail.completionImage && (
                <div className="admin-need-completion-row admin-need-completion-proof">
                  <span>完成图片</span>
                  <img src={detail.completionImage} alt="服务完成图片" />
                </div>
              )}
            </div>
          </div>
        )}
      </AdminModal>
      <AdminModal
        open={!!approveTarget}
        title="审核通过并核定积分"
        onClose={() => setApproveId(null)}
        onSave={confirmApprove}
      >
        {approveTarget && (
          <div className="admin-inline-form">
            <p className="admin-modal-copy">
              「{approveTarget.title}」通过后将对邻里公开，服务完成后按核定积分发放给志愿者。
            </p>
            <AdminFormField label="核定积分（分）">
              <input
                type="number"
                min={1}
                step={1}
                value={approvePoints}
                onChange={e => setApprovePoints(Number(e.target.value) || 0)}
              />
            </AdminFormField>
          </div>
        )}
      </AdminModal>
    </>
  );
}

/* ---------------- 内容审核 ---------------- */

export function ContentAdmin() {
  const { state, review } = useAdminCommunity();
  const [tab, setTab] = useState<"动态" | "评论">("动态");
  const [detailId, setDetailId] = useState<string | null>(null);
  const { flash, setFlash } = useFlash();
  const detailPost = state.posts.find(post => post.id === detailId);
  const posts = state.posts.map(post => ({
    ...post,
    // 动态无需审核：已发布及历史待审核均视为已上架，驳回与下架视为已下架。
    displayStatus: post.status === "已下架" || post.status === "已驳回" ? "已下架" : "已上架",
  }));
  const comments = posts.flatMap(post =>
    post.comments.map(comment => ({
      ...comment,
      postId: post.id,
      postTitle: post.content.slice(0, 16),
      // 评论无需审核：已发布及历史待审核均视为已上架，其余视为已下架。
      displayStatus: comment.status === "已下架" || comment.status === "已驳回" ? "已下架" : "已上架",
    }))
  );
  const list = useList(
    (tab === "动态" ? posts : comments) as unknown as { id: string; content: string; author: string; status: string; displayStatus?: string }[],
    (row, keyword, status) => {
      const rowStatus = row.displayStatus ?? row.status;
      return (
        (status === "全部" || rowStatus === status) &&
        `${row.content}${row.author}`.includes(keyword)
      );
    }
  );
  return (
    <>
      <AdminFlash flash={flash} />
      <div className="admin-tabs-inline">
        {(["动态", "评论"] as const).map(item => (
          <button key={item} className={tab === item ? "active" : ""} onClick={() => { setTab(item); list.reset(); }}>{item === "动态" ? "邻里动态管理" : "评论管理"}</button>
        ))}
      </div>
      <FilterBar fields={filterFields(list.keyword, list.setKeyword, list.status, list.setStatus, ["已上架", "已下架"], "内容关键词", "输入内容或作者")} onSearch={list.apply} onReset={list.reset} />
      <AdminCard title={tab === "动态" ? "邻里动态管理" : "评论管理"} desc={tab === "动态" ? "居民发布的动态直接展示，可按需上架或下架" : "评论无需审核，可直接上架或下架"}>
        {tab === "动态" ? (
          <AdminTable
            columns={[
              { title: "动态内容", render: (r: (typeof posts)[number]) => <><span className="cell-title">{r.content.slice(0, 30)}</span><span className="cell-sub">{r.author} · {r.date}</span></> },
              { title: "点赞", render: (r: (typeof posts)[number]) => r.likes },
              { title: "评论", render: (r: (typeof posts)[number]) => r.comments.length },
              { title: "状态", render: (r: (typeof posts)[number]) => <StatusPill status={r.displayStatus} /> },
              { title: "操作", render: (r: (typeof posts)[number]) => (
                <>
                  <LinkButton label="详情" onClick={() => setDetailId(r.id)} />
                  {r.displayStatus === "已下架" ? (
                    <LinkButton label="上架" tone="primary" onClick={async () => setFlash(toFlash(await review("post", r.id, "已发布")))} />
                  ) : (
                    <LinkButton label="下架" tone="danger" onClick={async () => setFlash(toFlash(await review("post", r.id, "已下架")))} />
                  )}
                </>
              ) },
            ]}
            rows={list.paged as unknown as (typeof posts)}
            rowKey={r => r.id}
          />
        ) : (
          <AdminTable
            columns={[
              { title: "评论内容", render: (r: (typeof comments)[number]) => <><span className="cell-title">{r.content}</span><span className="cell-sub">来自动态：{r.postTitle}</span></> },
              { title: "作者", render: (r: (typeof comments)[number]) => r.author },
              { title: "状态", render: (r: (typeof comments)[number]) => <StatusPill status={r.displayStatus} /> },
              { title: "操作", render: (r: (typeof comments)[number]) => (
                <>
                  {r.displayStatus === "已下架" ? (
                    <LinkButton label="上架" tone="primary" onClick={async () => setFlash(toFlash(await review("comment", r.id, "已发布", r.postId)))} />
                  ) : (
                    <LinkButton label="下架" tone="danger" onClick={async () => setFlash(toFlash(await review("comment", r.id, "已下架", r.postId)))} />
                  )}
                </>
              ) },
            ]}
            rows={list.paged as unknown as (typeof comments)}
            rowKey={r => r.id}
          />
        )}
        <AdminPager total={list.rows.length} page={list.page} size={PAGE_SIZE} onPage={list.setPage} />
      </AdminCard>

      <AdminModal open={!!detailPost} title="邻里动态详情" onClose={() => setDetailId(null)}>
        {detailPost && (
          <div className="admin-service-detail">
            <div className="admin-detail-facts">
              <span>发布人：{detailPost.author}</span>
              <span>日期：{detailPost.date}</span>
              <span>获赞：{detailPost.likes}</span>
              <span>状态：<StatusPill status={detailPost.status} /></span>
            </div>
            <p className="admin-modal-copy">{detailPost.content || "暂无内容"}</p>
            {detailPost.image && (
              <img className="admin-row-image" src={detailPost.image} alt="动态配图" />
            )}
            <div className="admin-detail-subtitle">评论（{detailPost.comments.length}）</div>
            {detailPost.comments.length === 0 ? (
              <p className="admin-muted">暂无评论</p>
            ) : (
              <div className="admin-comment-list">
                {detailPost.comments.map(comment => (
                  <div className="admin-comment-item" key={comment.id}>
                    <div className="admin-comment-head">
                      <strong>{comment.author}</strong>
                      <StatusPill status={comment.status} />
                    </div>
                    <p>{comment.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </AdminModal>
    </>
  );
}

function toFlash(result: { ok: boolean; message: string }) {
  return { ok: result.ok, text: result.message };
}

/* ---------------- 社区活动 ---------------- */

export function ActivitiesAdmin() {
  const { activities, state, publishActivity, updateActivity, saveActivityArticle } = useAdminCommunity();
  const { flash, setFlash } = useFlash();
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [detailFor, setDetailFor] = useState<string | null>(null);
  const [articleFor, setArticleFor] = useState<{
    id: string;
    title: string;
    content: string;
  } | null>(null);
  const [form, setForm] = useState({ title: "", type: "志愿活动", date: "", location: "", quota: 30, points: 50, costPoints: 0, description: "", image: "" });
  const list = useList(
    activities,
    (row, keyword, status) =>
      (status === "全部" || row.status === status) &&
      `${row.title}${row.location}`.includes(keyword)
  );
  const [ending, setEnding] = useState(false);
  const detailActivity = activities.find(item => item.id === detailFor);
  const endActivity = async () => {
    if (!detailActivity || ending || detailActivity.status === "已结束") return;
    setEnding(true);
    try { setFlash(toFlash(await updateActivity(detailActivity.id, { status: "已结束" }))); }
    finally { setEnding(false); }
  };
  const readImage = async (file?: File) => {
    if (!file || uploading) return;
    setUploading(true);
    setFlash(null);
    try {
      const image = await uploadAdminImage(file);
      setForm(prev => ({ ...prev, image }));
    } catch (error) { setFlash({ ok: false, text: getErrorMessage(error) }); }
    finally { setUploading(false); }
  };
  const add = async () => {
    if (!form.title.trim() || !form.date.trim() || !form.location.trim() || form.quota < 1) {
      setFlash({ ok: false, text: "请填写活动名称、时间、地点及有效名额。" });
      return;
    }
    const result = await publishActivity({
      ...form,
      type: form.type as "志愿活动" | "文化活动",
      description: form.description.trim() || "社区工作人员发布的活动。",
      image: form.image.trim() || undefined,
    });
    setFlash(toFlash(result));
    if (result.ok) { setOpen(false); setForm({ title: "", type: "志愿活动", date: "", location: "", quota: 30, points: 50, costPoints: 0, description: "", image: "" }); }
  };
  return (
    <>
      <AdminFlash flash={flash} />
      <div className="admin-stat-grid is-three">
        <AdminStat label="活动总数" value={activities.length} />
        <AdminStat label="报名人次" value={state.activitySignupRecords.length} tone="blue" />
        <AdminStat label="已结束" value={activities.filter(a => a.status === "已结束").length} tone="amber" />
      </div>
      <FilterBar fields={filterFields(list.keyword, list.setKeyword, list.status, list.setStatus, ["报名中", "节目征集中", "已结束"], "活动名称", "输入活动名称或地点")} onSearch={list.apply} onReset={list.reset} />
      <AdminCard title="社区活动列表" desc="活动发布、报名进度与状态跟踪" action={<AdminButton onClick={() => setOpen(true)}><Plus size={14} /> 发布活动</AdminButton>}>
        <AdminTable
          columns={[
            { title: "封面", render: (r: (typeof activities)[number]) => r.image ? <img className="admin-thumb" src={r.image} alt="封面" /> : <span className="admin-muted">无图</span> },
            { title: "活动名称", render: (r: (typeof activities)[number]) => <><span className="cell-title">{r.title}</span><span className="cell-sub">{r.type}</span></> },
            { title: "活动时间", render: (r: (typeof activities)[number]) => r.date },
            { title: "地点", render: (r: (typeof activities)[number]) => r.location },
            { title: "报名", render: (r: (typeof activities)[number]) => `${r.enrolled} / ${r.quota}` },
            {
              title: "积分",
              render: (r: (typeof activities)[number]) => (
                <span className="cell-strong">
                  {r.points > 0 ? `+${r.points}` : ""}
                  {Number(r.costPoints ?? 0) > 0 ? ` -${r.costPoints}报名` : ""}
                  {r.points === 0 && !r.costPoints ? "—" : ""}
                </span>
              ),
            },
            { title: "状态", render: (r: (typeof activities)[number]) => <StatusPill status={r.status} /> },
            {
              title: "活动回顾",
              render: (r: (typeof activities)[number]) =>
                r.status === "已结束" ? (
                  <LinkButton
                    label="编辑回顾"
                    onClick={() =>
                      setArticleFor({ id: r.id, title: r.title, content: r.article ?? "" })
                    }
                  />
                ) : (
                  <span className="admin-muted">—</span>
                ),
            },
            {
              title: "操作",
              render: (r: (typeof activities)[number]) => (
                <LinkButton label="查看详情" onClick={() => setDetailFor(r.id)} />
              ),
            },
          ]}
          rows={list.paged}
          rowKey={r => r.id}
        />
        <AdminPager total={list.rows.length} page={list.page} size={PAGE_SIZE} onPage={list.setPage} />
      </AdminCard>
      <AdminModal open={open} title="发布社区活动" onClose={() => { if (!uploading) setOpen(false); }} onSave={uploading ? undefined : add}>
        <div className="admin-inline-form">
          <AdminFormField label="活动名称"><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></AdminFormField>
          <AdminFormField label="活动类型"><select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}><option>志愿活动</option><option>文化活动</option></select></AdminFormField>
          <AdminFormField label="活动时间"><input value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} placeholder="例如 2026-12-20 14:00" /></AdminFormField>
          <AdminFormField label="活动地点"><input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} /></AdminFormField>
          <AdminFormField label="名额"><input type="number" value={form.quota} onChange={e => setForm({ ...form, quota: Number(e.target.value) || 0 })} /></AdminFormField>
          <AdminFormField label="参与积分"><input type="number" value={form.points} onChange={e => setForm({ ...form, points: Number(e.target.value) || 0 })} /></AdminFormField>
          <AdminFormField label="报名扣减积分"><input type="number" min={0} value={form.costPoints} onChange={e => setForm({ ...form, costPoints: Number(e.target.value) || 0 })} /></AdminFormField>
        </div>
        <AdminFormField label="封面图片（上传或填写图片地址）">
          <div className="admin-image-picker">
            <div className="admin-image-preview">{form.image ? <img src={form.image} alt="封面预览" /> : <span>暂无封面</span>}</div>
            <div className="admin-image-controls">
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading} onChange={e => { void readImage(e.target.files?.[0]); e.target.value = ""; }} />
              {uploading && <span>正在上传图片…</span>}
              {flash && !flash.ok && <AdminFlash flash={flash} />}
              <input value={form.image.startsWith("data:") ? "" : form.image} onChange={e => setForm({ ...form, image: e.target.value })} placeholder="或粘贴图片 URL" />
              {form.image && <button type="button" className="admin-link-btn is-danger" onClick={() => setForm({ ...form, image: "" })}>清除图片</button>}
            </div>
          </div>
        </AdminFormField>
        <AdminFormField label="活动详情简介"><textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="介绍活动内容与安排" /></AdminFormField>
      </AdminModal>
      <AdminModal
        open={!!articleFor}
        title={`编辑活动回顾 · ${articleFor?.title ?? ""}`}
        onClose={() => setArticleFor(null)}
        onSave={async () => {
          if (!articleFor) return;
          const result = await saveActivityArticle(articleFor.id, articleFor.content);
          setFlash(toFlash(result));
          if (result.ok) setArticleFor(null);
        }}
      >
        <AdminFormField label="回顾正文（富文本，居民端以公众号文章样式只读展示）">
          <RichTextEditor
            value={articleFor?.content ?? ""}
            onChange={html =>
              setArticleFor(prev => (prev ? { ...prev, content: html } : prev))
            }
          />
        </AdminFormField>
      </AdminModal>
      <AdminModal open={!!detailActivity} title="活动详情与报名人员" onClose={() => setDetailFor(null)}>
        {detailActivity && (
          <div className="admin-service-detail">
            <h3>{detailActivity.title}</h3>
            <p className="admin-modal-copy">{detailActivity.description || "暂无活动简介"}</p>
            <div className="admin-detail-facts">
              <span>类型：{detailActivity.type}</span>
              <span>时间：{detailActivity.date}</span>
              <span>地点：{detailActivity.location}</span>
              <span>名额：{detailActivity.enrolled} / {detailActivity.quota}</span>
              <span>积分：{detailActivity.points > 0 ? `+${detailActivity.points}` : "—"}{Number(detailActivity.costPoints ?? 0) > 0 ? ` · -${detailActivity.costPoints}报名` : ""}</span>
              <span>状态：<StatusPill status={detailActivity.status} /></span>
            </div>
            <div className="admin-detail-subtitle">报名人员</div>
            <AdminTable columns={[
              { title: "居民", render: (row: (typeof state.activitySignupRecords)[number]) => row.residentName },
              { title: "手机号", render: row => row.residentPhone || "—" },
              { title: "报名时间", render: row => row.date },
              { title: "报名备注", render: row => row.note || "—" },
            ]} rows={state.activitySignupRecords.filter(row => row.activityId === detailActivity.id)} rowKey={row => row.id} />
            {detailActivity.status !== "已结束" && <AdminButton disabled={ending} onClick={() => {
              if (window.confirm("结束后居民不能继续报名，确定结束活动？")) void endActivity();
            }}>结束活动</AdminButton>}
            <AdminFlash flash={flash} />
          </div>
        )}
      </AdminModal>
    </>
  );
}

/* ---------------- 积分流水 ---------------- */

export function PointsAdmin() {
  const { state } = useAdminCommunity();
  const source = state.transactions;
  const list = useList(source, (row, keyword, status) =>
    (status === "全部" || (status === "获得积分" ? row.amount > 0 : row.amount < 0)) &&
    `${row.title}${row.residentName ?? ""}${row.id}`.includes(keyword.trim())
  );
  return (
    <>
      <div className="admin-stat-grid is-three">
        <AdminStat label="当前可用积分" value={state.balance} />
        <AdminStat label="累计获得" value={state.totalEarned} tone="green" />
        <AdminStat label="累计使用" value={state.totalSpent} tone="amber" />
      </div>
      <FilterBar fields={filterFields(list.keyword, list.setKeyword, list.status, list.setStatus, ["获得积分", "使用积分"], "流水 / 居民", "输入标题、居民姓名或流水号")} onSearch={list.apply} onReset={list.reset} />
      <AdminCard title="积分流水" desc="最近 500 条居民积分收支明细">
        <AdminTable
          columns={[
            { title: "流水标题", render: (r: (typeof source)[number]) => <span className="cell-title">{r.title}</span> },
            { title: "居民", render: r => r.residentName || "—" },
            { title: "类型", render: r => r.amount > 0 ? "获得积分" : "使用积分" },
            { title: "变动后余额", render: r => r.balanceAfter ?? "—" },
            { title: "积分变动", render: (r: (typeof source)[number]) => <span className={r.amount > 0 ? "cell-strong" : "admin-danger"}>{r.amount > 0 ? "+" : ""}{r.amount}</span> },
            { title: "时间", render: (r: (typeof source)[number]) => r.date },
            { title: "流水号", render: (r: (typeof source)[number]) => r.id },
          ]}
          rows={list.paged}
          rowKey={r => r.id}
        />
        <AdminPager total={list.rows.length} page={list.page} size={PAGE_SIZE} onPage={list.setPage} />
      </AdminCard>
    </>
  );
}

/* ---------------- 兑换权益 ---------------- */

type RewardForm = {
  id: string;
  title: string;
  category: "合作商家" | "公共活动" | "公共服务";
  provider: string;
  points: number;
  stock: number;
  description: string;
  rulesText: string;
  image: string;
};

const emptyRewardForm: RewardForm = {
  id: "",
  title: "",
  category: "公共服务",
  provider: "",
  points: 60,
  stock: 20,
  description: "",
  rulesText: "",
  image: "",
};

export function RewardsAdmin() {
  const { rewards, state, addReward, updateReward, removeReward } = useAdminCommunity();
  const { flash, setFlash } = useFlash();
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [form, setForm] = useState<RewardForm>(emptyRewardForm);
  const source = rewards.map(item => ({
    ...item,
    claimed: state.orders.filter(order => order.rewardId === item.id).length,
    online: item.active !== false,
  }));
  const detailReward = source.find(item => item.id === detailId);
  const list = useList(source, (row, keyword, status) =>
    (status === "全部" || (status === "已上架" ? row.online : !row.online)) &&
    `${row.title}${row.provider}`.includes(keyword)
  );
  const customIds = new Set(state.customRewards.map(item => item.id));

  const openCreate = () => {
    setForm({ ...emptyRewardForm });
    setOpen(true);
  };
  const openEdit = (row: (typeof source)[number]) => {
    setForm({
      id: row.id,
      title: row.title,
      category: row.category,
      provider: row.provider,
      points: row.points,
      stock: row.stock,
      description: row.description,
      rulesText: row.rules.join("\n"),
      image: row.image || "",
    });
    setOpen(true);
  };
  const readImage = async (file?: File) => {
    if (!file || uploading) return;
    setUploading(true);
    setFlash(null);
    try {
      const image = await uploadAdminImage(file);
      setForm(prev => ({ ...prev, image }));
    } catch (error) { setFlash({ ok: false, text: getErrorMessage(error) }); }
    finally { setUploading(false); }
  };
  const save = async () => {
    if (!form.title.trim()) {
      setFlash({ ok: false, text: "请填写权益名称。" });
      return;
    }
    const payload = {
      title: form.title.trim(),
      category: form.category,
      provider: form.provider.trim() || "清水湾社区",
      points: Number(form.points) || 0,
      stock: Number(form.stock) || 0,
      description: form.description.trim(),
      rules: form.rulesText.split("\n").map(line => line.trim()).filter(Boolean),
      image: form.image.trim() || undefined,
      ...(form.id ? { id: form.id } : {}),
    };
    const result = await (form.id ? updateReward(form.id, payload) : addReward(payload));
    setFlash(toFlash(result));
    if (result.ok) {
      setOpen(false);
      setForm({ ...emptyRewardForm });
    }
  };
  const remove = async (id: string) => setFlash(toFlash(await removeReward(id)));

  return (
    <>
      <AdminFlash flash={flash} />
      <FilterBar fields={filterFields(list.keyword, list.setKeyword, list.status, list.setStatus, ["已上架", "已下架"], "权益名称", "输入权益或商家")} onSearch={list.apply} onReset={list.reset} />
      <AdminCard
        title="积分通兑权益"
        desc="新增权益后同步到居民端积分通兑页，可上传封面图"
        action={<AdminButton onClick={openCreate}><Plus size={14} /> 新增权益</AdminButton>}
      >
        <AdminTable
          columns={[
            { title: "封面", render: (r: (typeof source)[number]) => r.image ? <img className="admin-thumb" src={r.image} alt="封面" /> : <span className="admin-muted">无图</span> },
            { title: "权益名称", render: (r: (typeof source)[number]) => <><span className="cell-title">{r.title}</span><span className="cell-sub">{r.provider}</span></> },
            { title: "分类", render: (r: (typeof source)[number]) => r.category },
            { title: "所需积分", render: (r: (typeof source)[number]) => <span className="cell-strong">{r.points}</span> },
            { title: "总库存", render: (r: (typeof source)[number]) => r.stock },
            { title: "已兑换", render: (r: (typeof source)[number]) => r.claimed },
            { title: "状态", render: (r: (typeof source)[number]) => <StatusPill status={r.online ? "已发布" : "已下架"} /> },
            { title: "操作", render: (r: (typeof source)[number]) => (
              <>
                <LinkButton label="详情" onClick={() => setDetailId(r.id)} />
                {customIds.has(r.id) && <LinkButton label="编辑" onClick={() => openEdit(r)} />}
                {customIds.has(r.id) && <LinkButton label="删除" tone="danger" onClick={() => remove(r.id)} />}
                <LinkButton label={r.online ? "下架" : "上架"} tone={r.online ? "danger" : "primary"} onClick={async () => setFlash(toFlash(await updateReward(r.id, { active: !r.online })))} />
              </>
            ) },
          ]}
          rows={list.paged}
          rowKey={r => r.id}
        />
        <AdminPager total={list.rows.length} page={list.page} size={PAGE_SIZE} onPage={list.setPage} />
      </AdminCard>
      <AdminModal open={open} title={form.id ? "编辑权益" : "新增权益"} onClose={() => { if (!uploading) setOpen(false); }} onSave={uploading ? undefined : save}>
        <div className="admin-form-field">
          <span>封面图片（上传或填写图片地址）</span>
          <div className="admin-image-picker">
            <div className="admin-image-preview">
              {form.image ? <img src={form.image} alt="封面预览" /> : <span>暂无封面</span>}
            </div>
            <div className="admin-image-controls">
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading} onChange={e => { void readImage(e.target.files?.[0]); e.target.value = ""; }} />
              {uploading && <span>正在上传图片…</span>}
              {flash && !flash.ok && <AdminFlash flash={flash} />}
              <input value={form.image.startsWith("data:") ? "" : form.image} onChange={e => setForm({ ...form, image: e.target.value })} placeholder="或粘贴图片 URL" />
              {form.image && <button type="button" className="admin-link-btn is-danger" onClick={() => setForm({ ...form, image: "" })}>清除图片</button>}
            </div>
          </div>
        </div>
        <div className="admin-inline-form">
          <AdminFormField label="权益名称"><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="例如：邻里咖啡体验券" /></AdminFormField>
          <AdminFormField label="分类"><select value={form.category} onChange={e => setForm({ ...form, category: e.target.value as RewardForm["category"] })}><option>合作商家</option><option>公共活动</option><option>公共服务</option></select></AdminFormField>
          <AdminFormField label="商家 / 提供方"><input value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })} placeholder="例如：邻里咖啡" /></AdminFormField>
          <AdminFormField label="所需积分"><input type="number" value={form.points} onChange={e => setForm({ ...form, points: Number(e.target.value) || 0 })} /></AdminFormField>
          <AdminFormField label="总库存"><input type="number" value={form.stock} onChange={e => setForm({ ...form, stock: Number(e.target.value) || 0 })} /></AdminFormField>
        </div>
        <AdminFormField label="权益简介"><textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="介绍权益内容" /></AdminFormField>
        <AdminFormField label="使用规则（每行一条）"><textarea value={form.rulesText} onChange={e => setForm({ ...form, rulesText: e.target.value })} placeholder={"每笔订单限兑换1张\n使用规则以页面展示为准"} /></AdminFormField>
      </AdminModal>
      <AdminModal open={!!detailReward} title="权益详情" onClose={() => setDetailId(null)}>
        {detailReward && (
          <div className="admin-service-detail">
            {detailReward.image && <img className="admin-detail-cover" src={detailReward.image} alt="权益封面" />}
            <h3>{detailReward.title}</h3>
            <div className="admin-detail-facts">
              <span>提供方：{detailReward.provider}</span>
              <span>分类：{detailReward.category}</span>
              <span>所需积分：{detailReward.points}</span>
              <span>库存：{detailReward.stock}（已兑换 {detailReward.claimed}）</span>
              <span>状态：{detailReward.online ? "已上架" : "已下架"}</span>
            </div>
            <p className="admin-modal-copy">{detailReward.description || "暂无权益简介"}</p>
            <div className="admin-detail-subtitle">使用规则</div>
            {detailReward.rules.length === 0 ? (
              <p className="admin-muted">暂无使用规则</p>
            ) : (
              <ul className="admin-detail-requirements">
                {detailReward.rules.map((rule, index) => <li key={index}>{rule}</li>)}
              </ul>
            )}
          </div>
        )}
      </AdminModal>
    </>
  );
}

/* ---------------- 兑换记录 ---------------- */

export function OrdersAdmin() {
  const { state, rewards, redeemOrder } = useAdminCommunity();
  const { flash, setFlash } = useFlash();
  const [target, setTarget] = useState<{ id: string; code: string } | null>(null);
  const [pending, setPending] = useState(false);
  const redeem = async () => {
    if (!target || pending) return;
    setPending(true);
    try {
      const result = await redeemOrder(target.id);
      setFlash(toFlash(result));
      if (result.ok) setTarget(null);
    } finally { setPending(false); }
  };
  const source = state.orders.map(order => ({
    ...order,
    title: order.rewardTitle ?? rewards.find(item => item.id === order.rewardId)?.title ?? order.rewardId,
    status: order.status === "used" ? "已使用" : order.status === "cancelled" ? "已取消" : "待使用",
  }));
  const list = useList(source, (row, keyword, status) => (status === "全部" || row.status === status) && `${row.title}${row.code}`.includes(keyword));
  return (
    <>
      <AdminFlash flash={flash} />
      <FilterBar fields={filterFields(list.keyword, list.setKeyword, list.status, list.setStatus, ["待使用", "已使用", "已取消"], "权益 / 兑换码", "输入权益名称或兑换码")} onSearch={list.apply} onReset={list.reset} />
      <AdminCard title="权益兑换记录" desc="兑换码生成与核销记录">
        <AdminTable
          columns={[
            { title: "权益名称", render: (r: (typeof source)[number]) => <span className="cell-title">{r.title}</span> },
            { title: "兑换码", render: (r: (typeof source)[number]) => r.code },
            { title: "居民", render: (r: (typeof source)[number]) => r.residentName ?? "—" },
            { title: "兑换时间", render: (r: (typeof source)[number]) => r.date },
            { title: "状态", render: (r: (typeof source)[number]) => <StatusPill status={r.status} /> },
            { title: "操作", render: (r: (typeof source)[number]) => r.status === "待使用" ? <LinkButton label="核销" onClick={() => { setFlash(null); setTarget(r); }} /> : <span className="admin-muted">—</span> },
          ]}
          rows={list.paged}
          rowKey={r => r.id}
        />
        <AdminPager total={list.rows.length} page={list.page} size={PAGE_SIZE} onPage={list.setPage} />
      </AdminCard>
      <AdminModal open={!!target} title="确认核销" onClose={() => { if (!pending) setTarget(null); }} onSave={pending ? undefined : redeem}>
        <p>确认核销兑换码「{target?.code}」？核销后不能重复使用。</p>
        {flash && !flash.ok && <AdminFlash flash={flash} />}
      </AdminModal>
    </>
  );
}

/* ---------------- 意见反馈管理 ---------------- */

export function TopicsAdmin() {
  const { state, replyFeedback, removeFeedback } = useAdminCommunity();
  const { flash, setFlash } = useFlash();
  const [detail, setDetail] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replyStatus, setReplyStatus] = useState<"处理中" | "已回复" | "已归档">("已回复");

  const source = state.feedbacks;
  const list = useList(
    source,
    (row, keyword, status) =>
      (row.title.includes(keyword) || row.content.includes(keyword)) &&
      (status === "全部" || row.status === status)
  );
  const current = source.find(item => item.id === detail);
  const replyRow = source.find(item => item.id === replyTarget);
  const pendingCount = source.filter(item => item.status === "待处理").length;

  const openReply = (row: (typeof source)[number]) => {
    setReplyTarget(row.id);
    setReplyText(row.reply || "");
    setReplyStatus(row.status === "待处理" ? "已回复" : row.status);
  };
  const saveReply = async () => {
    if (!replyTarget) return;
    const result = await replyFeedback(replyTarget, replyText, replyStatus);
    setFlash(toFlash(result));
    if (result.ok) {
      setReplyTarget(null);
      setReplyText("");
    }
  };
  const remove = async (id: string) => setFlash(toFlash(await removeFeedback(id)));

  return (
    <>
      <AdminFlash flash={flash} />
      <FilterBar
        fields={filterFields(
          list.keyword,
          list.setKeyword,
          list.status,
          list.setStatus,
          ["待处理", "处理中", "已回复", "已归档"],
          "意见标题或内容",
          "输入关键词"
        )}
        onSearch={list.apply}
        onReset={list.reset}
      />
      <AdminCard
        title="居民意见反馈"
        desc={`居民投递到意见箱的意见，逐条查看并回复。当前 ${pendingCount} 条待处理`}
      >
        <AdminTable
          columns={[
            {
              title: "意见标题",
              render: (r: (typeof source)[number]) => (
                <>
                  <span className="cell-title">{r.title}</span>
                  <span className="cell-sub">{r.category}</span>
                </>
              ),
            },
            {
              title: "提交人",
              render: (r: (typeof source)[number]) => r.author,
            },
            {
              title: "状态",
              render: (r: (typeof source)[number]) => (
                <StatusPill status={r.status} />
              ),
            },
            { title: "提交日期", render: (r: (typeof source)[number]) => r.date },
            {
              title: "操作",
              render: (r: (typeof source)[number]) => (
                <>
                  <LinkButton label="查看" onClick={() => setDetail(r.id)} />
                  <LinkButton label="回复" tone="primary" onClick={() => openReply(r)} />
                  <LinkButton label="删除" tone="danger" onClick={() => remove(r.id)} />
                </>
              ),
            },
          ]}
          rows={list.paged}
          rowKey={r => r.id}
        />
        <AdminPager
          total={list.rows.length}
          page={list.page}
          size={PAGE_SIZE}
          onPage={list.setPage}
        />
      </AdminCard>

      <AdminModal
        open={!!current}
        title={current?.title ?? "意见详情"}
        onClose={() => setDetail(null)}
      >
        <div className="admin-inline-form">
          <AdminFormField label="分类">
            <input value={current?.category ?? ""} readOnly />
          </AdminFormField>
          <AdminFormField label="提交人">
            <input value={current?.author ?? ""} readOnly />
          </AdminFormField>
          <AdminFormField label="状态">
            <input value={current?.status ?? ""} readOnly />
          </AdminFormField>
          <AdminFormField label="提交日期">
            <input value={current?.date ?? ""} readOnly />
          </AdminFormField>
        </div>
        <AdminFormField label="意见内容">
          <textarea value={current?.content ?? ""} readOnly rows={4} />
        </AdminFormField>
        <AdminFormField label="社区回复">
          <textarea
            value={current?.reply || ""}
            readOnly
            rows={3}
            placeholder={current?.reply ? "" : "尚未回复"}
          />
        </AdminFormField>
      </AdminModal>

      <AdminModal
        open={!!replyTarget}
        title={`回复意见：${replyRow?.title ?? ""}`}
        onClose={() => setReplyTarget(null)}
        onSave={saveReply}
      >
        <p className="admin-modal-copy">{replyRow?.content}</p>
        <AdminFormField label="回复内容">
          <textarea
            value={replyText}
            onChange={e => setReplyText(e.target.value)}
            rows={4}
            placeholder="填写对居民意见的处理说明或回复"
          />
        </AdminFormField>
        <AdminFormField label="处理状态">
          <select
            value={replyStatus}
            onChange={e =>
              setReplyStatus(
                e.target.value as "处理中" | "已回复" | "已归档"
              )
            }
          >
            <option value="处理中">处理中</option>
            <option value="已回复">已回复</option>
            <option value="已归档">已归档</option>
          </select>
        </AdminFormField>
      </AdminModal>
    </>
  );
}

/* ---------------- 通知公告 ---------------- */

type Notice = { id: string; title: string; date: string; content: string; status: "已发布" | "草稿" };
const emptyNotice = { title: "", content: "", status: "草稿" as Notice["status"] };

export function NoticesAdmin() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(emptyNotice);
  const { flash, setFlash } = useFlash();
  useEffect(() => {
    let active = true;
    void apiRequest<Notice[]>("/admin/notices").then(rows => { if (active) setNotices(rows); })
      .catch(error => { if (active) setFlash({ ok: false, text: getErrorMessage(error) }); });
    return () => { active = false; };
  }, [setFlash]);
  const list = useList(notices, (row, keyword, status) => (status === "全部" || row.status === status) && row.title.includes(keyword));
  const openForm = (row?: Notice) => {
    setEditing(row?.id ?? null);
    setForm(row ? { title: row.title, content: row.content, status: row.status } : emptyNotice);
    setOpen(true);
  };
  const save = async () => {
    if (!form.title.trim()) { setFlash({ ok: false, text: "请填写公告标题。" }); return; }
    try {
      const row = await apiRequest<Notice>(editing ? `/admin/notices/${encodeURIComponent(editing)}` : "/admin/notices", {
        method: editing ? "PATCH" : "POST", body: { ...form, title: form.title.trim() },
      });
      setNotices(prev => editing ? prev.map(item => item.id === row.id ? row : item) : [row, ...prev]);
      setOpen(false);
      setFlash({ ok: true, text: "公告已保存。" });
    } catch (error) { setFlash({ ok: false, text: getErrorMessage(error) }); }
  };
  const remove = async (id: string) => {
    if (!window.confirm("确认删除该公告？")) return;
    try {
      await apiRequest(`/admin/notices/${encodeURIComponent(id)}`, { method: "DELETE" });
      setNotices(prev => prev.filter(item => item.id !== id));
    } catch (error) { setFlash({ ok: false, text: getErrorMessage(error) }); }
  };
  return (
    <>
      <AdminFlash flash={flash} />
      <FilterBar fields={filterFields(list.keyword, list.setKeyword, list.status, list.setStatus, ["已发布", "草稿"], "公告标题", "输入公告标题")} onSearch={list.apply} onReset={list.reset} />
      <AdminCard title="通知公告" desc="居民端「社区通知」内容维护" action={<AdminButton onClick={() => openForm()}><Plus size={14} /> 新增公告</AdminButton>}>
        <AdminTable
          columns={[
            { title: "公告标题", render: (r: Notice) => <><span className="cell-title">{r.title}</span><span className="cell-sub">{r.content}</span></> },
            { title: "发布时间", render: (r: Notice) => r.date },
            { title: "状态", render: (r: Notice) => <StatusPill status={r.status} /> },
            { title: "操作", render: (r: Notice) => (
              <>
                <LinkButton label="编辑" onClick={() => openForm(r)} />
                <LinkButton label="删除" tone="danger" onClick={() => { void remove(r.id); }} />
              </>
            ) },
          ]}
          rows={list.paged}
          rowKey={r => r.id}
        />
        <AdminPager total={list.rows.length} page={list.page} size={PAGE_SIZE} onPage={list.setPage} />
      </AdminCard>
      <AdminModal open={open} title={editing ? "编辑公告" : "新增公告"} onClose={() => setOpen(false)} onSave={save}>
        <AdminFormField label="公告标题"><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></AdminFormField>
        <AdminFormField label="发布状态"><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as Notice["status"] })}><option>草稿</option><option>已发布</option></select></AdminFormField>
        <AdminFormField label="公告内容"><textarea value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} /></AdminFormField>
      </AdminModal>
    </>
  );
}

/* ---------------- 使用帮助 ---------------- */

export function HelpAdmin() {
  const rows = [
    { step: "01", title: "邻里动态管理", desc: "居民发布的动态直接展示，可查看详情浏览动态内容与评论，动态与评论均可上下架。" },
    { step: "02", title: "乐龄服务需求", desc: "审核乐龄服务需求并派发，可查看完成人员与处理情况。" },
    { step: "03", title: "社区活动", desc: "发布社区活动、查看详情查看报名人员与报名进度。" },
    { step: "04", title: "积分与兑换", desc: "查看积分流水、权益库存与兑换码核销记录。" },
    { step: "05", title: "系统管理", desc: "维护管理员角色、操作日志、首页配置与系统参数。" },
    { step: "06", title: "数据说明", desc: "业务数据由后台服务保存，小程序刷新后读取最新数据。" },
  ];
  return (
    <AdminCard title="后台使用说明" desc="清水湾社区乐龄共建平台 · 运营使用指南">
      <div className="admin-help-grid">
        {rows.map(row => (
          <div key={row.step}>
            <span>{row.step}</span>
            <strong>{row.title}</strong>
            <p>{row.desc}</p>
          </div>
        ))}
      </div>
    </AdminCard>
  );
}
