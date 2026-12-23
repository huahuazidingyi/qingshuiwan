import { useAdminCommunity } from "@/contexts/CommunityContext";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { apiRequest, getErrorMessage } from "@/lib/api";
import type { AdminRole, AdminUser, AuditLogItem, AuditLogPage } from "@/lib/admin-types";
import type { InteractionRules } from "@/lib/community-data";
import {
  AdminButton,
  AdminCard,
  AdminFlash,
  AdminFormField,
  AdminModal,
  AdminPager,
  AdminTable,
  FilterBar,
  LinkButton,
  StatusPill,
} from "../ui";
import { BannerArticleManager } from "./BannerArticleAdmin";

const PAGE_SIZE = 8;

function useList<T>(
  source: T[],
  match: (row: T, keyword: string, status: string) => boolean
) {
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("全部");
  const [query, setQuery] = useState({ keyword: "", status: "全部" });
  const [page, setPage] = useState(1);
  const rows = source.filter(row => match(row, query.keyword, query.status));
  return {
    keyword,
    setKeyword,
    status,
    setStatus,
    page,
    setPage,
    rows,
    paged: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    apply: () => { setQuery({ keyword, status }); setPage(1); },
    reset: () => { setKeyword(""); setStatus("全部"); setQuery({ keyword: "", status: "全部" }); setPage(1); },
  };
}

function fields(keyword: string, setKeyword: (v: string) => void, status: string, setStatus: (v: string) => void, options: string[], label: string) {
  return [
    { label, value: keyword, onChange: setKeyword, placeholder: "请输入关键词" },
    { label: "状态", value: status, onChange: setStatus, options: ["全部", ...options] },
  ];
}

const emptyAdmin = { username: "", displayName: "", phone: "", roleCode: "", password: "" };
const statusLabel = (status: string) => status === "ACTIVE" ? "启用" : "停用";
const dateTime = (value: string | null) => value ? new Date(value).toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", hour12: false }) : "—";

type AdminDialog = { kind: "create" | "roles" } | { kind: "status" | "delete" | "password"; account: AdminUser };

