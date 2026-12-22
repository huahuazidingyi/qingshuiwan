import { useState } from "react";
import { Plus } from "lucide-react";
import { useCommunity } from "@/contexts/CommunityContext";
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

type AdminAccount = {
  id: string;
  name: string;
  account: string;
  role: string;
  phone: string;
  lastLogin: string;
  status: "启用" | "停用";
};

const seedAdmins: AdminAccount[] = [
  { id: "a1", name: "admin", account: "admin", role: "超级管理员", phone: "138****0001", lastLogin: "2026-12-10 17:42", status: "启用" },
  { id: "a2", name: "王社工", account: "wang.shegong", role: "内容审核员", phone: "139****2210", lastLogin: "2026-12-10 16:05", status: "启用" },
  { id: "a3", name: "李海", account: "li.hai", role: "社区工作人员", phone: "135****7733", lastLogin: "2026-12-09 11:28", status: "启用" },
  { id: "a4", name: "周敏", account: "zhou.min", role: "积分审核员", phone: "137****6651", lastLogin: "2026-12-08 09:17", status: "停用" },
];

export function AdminsAdmin() {
  const [accounts, setAccounts] = useState(seedAdmins);
  const [roles, setRoles] = useState(["超级管理员", "内容审核员", "社区工作人员", "积分审核员"]);
  const [open, setOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [form, setForm] = useState({ name: "", account: "", role: "社区工作人员", phone: "" });
  const [newRole, setNewRole] = useState("");
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const list = useList(accounts, (row, keyword, status) => (status === "全部" || row.status === status) && `${row.name}${row.account}${row.role}`.includes(keyword));

  return (
    <>
      <AdminFlash flash={flash} />
      <FilterBar
        fields={fields(list.keyword, list.setKeyword, list.status, list.setStatus, ["启用", "停用"], "账号 / 姓名")}
        onSearch={list.apply}
        onReset={list.reset}
      />
      <AdminCard
        title="管理员列表"
        desc="后台账号、角色分配与登录状态；演示账号 admin / 123456"
        action={<div style={{ display: "flex", gap: 8 }}><AdminButton tone="ghost" onClick={() => setRoleOpen(true)}>角色管理</AdminButton><AdminButton onClick={() => setOpen(true)}><Plus size={14} /> 新增管理员</AdminButton></div>}
      >
        <AdminTable<AdminAccount>
          columns={[
            { title: "姓名", render: r => <span className="cell-title">{r.name}</span> },
            { title: "登录账号", render: r => r.account },
            { title: "角色", render: r => r.role },
            { title: "手机号", render: r => r.phone },
            { title: "最后登录", render: r => r.lastLogin },
            { title: "状态", render: r => <StatusPill status={r.status} /> },
            { title: "操作", render: r => (
              <>
                <LinkButton label={r.status === "启用" ? "停用" : "启用"} onClick={() => setAccounts(prev => prev.map(item => item.id === r.id ? { ...item, status: item.status === "启用" ? "停用" : "启用" } : item))} />
                <LinkButton label="删除" tone="danger" onClick={() => { setAccounts(prev => prev.filter(item => item.id !== r.id)); setFlash({ ok: true, text: "账号已删除（演示数据）。" }); }} />
              </>
            ) },
          ]}
          rows={list.paged}
          rowKey={r => r.id}
        />
        <AdminPager total={list.rows.length} page={list.page} size={PAGE_SIZE} onPage={list.setPage} />
      </AdminCard>

      <AdminModal open={open} title="新增管理员" onClose={() => setOpen(false)} onSave={() => {
        if (!form.name.trim() || !form.account.trim()) { setFlash({ ok: false, text: "请填写姓名和登录账号。" }); return; }
        setAccounts(prev => [{ id: `a-${Date.now()}`, ...form, phone: form.phone || "未登记", lastLogin: "未登录", status: "启用" }, ...prev]);
        setOpen(false); setForm({ name: "", account: "", role: "社区工作人员", phone: "" });
        setFlash({ ok: true, text: "管理员已新增，可使用账号登录（演示）。" });
      }}>
        <div className="admin-inline-form">
          <AdminFormField label="姓名"><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></AdminFormField>
          <AdminFormField label="登录账号"><input value={form.account} onChange={e => setForm({ ...form, account: e.target.value })} /></AdminFormField>
          <AdminFormField label="角色"><select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>{roles.map(role => <option key={role}>{role}</option>)}</select></AdminFormField>
          <AdminFormField label="手机号"><input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></AdminFormField>
        </div>
      </AdminModal>

      <AdminModal open={roleOpen} title="角色管理" onClose={() => setRoleOpen(false)} onSave={() => {
        if (!newRole.trim()) { setFlash({ ok: false, text: "请填写角色名称。" }); return; }
        setRoles(prev => [...prev, newRole.trim()]); setNewRole(""); setRoleOpen(false);
        setFlash({ ok: true, text: "角色已新增。" });
      }}>
        <div className="admin-role-list">
          {roles.map(role => <div key={role}><span>{role}</span><small>{accounts.filter(a => a.role === role).length} 人</small></div>)}
        </div>
        <AdminFormField label="新增角色"><input value={newRole} onChange={e => setNewRole(e.target.value)} placeholder="例如：数据统计员" /></AdminFormField>
      </AdminModal>
    </>
  );
}

type Log = { id: string; time: string; operator: string; module: string; action: string; ip: string; result: "成功" | "失败" };

const seedLogs: Log[] = [
  { id: "l1", time: "2026-12-10 17:42:08", operator: "admin", module: "内容审核", action: "通过动态「屋顶花园的月季」", ip: "127.0.0.1", result: "成功" },
  { id: "l2", time: "2026-12-10 16:20:31", operator: "王社工", module: "服务需求", action: "审核通过需求「微波炉不加热」", ip: "127.0.0.1", result: "成功" },
  { id: "l3", time: "2026-12-10 15:07:12", operator: "admin", module: "积分管理", action: "确认兑换权益「邻里咖啡体验券」", ip: "127.0.0.1", result: "成功" },
  { id: "l4", time: "2026-12-10 11:44:55", operator: "李海", module: "社区活动", action: "发布活动「邻里秋日节」", ip: "127.0.0.1", result: "成功" },
  { id: "l5", time: "2026-12-09 18:31:02", operator: "admin", module: "系统管理", action: "修改系统参数「积分兑换比例」", ip: "127.0.0.1", result: "成功" },
  { id: "l6", time: "2026-12-09 09:12:46", operator: "周敏", module: "登录", action: "登录失败：密码错误", ip: "127.0.0.1", result: "失败" },
];

export function LogsAdmin() {
  const list = useList(seedLogs, (row, keyword, status) => (status === "全部" || row.result === status) && `${row.operator}${row.action}${row.module}`.includes(keyword));
  return (
    <>
      <FilterBar fields={fields(list.keyword, list.setKeyword, list.status, list.setStatus, ["成功", "失败"], "操作人 / 内容")} onSearch={list.apply} onReset={list.reset} />
      <AdminCard title="操作日志" desc="记录后台关键操作，仅用于原型演示">
        <AdminTable<Log>
          columns={[
            { title: "操作时间", render: r => r.time },
            { title: "操作人", render: r => r.operator },
            { title: "模块", render: r => r.module },
            { title: "操作内容", render: r => <span className="cell-title">{r.action}</span> },
            { title: "IP", render: r => r.ip },
            { title: "结果", render: r => <StatusPill status={r.result === "成功" ? "已通过" : "已驳回"} /> },
          ]}
          rows={list.paged}
          rowKey={r => r.id}
        />
        <AdminPager total={list.rows.length} page={list.page} size={PAGE_SIZE} onPage={list.setPage} />
      </AdminCard>
    </>
  );
}

const quickEntries = [
  { title: "乐龄服务", link: "/care", icon: "HeartHandshake" },
  { title: "邻里动态", link: "/neighborhood", icon: "MessageCircle" },
  { title: "社区活动", link: "/activities", icon: "CalendarHeart" },
  { title: "志愿服务", link: "/volunteer", icon: "HandHeart" },
  { title: "积分通兑", link: "/exchange", icon: "Gift" },
  { title: "意见反馈", link: "/feedback", icon: "Mailbox" },
];

export function ConfigAdmin() {
  const [tab, setTab] = useState<"轮播图" | "快捷入口" | "公告栏">("轮播图");
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);

  return (
    <>
      <AdminFlash flash={flash} />
      <div className="admin-tabs-inline">
        {(["轮播图", "快捷入口", "公告栏"] as const).map(item => <button key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item}配置</button>)}
      </div>
      {tab === "轮播图" && <BannerArticleManager />}
      {tab === "快捷入口" && (
        <AdminCard title="金刚区快捷入口" desc="控制居民端首页快捷入口的显示与顺序">
          <AdminTable
            columns={[
              { title: "入口名称", render: (r: (typeof quickEntries)[number]) => <span className="cell-title">{r.title}</span> },
              { title: "跳转链接", render: (r: (typeof quickEntries)[number]) => r.link },
              { title: "图标", render: (r: (typeof quickEntries)[number]) => r.icon },
              { title: "状态", render: (r: (typeof quickEntries)[number]) => <StatusPill status={hidden.includes(r.title) ? "已下架" : "已发布"} /> },
              { title: "操作", render: (r: (typeof quickEntries)[number]) => <LinkButton label={hidden.includes(r.title) ? "显示" : "隐藏"} tone={hidden.includes(r.title) ? "primary" : "danger"} onClick={() => setHidden(prev => hidden.includes(r.title) ? prev.filter(t => t !== r.title) : [...prev, r.title])} /> },
            ]}
            rows={quickEntries}
            rowKey={r => r.title}
          />
        </AdminCard>
      )}
      {tab === "公告栏" && (
        <AdminCard title="首页公告栏" desc="居民端首页顶部滚动提示">
          <div className="admin-config-note">公告栏内容由「内容管理 - 通知公告」统一维护，发布后自动同步到居民端通知页。</div>
          <AdminTable
            columns={[
              { title: "当前公告", render: () => "社区积分，让志愿付出更有回响" },
              { title: "显示位置", render: () => "居民端首页 / 社区通知" },
              { title: "状态", render: () => <StatusPill status="已发布" /> },
            ]}
            rows={[{ id: "notice-1" }]}
            rowKey={r => r.id}
          />
        </AdminCard>
      )}
    </>
  );
}

