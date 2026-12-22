import { useState } from "react";
import { ArrowRight, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";

const DEMO_ACCOUNT = "admin";
const DEMO_PASSWORD = "123456";

export default function AdminLogin({
  onSuccess,
}: {
  onSuccess: (name: string) => void;
}) {
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (account.trim() !== DEMO_ACCOUNT || password !== DEMO_PASSWORD) {
      setError("账号或密码不正确，请使用下方演示账号登录。");
      return;
    }
    setError("");
    onSuccess("陈晓岚");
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

        <button type="submit" className="admin-login-button">
          登录后台
          <ArrowRight size={16} />
        </button>

        <div className="admin-login-hint">
          <ShieldCheck size={15} />
          <span>
            演示账号 <b>{DEMO_ACCOUNT}</b> · 密码 <b>{DEMO_PASSWORD}</b>
          </span>
        </div>

        <a className="admin-login-back" href="/">
          返回居民端小程序原型
        </a>
      </form>
    </div>
  );
}
