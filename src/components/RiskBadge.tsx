import type { RiskLevel } from "../lib/types";

interface RiskBadgeProps {
  level: RiskLevel;
  size?: "sm" | "lg";
}

const STYLE_MAP: Record<RiskLevel, string> = {
  Low: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
  Medium: "border-yellow-400/40 bg-yellow-500/15 text-yellow-200",
  High: "border-orange-400/40 bg-orange-500/15 text-orange-200",
  Critical: "border-red-400/50 bg-red-500/20 text-red-200"
};

const DOT_MAP: Record<RiskLevel, string> = {
  Low: "bg-emerald-400",
  Medium: "bg-yellow-300",
  High: "bg-orange-400",
  Critical: "bg-red-400"
};

export function RiskBadge({ level, size = "sm" }: RiskBadgeProps) {
  const padding = size === "lg" ? "px-4 py-1.5 text-sm" : "px-2.5 py-0.5 text-[11px]";
  return (
    <span
      className={`mono-label inline-flex items-center gap-2 rounded-full border font-medium uppercase tracking-wider ${padding} ${STYLE_MAP[level]}`}
    >
      <span className={`h-2 w-2 rounded-full ${DOT_MAP[level]}`} />
      {level}
    </span>
  );
}
