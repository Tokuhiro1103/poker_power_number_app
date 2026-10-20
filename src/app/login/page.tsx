"use client";

import { useActionState } from "react";
import { login } from "../actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main style={{ maxWidth: 360 }}>
      <h1>ログイン</h1>
      <form action={action} className="panel">
        <p>
          <input name="username" type="text" placeholder="ユーザー名" autoComplete="username" required />
        </p>
        <p>
          <input name="password" type="password" placeholder="パスワード" autoComplete="current-password" required />
        </p>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={pending}>
          {pending ? "確認中…" : "ログイン"}
        </button>
      </form>
    </main>
  );
}