export function AdminsAdmin() {
  const [accounts, setAccounts] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [dialog, setDialog] = useState<AdminDialog | null>(null);
  const [form, setForm] = useState(emptyAdmin);
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [revision, reload] = useState(0);
  const list = useList(accounts, (row, keyword, status) => (status === "全部" || statusLabel(row.status) === status) && `${row.name}${row.username}${row.role}`.toLowerCase().includes(keyword.trim().toLowerCase()));
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError("");
    void Promise.all([apiRequest<AdminUser[]>("/admin/admins", { signal }), apiRequest<AdminRole[]>("/admin/roles", { signal })])
      .then(([users, availableRoles]) => { if (!signal.aborted) { setAccounts(users); setRoles(availableRoles); } })
      .catch(err => { if (!signal.aborted) setError(getErrorMessage(err)); });
    return () => controller.abort();
  }, [revision]);

  const open = (next: AdminDialog) => { setForm(emptyAdmin); setFlash(null); setDialog(next); };
  const close = () => { if (!pending) { setForm(emptyAdmin); setDialog(null); } };
  const field = (key: keyof typeof emptyAdmin, value: string) => setForm(previous => ({ ...previous, [key]: value }));
  const save = async () => {
    if (!dialog || pending || dialog.kind === "roles") return;
    if ((dialog.kind === "create" || dialog.kind === "password") && form.password.length < 6) {
      setFlash({ ok: false, text: "密码至少 6 位。" }); return;
    }
    if (dialog.kind === "create" && (!form.username.trim() || !form.roleCode)) {
      setFlash({ ok: false, text: "请填写账号并选择角色。" }); return;
    }
    setPending(true);
    try {
      if (dialog.kind === "create") await apiRequest("/admin/admins", { method: "POST", body: form });
      if ("account" in dialog) {
        const path = `/admin/admins/${encodeURIComponent(dialog.account.id)}`;
        if (dialog.kind === "status") await apiRequest(`${path}/status`, { method: "PATCH", body: { status: dialog.account.status === "ACTIVE" ? "DISABLED" : "ACTIVE" } });
        if (dialog.kind === "delete") await apiRequest(path, { method: "DELETE" });
        if (dialog.kind === "password") await apiRequest(`${path}/reset-password`, { method: "POST", body: { password: form.password } });
      }
      setDialog(null); setForm(emptyAdmin); setFlash({ ok: true, text: "操作成功。" });
      list.setPage(1); reload(value => value + 1);
    } catch (err) { setFlash({ ok: false, text: getErrorMessage(err) }); }
    finally { setPending(false); }
  };
  return (
    <>
      {!dialog && <AdminFlash flash={flash} />}
      {error && <><AdminFlash flash={{ ok: false, text: error }} /><AdminButton onClick={() => reload(value => value + 1)}>重新加载</AdminButton></>}
      <FilterBar fields={fields(list.keyword, list.setKeyword, list.status, list.setStatus, ["启用", "停用"], "账号 / 姓名")} onSearch={list.apply} onReset={list.reset} />
      <AdminCard title="管理员列表" desc="管理后台账号、分配角色及查看最近登录时间" action={<><AdminButton tone="ghost" onClick={() => open({ kind: "roles" })}>查看角色</AdminButton><AdminButton onClick={() => open({ kind: "create" })}><Plus size={14} /> 新增管理员</AdminButton></>}>
        <AdminTable<AdminUser> columns={[
          { title: "姓名", render: row => row.name }, { title: "登录账号", render: row => row.username },
          { title: "角色", render: row => row.role }, { title: "手机号", render: row => row.phone || "—" },
          { title: "最后登录", render: row => dateTime(row.lastLoginAt) },
          { title: "状态", render: row => <StatusPill status={statusLabel(row.status)} /> },
          { title: "操作", render: row => <>
            <LinkButton label={row.status === "ACTIVE" ? "停用" : "启用"} onClick={() => open({ kind: "status", account: row })} />
            <LinkButton label="重置密码" onClick={() => open({ kind: "password", account: row })} />
            <LinkButton label="删除" tone="danger" onClick={() => open({ kind: "delete", account: row })} />
          </> },
        ]} rows={list.paged} rowKey={row => row.id} />
        <AdminPager total={list.rows.length} page={list.page} size={PAGE_SIZE} onPage={list.setPage} />
      </AdminCard>
      <AdminModal open={!!dialog} title={dialog ? { create: "新增管理员", roles: "后台角色", status: "确认变更账号状态", delete: "确认删除账号", password: "重置密码" }[dialog.kind] : ""} onClose={close} onSave={pending || dialog?.kind === "roles" ? undefined : save}>
        {dialog?.kind === "roles" && <AdminTable<AdminRole> columns={[
          { title: "角色", render: row => row.name }, { title: "账号数", render: row => row.userCount }, { title: "权限", render: row => row.permissions.join("、") || "—" },
        ]} rows={roles} rowKey={row => row.id} />}
        {dialog?.kind === "create" && <>
          <AdminFormField label="登录账号"><input value={form.username} maxLength={50} onChange={e => field("username", e.target.value)} /></AdminFormField>
          <AdminFormField label="姓名"><input value={form.displayName} maxLength={50} onChange={e => field("displayName", e.target.value)} /></AdminFormField>
          <AdminFormField label="手机号"><input value={form.phone} maxLength={30} onChange={e => field("phone", e.target.value)} /></AdminFormField>
          <AdminFormField label="角色"><select value={form.roleCode} onChange={e => field("roleCode", e.target.value)}><option value="">请选择</option>{roles.map(role => <option key={role.id} value={role.code}>{role.name}</option>)}</select></AdminFormField>
        </>}
        {dialog && "account" in dialog && <p>账号：{dialog.account.username}。{dialog.kind === "password" ? "重置后旧会话将失效。" : dialog.kind === "delete" ? "删除后无法登录。" : dialog.account.status === "ACTIVE" ? "停用后旧会话将失效。" : "启用后可重新登录。"}</p>}
        {(dialog?.kind === "create" || dialog?.kind === "password") && <AdminFormField label="新密码"><input type="password" autoComplete="new-password" value={form.password} onChange={e => field("password", e.target.value)} /></AdminFormField>}
        <AdminFlash flash={flash} />
      </AdminModal>
    </>
  );
}

