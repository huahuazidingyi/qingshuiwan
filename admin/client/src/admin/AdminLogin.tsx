import type { AdminPrincipal } from "@/lib/admin-types";
import { useState } from "react";
import { adminApi, getErrorMessage } from "@/lib/api";
import { ArrowRight, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";

export default function AdminLogin({
  onSuccess,
}: {
  onSuccess: (admin: AdminPrincipal) => void;
}) {
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const result = await adminApi.login(account.trim(), password);
      onSuccess(result.admin);
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="admin-login">
      <form className="admin-login-card" onSubmit={submit}>
        <div className="admin-login-brand">
          <img src="/community-logo.png" alt="清水湾社区标志" />
          <div>
            <strong>清水湾社区</strong>
            <span>乐龄共建服务平台</span>
          </div>
        </div>

        <h1>工作人员管理后台</h1>
        <p className="admin-login-sub">
          仅限社区工作人员使用 · 内容审核与服务处置
        </p>

        <label className="admin-field">
          <span>工作人员账号</span>
          <div className="admin-input">
            <UserRound size={16} />
            <input
              value={account}
              onChange={event => setAccount(event.target.value)}
              placeholder="请输入账号"
              autoComplete="username"
            />
          </div>
        </label>

        <label className="admin-field">
          <span>登录密码</span>
          <div className="admin-input">
            <LockKeyhole size={16} />
            <input
              type="password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              placeholder="请输入密码"
              autoComplete="current-password"
            />
          </div>
        </label>

        {error && <p className="admin-login-error">{error}</p>}

        <button type="submit" className="admin-login-button" disabled={pending}>
          登录后台
          <ArrowRight size={16} />
        </button>

        <div className="admin-login-hint">
          <ShieldCheck size={15} />
          <span>请使用社区分配的管理员账号和密码。</span>
        </div>

        <a className="admin-login-back" href="/">
          返回居民端小程序原型
        </a>
      </form>
    </div>
  );
}
