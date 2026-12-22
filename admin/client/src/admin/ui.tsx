import { type ReactNode } from "react";
import { CheckCircle2, Inbox, XCircle } from "lucide-react";

export function AdminPanel({
  title,
  desc,
  action,
  children,
}: {
  title: string;
  desc?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h2>{title}</h2>
          {desc && <p>{desc}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function AdminStat({
  label,
  value,
  hint,
  tone = "green",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "green" | "amber" | "blue" | "rose";
}) {
  return (
    <div className={`admin-stat is-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}

export function AdminEmpty({ text }: { text: string }) {
  return (
    <div className="admin-empty">
      <Inbox size={26} />
      <p>{text}</p>
    </div>
  );
}

const PILL_MAP: Record<string, string> = {
  待审核: "is-pending",
  已通过: "is-ok",
  已发布: "is-ok",
  待响应: "is-info",
  处理中: "is-info",
  报名中: "is-info",
  节目征集中: "is-info",
  已完成: "is-ok",
  已结束: "is-muted",
  已驳回: "is-bad",
  已下架: "is-muted",
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span className={`admin-pill ${PILL_MAP[status] ?? "is-muted"}`}>
      {status}
    </span>
  );
}

export function AdminFlash({
  flash,
}: {
  flash: { ok: boolean; text: string } | null;
}) {
  if (!flash) return null;
  return (
    <div className={`admin-flash ${flash.ok ? "is-ok" : "is-bad"}`}>
      {flash.ok ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
      <span>{flash.text}</span>
    </div>
  );
}

export function FilterTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="admin-tabs">
      {options.map(option => (
        <button
          key={option}
          type="button"
          className={value === option ? "active" : ""}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

/* ============================================================
   通用列表页组件：筛选栏 / 数据表格 / 分页 / 操作按钮
   ============================================================ */

export function AdminButton({
  children,
  onClick,
  tone = "primary",
  size = "normal",
  type = "button",
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: "primary" | "ghost" | "danger" | "text";
  size?: "normal" | "small";
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      className={`admin-btn is-${tone} is-${size}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export type FilterField = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  options?: readonly string[];
};

export function FilterBar({
  fields,
  onSearch,
  onReset,
  extra,
}: {
  fields: FilterField[];
  onSearch?: () => void;
  onReset?: () => void;
  extra?: ReactNode;
}) {
  return (
    <section className="admin-filterbar">
      <div className="admin-filter-fields">
        {fields.map(field => (
          <label className="admin-filter-field" key={field.label}>
            <span>{field.label}</span>
            {field.options ? (
              <select
                value={field.value}
                onChange={e => field.onChange(e.target.value)}
              >
                {field.options.map(option => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={field.value}
                placeholder={field.placeholder}
                onChange={e => field.onChange(e.target.value)}
              />
            )}
          </label>
        ))}
      </div>
      {extra && <div className="admin-filter-extra">{extra}</div>}
      <div className="admin-filter-actions">
        <AdminButton onClick={onSearch}>查询</AdminButton>
        <AdminButton tone="ghost" onClick={onReset}>
          重置
        </AdminButton>
      </div>
    </section>
  );
}

export type TableColumn<T> = {
  title: string;
  render: (row: T) => ReactNode;
  width?: string;
  align?: "left" | "center" | "right";
};

export function AdminTable<T>({
  columns,
  rows,
  rowKey,
  emptyText = "暂无数据",
}: {
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyText?: string;
}) {
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            {columns.map(column => (
              <th
                key={column.title}
                style={{ width: column.width }}
                className={column.align ? `is-${column.align}` : undefined}
              >
                {column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={rowKey(row)}>
              {columns.map(column => (
                <td
                  key={column.title}
                  className={column.align ? `is-${column.align}` : undefined}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <AdminEmpty text={emptyText} />}
    </div>
  );
}

export function AdminPager({
  total,
  page,
  size,
  onPage,
}: {
  total: number;
  page: number;
  size: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (total === 0) return null;
  return (
    <div className="admin-pager">
      <span>共 {total} 条</span>
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        上一页
      </button>
      {Array.from({ length: pages }, (_, index) => index + 1).map(item => (
        <button
          key={item}
          type="button"
          className={item === page ? "active" : ""}
          onClick={() => onPage(item)}
        >
          {item}
        </button>
      ))}
      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
      >
        下一页
      </button>
    </div>
  );
}

export function AdminCard({
  title,
  desc,
  action,
  children,
}: {
  title?: string;
  desc?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="admin-card">
      {(title || action) && (
        <div className="admin-card-head">
          <div>
            {title && <h2>{title}</h2>}
            {desc && <p>{desc}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function AdminModal({
  open,
  title,
  onClose,
  onSave,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onSave?: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="admin-modal-layer" onClick={onClose}>
      <div className="admin-modal" onClick={e => e.stopPropagation()}>
        <div className="admin-modal-head">
          <h2>{title}</h2>
          <button type="button" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>
        <div className="admin-modal-body">{children}</div>
        <div className="admin-modal-actions">
          <AdminButton tone="ghost" onClick={onClose}>
            取消
          </AdminButton>
          {onSave && <AdminButton onClick={onSave}>保存</AdminButton>}
        </div>
      </div>
    </div>
  );
}

export function AdminFormField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="admin-form-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function LinkButton({
  label,
  onClick,
  tone = "primary",
}: {
  label: string;
  onClick?: () => void;
  tone?: "primary" | "danger";
}) {
  return (
    <button
      type="button"
      className={`admin-link-btn is-${tone}`}
      onClick={onClick}
    >
      {label}
    </button>
  );
}