export function LogsAdmin() {
  const [action, setAction] = useState("");
  const [actorId, setActorId] = useState("");
  const [query, setQuery] = useState({ action: "", actorId: "", page: 1 });
  const [data, setData] = useState<AuditLogPage | null>(null);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState<AuditLogItem | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const params = new URLSearchParams({ action: query.action, actorId: query.actorId, page: String(query.page), pageSize: String(PAGE_SIZE) });
    setError(""); setData(null);
    void apiRequest<AuditLogPage>(`/admin/audit-logs?${params}`, { signal })
      .then(result => { if (!signal.aborted) setData(result); })
      .catch(err => { if (!signal.aborted) setError(getErrorMessage(err)); });
    return () => controller.abort();
  }, [query]);
  return (
    <>
      <FilterBar fields={[{ label: "操作代码", value: action, onChange: setAction, placeholder: "例如 ADMIN_USER_CREATED" }, { label: "操作人 ID", value: actorId, onChange: setActorId, placeholder: "输入完整 ID" }]} onSearch={() => setQuery({ action: action.trim(), actorId: actorId.trim(), page: 1 })} onReset={() => { setAction(""); setActorId(""); setQuery({ action: "", actorId: "", page: 1 }); }} />
      <AdminCard title="操作日志" desc="查看后端记录的关键操作，按操作代码或操作人 ID 查询">
        {error ? <><AdminFlash flash={{ ok: false, text: error }} /><AdminButton onClick={() => setQuery(previous => ({ ...previous }))}>重试</AdminButton></> : !data ? <p>加载中…</p> : <>
          <AdminTable<AuditLogItem> columns={[
            { title: "操作时间", render: row => dateTime(row.createdAt) },
            { title: "操作人", render: row => <>{row.actorName || row.actorType}<span className="cell-sub">{row.actorId}</span></> },
            { title: "操作代码", render: row => row.action }, { title: "对象类型", render: row => row.targetType },
            { title: "详情", render: row => <LinkButton label="查看" onClick={() => setDetail(row)} /> },
          ]} rows={data.items} rowKey={row => row.id} />
          <AdminPager total={data.total} page={data.page} size={data.pageSize} onPage={page => setQuery(previous => ({ ...previous, page }))} />
        </>}
      </AdminCard>
      <AdminModal open={!!detail} title="审计详情" onClose={() => setDetail(null)}>
        <p>对象 ID：{detail?.targetId || "—"}</p><p>请求 ID：{detail?.requestId || "—"}</p>
        <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{JSON.stringify(detail?.detail, null, 2)}</pre>
      </AdminModal>
    </>
  );
}

const quickEntries = [
  { title: "乐龄服务", id: "care", link: "/care", icon: "HeartHandshake" },
  { title: "邻里动态", id: "neighborhood", link: "/neighborhood", icon: "MessageCircle" },
  { title: "社区活动", id: "activities", link: "/activities", icon: "CalendarHeart" },
  { title: "志愿服务", id: "volunteer", link: "/volunteer", icon: "HandHeart" },
  { title: "积分通兑", id: "exchange", link: "/exchange", icon: "Gift" },
  { title: "意见反馈", id: "feedback", link: "/feedback", icon: "Mailbox" },
];

