"use client";

import { useActionState } from "react";
import { login } from "../actions";
import { Button, Card, inputCls } from "@/components/ui";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4">
      <div className="mb-6 text-center">
        <div className="text-2xl font-bold text-accent">Power Number</div>
        <p className="mt-1 text-sm text-muted">パワーナンバー暗記アプリ</p>
      </div>
      <Card>
        <form action={action} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm text-muted">
            ユーザー名
            <input name="username" type="text" autoComplete="username" required className={inputCls} />
          </label>
          <label className="flex flex-col gap-1 text-sm text-muted">
            パスワード
            <input name="password" type="password" autoComplete="current-password" required className={inputCls} />
          </label>
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" variant="primary" disabled={pending} className="mt-1">
            {pending ? "確認中…" : "ログイン"}
          </Button>
        </form>
      </Card>
    </main>
  );
}
