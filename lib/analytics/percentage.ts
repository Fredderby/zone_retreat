export type Distribution = { name: string; value: number };
export type PercentageDistribution = Distribution & { percent: number; percentLabel: string };

export function percentage(part: number, total: number): number { return total ? Math.round((part / total) * 1000) / 10 : 0; }

export function distributionsWithPercentages(rows: Distribution[], total: number): PercentageDistribution[] {
  return rows.map((row) => {
    const percent = percentage(row.value, total);
    return { ...row, percent, percentLabel: `${percent.toFixed(1)}%` };
  });
}
