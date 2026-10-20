export type CellProps = {
  hand: string;
  value?: number;
  color: string;
  className?: string;
  onClick?: () => void;
};

export default function HandCell({ hand, value, color, className = "", onClick }: CellProps) {
  return (
    <button type="button" className={`cell ${className}`} style={{ background: color }} onClick={onClick}>
      <span className="h">{hand}</span>
      <span className="v">{value ?? ""}</span>
    </button>
  );
}
