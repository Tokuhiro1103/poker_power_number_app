import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";

const cx = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

export const inputCls =
  "rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm text-fg placeholder:text-muted/70 outline-none transition focus:border-accent disabled:opacity-50";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "danger";
  size?: "md" | "lg";
};

export function Button({ variant = "ghost", size = "md", className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex items-center justify-center gap-1.5 rounded-lg border font-semibold transition disabled:cursor-not-allowed disabled:opacity-40",
        size === "md" ? "px-3.5 py-2 text-sm" : "px-6 py-3.5 text-base",
        variant === "primary" && "border-accent bg-accent text-accent-ink hover:brightness-110",
        variant === "ghost" && "border-line bg-transparent text-fg hover:bg-surface-2",
        variant === "danger" && "border-line bg-transparent text-danger hover:bg-surface-2",
        className,
      )}
    />
  );
}

export function Card({
  className,
  title,
  children,
  ...props
}: Omit<HTMLAttributes<HTMLElement>, "title"> & { title?: ReactNode }) {
  return (
    <section {...props} className={cx("rounded-2xl border border-line bg-surface p-4 sm:p-5", className)}>
      {title && <h2 className="mb-3 text-sm font-semibold text-muted">{title}</h2>}
      {children}
    </section>
  );
}

/** Pill toggle, like the position / stack choices in the range app. */
export function Chip({
  on,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...props}
      className={cx(
        "rounded-lg border px-3 py-1.5 text-sm transition",
        on
          ? "border-accent bg-accent/10 text-accent"
          : "border-line text-muted hover:bg-surface-2 hover:text-fg",
        className,
      )}
    />
  );
}

/** Segmented control: one option filled with the accent colour. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex gap-1 rounded-xl border border-line bg-surface p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={cx(
            "rounded-lg px-4 py-1.5 text-sm transition",
            o.id === value ? "bg-accent font-semibold text-accent-ink" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-xl font-bold tracking-tight">{children}</h1>
      {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
    </div>
  );
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-3">
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}