export function ConfigAdmin() {
  const [tab, setTab] = useState<"轮播图" | "快捷入口" | "公告栏">("轮播图");
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const { state } = useAdminCommunity();
  const [hidden, setHidden] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  const latest = state.notices.filter(notice => notice.status === "已发布").sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))[0];
  const load = () => void apiRequest<{ hiddenEntries: string[] }>("/admin/home-config")
    .then(result => { setHidden(result.hiddenEntries); setFlash(null); })
    .catch(error => setFlash({ ok: false, text: getErrorMessage(error) }));
  const toggle = async (id: string) => {
    if (!hidden || saving) return;
    setSaving(true);
    try {
      const hiddenEntries = hidden.includes(id) ? hidden.filter(value => value !== id) : [...hidden, id];
      const result = await apiRequest<{ hiddenEntries: string[] }>("/admin/home-config", { method: "PUT", body: { hiddenEntries } });
      setHidden(result.hiddenEntries);
      setFlash({ ok: true, text: "首页快捷入口已更新。" });
    } catch (error) { setFlash({ ok: false, text: getErrorMessage(error) }); }
    finally { setSaving(false); }
  };

  return (
    <>
      <AdminFlash flash={flash} />
      <div className="admin-tabs-inline">
        {(["轮播图", "快捷入口", "公告栏"] as const).map(item => <button key={item} className={tab === item ? "active" : ""} onClick={() => { setTab(item); if (item === "快捷入口" && !hidden) load(); }}>{item}配置</button>)}
      </div>
      {tab === "轮播图" && <BannerArticleManager />}
      {tab === "快捷入口" && (
        <AdminCard title="金刚区快捷入口" desc="控制小程序首页快捷入口是否显示">
          {hidden ? <AdminTable
            columns={[
              { title: "入口名称", render: (r: (typeof quickEntries)[number]) => <span className="cell-title">{r.title}</span> },
              { title: "跳转链接", render: (r: (typeof quickEntries)[number]) => r.link },
              { title: "图标", render: (r: (typeof quickEntries)[number]) => r.icon },
              { title: "状态", render: (r: (typeof quickEntries)[number]) => <StatusPill status={hidden.includes(r.id) ? "已下架" : "已发布"} /> },
              { title: "操作", render: (r: (typeof quickEntries)[number]) => <LinkButton label={hidden.includes(r.id) ? "显示" : "隐藏"} tone={hidden.includes(r.id) ? "primary" : "danger"} onClick={() => void toggle(r.id)} /> },
            ]}
            rows={quickEntries}
            rowKey={r => r.title}
          /> : <AdminButton onClick={load}>加载配置</AdminButton>}
        </AdminCard>
      )}
      {tab === "公告栏" && (
        <AdminCard title="首页公告栏" desc="小程序首页展示最近发布的一条公告">
          <div className="admin-config-note">公告栏内容由「内容管理 - 通知公告」统一维护，发布后自动同步到居民端通知页。</div>
          <AdminTable
            columns={[
              { title: "当前公告", render: row => row.title },
              { title: "显示位置", render: () => "居民端首页 / 社区通知" },
              { title: "状态", render: () => <StatusPill status="已发布" /> },
            ]}
            rows={latest ? [latest] : []}
            rowKey={r => r.id}
          />
        </AdminCard>
      )}
    </>
  );
}

const defaultSettings = {
  communityName: "清水湾社区",
  hotline: "0574-8888 0123",
  reviewPost: "开启",
  pointsEnabled: "开启",
  dataDays: "365",
};

type Settings = typeof defaultSettings;

type SettingsResponse = { system: Settings; interactionRules: InteractionRules };

