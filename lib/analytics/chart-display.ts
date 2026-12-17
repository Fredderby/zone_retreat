import { percentage, type Distribution } from "./percentage";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function visibleBars(data: Distribution[], compact: boolean): Distribution[] {
  return [...data].sort((a, b) => b.value - a.value).slice(0, compact ? 6 : 12);
}

export function compactTick(label: string, compact: boolean): string {
  const text = String(label ?? "").trim();
  if (!compact || text.length <= 12) return text;
  return `${text.slice(0, 11)}…`;
}

export function trendTick(label: string, compact: boolean): string {
  if (!compact) return label;
  const match = /^\d{4}-(\d{2})-(\d{2})$/.exec(label);
  if (!match) return label;
  const month = MONTHS[Number(match[1]) - 1];
  return month ? `${month} ${Number(match[2])}` : label;
}

export type PieLegendItem = Distribution & { percent: number; label: string };

export function pieLegendItems(data: Distribution[]): PieLegendItem[] {
  const total = data.reduce((sum, row) => sum + row.value, 0);
  return data.map((row) => {
    const percent = percentage(row.value, total);
    return { ...row, percent, label: `${row.name} — ${percent.toFixed(1)}%` };
  });
}
