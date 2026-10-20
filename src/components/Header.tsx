"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions";
import { Button } from "./ui";

const LINKS = [
  { href: "/edit", label: "表の編集" },
  { href: "/memorize", label: "暗記" },
  { href: "/quiz", label: "クイズ" },
  { href: "/review", label: "復習" },
  { href: "/stats", label: "成績" },
  { href: "/calc", label: "早見" },
  { href: "/settings", label: "設定" },
];

export default function Header() {
  const pathname = usePathname();
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-6xl items-center gap-5 px-4 py-3 sm:px-6">
        <Link href="/" className="shrink-0 font-bold text-accent">
          Power Number
        </Link>
        <nav className="-mx-1 flex min-w-0 flex-1 gap-1 overflow-x-auto whitespace-nowrap text-sm [scrollbar-width:none]">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-md px-2 py-1 transition ${
                pathname.startsWith(l.href) ? "text-fg" : "text-muted hover:text-fg"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <form action={logout} className="shrink-0">
          <Button type="submit" className="px-3 py-1.5">
            ログアウト
          </Button>
        </form>
      </div>
    </header>
  );
}