export function SettingsAdmin() {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [rules, setRules] = useState<InteractionRules | null>(null);
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void apiRequest<SettingsResponse>("/admin/settings", { signal: controller.signal })
      .then(data => { setSettings(data.system); setRules(data.interactionRules); })
      .catch(error => { if (!controller.signal.aborted) setFlash({ ok: false, text: getErrorMessage(error) }); });
    return () => controller.abort();
  }, []);
  const save = async () => {
    if (!rules || saving) return;
    setSaving(true);
    try {
      await apiRequest("/admin/settings", { method: "PUT", body: { system: settings } });
      setFlash({ ok: true, text: "系统参数已保存。" });
    } catch (error) { setFlash({ ok: false, text: getErrorMessage(error) }); }
    finally { setSaving(false); }
  };
  const set = (key: keyof Settings, value: string) => setSettings(prev => ({ ...prev, [key]: value }));
  return (
    <>
      <AdminFlash flash={flash} />
      <AdminCard title="系统参数" desc="基础信息、审核策略与积分规则" action={rules && <AdminButton onClick={save}>{saving ? "保存中…" : "保存设置"}</AdminButton>}>
        <div className="admin-settings-form">
          <div className="admin-settings-group">
            <h3>基础信息</h3>
            <div className="admin-inline-form">
              <AdminFormField label="社区名称"><input value={settings.communityName} onChange={e => set("communityName", e.target.value)} /></AdminFormField>
              <AdminFormField label="服务热线"><input value={settings.hotline} onChange={e => set("hotline", e.target.value)} /></AdminFormField>
            </div>
          </div>
          <div className="admin-settings-group">
            <h3>审核策略</h3>
            <div className="admin-inline-form">
              <AdminFormField label="动态先审后发"><select value={settings.reviewPost} onChange={e => set("reviewPost", e.target.value)}><option>开启</option><option>关闭</option></select></AdminFormField>
            </div>
          </div>
          <div className="admin-settings-group">
            <h3>积分规则</h3>
            <div className="admin-inline-form">
              <AdminFormField label="积分功能"><select value={settings.pointsEnabled} onChange={e => set("pointsEnabled", e.target.value)}><option>开启</option><option>关闭</option></select></AdminFormField>
              <p className="admin-muted">暂停期间仍可点赞和评论，期间达成的互动奖励不补发。</p>
            </div>
          </div>
          {rules && <InteractionRulesSection rules={rules} />}
        </div>
      </AdminCard>
    </>
  );
}

/** 邻里互动积分：点赞/评论达到指定次数后奖励积分，数量由后台配置并同步到居民端。 */
function InteractionRulesSection({ rules }: { rules: InteractionRules }) {
  const [form, setForm] = useState({
    likeThreshold: String(rules.likeThreshold),
    likePoints: String(rules.likePoints),
    commentThreshold: String(rules.commentThreshold),
    commentPoints: String(rules.commentPoints),
  });
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async () => {
    const values = {
      likeThreshold: Number(form.likeThreshold),
      likePoints: Number(form.likePoints),
      commentThreshold: Number(form.commentThreshold),
      commentPoints: Number(form.commentPoints),
    };
    if (!Object.values(values).every(value => Number.isSafeInteger(value) && value >= 0)) {
      setFlash({ ok: false, text: "请输入非负整数。" });
      return;
    }
    try {
      await apiRequest("/admin/interaction-rules", { method: "PUT", body: values });
      setFlash({ ok: true, text: "互动规则已保存。" });
    } catch (error) { setFlash({ ok: false, text: getErrorMessage(error) }); }
  };

  return (
    <div className="admin-settings-group">
      <h3>邻里互动积分</h3>
      <div className="admin-config-note">
        居民每累计点赞 / 评论达到指定次数，即自动发放一次积分；填 0 表示不奖励该项。修改后居民端即时生效。
      </div>
      <AdminFlash flash={flash} />
      <div className="admin-inline-form">
        <AdminFormField label="点赞满几次奖励"><input type="number" min={0} value={form.likeThreshold} onChange={e => setForm({ ...form, likeThreshold: e.target.value })} /></AdminFormField>
        <AdminFormField label="奖励积分"><input type="number" min={0} value={form.likePoints} onChange={e => setForm({ ...form, likePoints: e.target.value })} /></AdminFormField>
        <AdminFormField label="评论满几次奖励"><input type="number" min={0} value={form.commentThreshold} onChange={e => setForm({ ...form, commentThreshold: e.target.value })} /></AdminFormField>
        <AdminFormField label="奖励积分"><input type="number" min={0} value={form.commentPoints} onChange={e => setForm({ ...form, commentPoints: e.target.value })} /></AdminFormField>
      </div>
      <div className="admin-row-actions">
        <AdminButton onClick={save}>保存互动规则</AdminButton>
      </div>
    </div>
  );
}
