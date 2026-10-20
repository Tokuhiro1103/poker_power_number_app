import Link from "next/link";
import { logout } from "@/app/actions";

export default function Nav() {
  return (
    <nav className="nav">
      <Link href="/">ホーム</Link>
      <form action={logout} style={{ marginLeft: "auto" }}>
        <button className="btn ghost" style={{ padding: "3px 10px" }}>
          ログアウト
        </button>
      </form>
    </nav>
  );
}