const SETTINGS_KEY = "qswpoints.admin.settings.v1";

const defaultSettings = {
  communityName: "清水湾社区",
  hotline: "0574-8888 0123",
  reviewPost: "开启",
  pointsEnabled: "开启",
  dataDays: "365",
};

type Settings = typeof defaultSettings;

function readSettings(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

export function SettingsAdmin() {
  const [settings, setSettings] = useState<Settings>(readSettings);
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (key: keyof Settings, value: string) => setSettings(prev => ({ ...prev, [key]: value }));
  return (
    <>
      <AdminFlash flash={flash} />
      <AdminCard title="系统参数" desc="基础信息、审核策略与积分规则（演示配置保存在当前浏览器）" action={<AdminButton onClick={() => {
        try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ }
        setFlash({ ok: true, text: "系统参数已保存。" });
      }}>保存设置</AdminButton>}>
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
              <AdminFormField label="演示数据保留天数"><input value={settings.dataDays} onChange={e => set("dataDays", e.target.value)} /></AdminFormField>
            </div>
          </div>
          <InteractionRulesSection />
        </div>
      </AdminCard>
    </>
  );
}

/** 邻里互动积分：点赞/评论达到指定次数后奖励积分，数量由后台配置并同步到居民端。 */
function InteractionRulesSection() {
  const { state, saveInteractionRules } = useCommunity();
  const rules = state.interactionRules;
  const [form, setForm] = useState({
    likeThreshold: String(rules.likeThreshold),
    likePoints: String(rules.likePoints),
    commentThreshold: String(rules.commentThreshold),
    commentPoints: String(rules.commentPoints),
  });
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);

  const save = () => {
    const result = saveInteractionRules({
      likeThreshold: Number(form.likeThreshold),
      likePoints: Number(form.likePoints),
      commentThreshold: Number(form.commentThreshold),
      commentPoints: Number(form.commentPoints),
    });
    setFlash({ ok: result.ok, text: result.message });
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
