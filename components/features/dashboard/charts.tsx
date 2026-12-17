"use client";

import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Label,
  LabelList,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { compactTick, pieLegendItems, trendTick, visibleBars } from "@/lib/analytics/chart-display";
import { distributionsWithPercentages, type Distribution } from "@/lib/analytics/percentage";

function useElementWidth<T extends HTMLElement>() {
  const [element, setElement] = useState<T | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!element) return;
    const update = () => setWidth(element.getBoundingClientRect().width);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, width] as const;
}

const colors = [
  "#0ea5e9", // sky-500
  "#22c55e", // green-500
  "#f59e0b", // amber-500
  "#ef4444", // red-500
  "#a855f7", // purple-500
  "#ec4899", // pink-500
  "#06b6d4", // cyan-500
  "#f97316", // orange-500
  "#84cc16", // lime-500
  "#6366f1", // indigo-500
];

const gradientColors = [
  "url(#gradient-sky)",
  "url(#gradient-green)",
  "url(#gradient-amber)",
  "url(#gradient-red)",
  "url(#gradient-purple)",
  "url(#gradient-pink)",
  "url(#gradient-cyan)",
  "url(#gradient-orange)",
  "url(#gradient-lime)",
  "url(#gradient-indigo)",
];

const axis = { fontSize: 11, fill: "#64748b", fontFamily: "inherit" };
const gradientId = (hex: string) => `gradient-${hex.replace("#", "")}`;
const tooltipStyle = {
  borderRadius: "12px",
  border: "none",
  boxShadow: "0 20px 40px -20px rgba(15, 23, 42, 0.35)",
  background: "rgba(255, 255, 255, 0.98)",
  backdropFilter: "blur(8px)",
  padding: "12px 16px",
};

function ChartDefs() {
  return (
    <defs>
      {colors.map((color) => (
        <linearGradient key={color} id={gradientId(color)} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.9} />
          <stop offset="100%" stopColor={color} stopOpacity={0.15} />
        </linearGradient>
      ))}
    </defs>
  );
}

export function ChartCard({
  title,
  children,
  empty,
  loading = false,
  heightClass = "h-72",
}: {
  title: string;
  children: React.ReactNode;
  empty: boolean;
  loading?: boolean;
  heightClass?: string;
}) {
  return (
    <div className="premium-card p-5 relative overflow-hidden" aria-busy={loading}>
      <div className="absolute inset-0 bg-gradient-to-br from-sky-50/30 to-transparent pointer-events-none" />
      <h2 className="mb-4 flex items-center gap-2 text-[12px] font-semibold tracking-[-0.01em] text-slate-900 relative z-10">
        <span className="h-3 w-[2px] rounded-full bg-gradient-to-b from-sky-500 to-sky-600" />
        {title}
      </h2>
      <div className={`${heightClass} relative z-10`}>
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">
            <svg className="h-6 w-6 text-sky-500 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
              <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round">
                <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite" />
              </path>
            </svg>
            <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-slate-500">Loading chart</span>
          </div>
        ) : empty ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-sm text-slate-500">
            No registration data yet.
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

function PercentageTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: { payload?: Distribution & { percentLabel?: string } }[];
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  return (
    <div style={tooltipStyle}>
      <p className="text-[11px] font-semibold text-slate-700">{label}</p>
      <p className="mt-1 text-[11px] text-slate-500">Registrations: <strong className="font-bold text-slate-900">{row?.value?.toLocaleString() ?? "0"}</strong></p>
      <p className="mt-0.5 text-[11px] text-slate-500">Share: <strong className="font-bold text-slate-900">{row?.percentLabel ?? "0.0%"}</strong></p>
    </div>
  );
}

export function BarDistributionChart({
  title,
  data,
  loading = false,
  total,
  showPercentages = false,
}: {
  title: string;
  data: Distribution[];
  loading?: boolean;
  total?: number;
  showPercentages?: boolean;
}) {
  const [measureRef, width] = useElementWidth<HTMLDivElement>();
  const compact = width > 0 && width < 480;
  const sorted = visibleBars(data, compact);
  const chartData = showPercentages && total !== undefined ? distributionsWithPercentages(sorted, total) : sorted;
  return (
    <ChartCard title={title} empty={!chartData.length} loading={loading} heightClass="h-80 sm:h-72">
      <div ref={measureRef} className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: showPercentages ? 26 : compact ? 10 : 4, right: 10, left: compact ? 6 : 8, bottom: compact ? 4 : 28 }}>
          <ChartDefs />
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={axis}
            interval={0}
            angle={compact ? -45 : -20}
            textAnchor="end"
            height={compact ? 78 : 55}
            tickLine={false}
            axisLine={false}
            tickMargin={compact ? 4 : 8}
            tickFormatter={(value) => compactTick(String(value ?? ""), compact)}
          />
          <YAxis
            allowDecimals={false}
            tick={axis}
            tickLine={false}
            axisLine={false}
            tickCount={5}
            width={compact ? 30 : 40}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => [value?.toLocaleString() ?? "0", "Registrations"]}
            {...(showPercentages ? { content: <PercentageTooltip /> } : {})}
          />
          <Bar
            dataKey="value"
            name="Registrations"
            radius={[6, 6, 0, 0]}
            fillOpacity={0.95}
            fill={`url(#${gradientId(colors[0])})`}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={`url(#${gradientId(colors[index % colors.length])})`} />
            ))}
            {showPercentages && <LabelList dataKey="percentLabel" position="top" offset={6} fill="#334155" fontSize={10} fontWeight={700} fontFamily="inherit" />}
          </Bar>
          <Legend
            wrapperStyle={{ paddingTop: compact ? 4 : 16 }}
            formatter={(name: string) => <span style={{ fontSize: 11, color: "#64748b", fontWeight: 500 }}>{name}</span>}
          />
        </BarChart>
      </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

function PieCenterLabel({ viewBox, total }: { viewBox?: { cx?: number; cy?: number }; total: number }) {
  const cx = viewBox?.cx ?? 0;
  const cy = viewBox?.cy ?? 0;
  return (
    <g>
      <text x={cx} y={cy - 6} textAnchor="middle" dominantBaseline="middle" fill="#64748b" fontSize={9} fontWeight={700} letterSpacing="0.12em">TOTAL</text>
      <text x={cx} y={cy + 9} textAnchor="middle" dominantBaseline="middle" fill="#0f172a" fontSize={18} fontWeight={800}>{total.toLocaleString()}</text>
    </g>
  );
}

export function PieDistributionChart({
  title,
  data,
  loading = false,
}: {
  title: string;
  data: Distribution[];
  loading?: boolean;
}) {
  const [measureRef, width] = useElementWidth<HTMLDivElement>();
  const compact = width > 0 && width < 360;
  const items = pieLegendItems(data);
  const total = data.reduce((sum, row) => sum + row.value, 0);
  return (
    <ChartCard title={title} empty={!items.length} loading={loading}>
      <div ref={measureRef} className="h-full w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={items}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy={compact ? "42%" : "50%"}
              innerRadius={compact ? 40 : 54}
              outerRadius={compact ? 62 : 88}
              paddingAngle={4}
              isAnimationActive={false}
            >
              {items.map((_, i) => (
                <Cell key={i} fill={colors[i % colors.length]} />
              ))}
              <Label position="center" content={(props) => <PieCenterLabel viewBox={(props as { viewBox?: { cx?: number; cy?: number } }).viewBox} total={total} />} />
            </Pie>
            <Tooltip
              contentStyle={{
                ...tooltipStyle,
                background: "rgba(255, 255, 255, 0.98)",
              }}
              formatter={(value, name) => {
                const item = items.find((entry) => entry.name === name);
                return [`${value?.toLocaleString() ?? "0"} · ${(item?.percent ?? 0).toFixed(1)}%`, name];
              }}
            />
            <Legend
              layout={compact ? "horizontal" : "vertical"}
              align={compact ? "center" : "right"}
              verticalAlign={compact ? "bottom" : "middle"}
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ paddingTop: 0 }}
              formatter={(name: string) => {
                const item = items.find((entry) => entry.name === name);
                return <span style={{ fontSize: 11, color: "#475569", fontWeight: 500 }}>{item?.label ?? name}</span>;
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

export function TrendChart({
  title,
  data,
  loading = false,
}: {
  title: string;
  data: Distribution[];
  loading?: boolean;
}) {
  const [measureRef, width] = useElementWidth<HTMLDivElement>();
  const compact = width > 0 && width < 480;
  return (
    <ChartCard title={title} empty={!data.length} loading={loading}>
      <div ref={measureRef} className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: compact ? -4 : 28, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={axis}
            minTickGap={compact ? 14 : 24}
            tickLine={false}
            axisLine={false}
            tickMargin={compact ? 4 : 8}
            angle={compact ? -35 : -20}
            textAnchor="end"
            height={compact ? 66 : 64}
            tickFormatter={(value) => trendTick(String(value ?? ""), compact)}
          />
          <YAxis
            allowDecimals={false}
            tick={axis}
            tickLine={false}
            axisLine={false}
            tickCount={5}
            width={compact ? 30 : 40}
          />
          <Tooltip contentStyle={tooltipStyle} formatter={(value) => [value?.toLocaleString() ?? "0", "Registrations"]} />
          <Line
            type="monotone"
            dataKey="value"
            name="Registrations"
            stroke="#0ea5e9"
            strokeWidth={3}
            dot={false}
            activeDot={{ r: 6, fill: "#0ea5e9", stroke: "#fff", strokeWidth: 2 }}
            strokeLinecap="round"
            strokeLinejoin="round"
            animationDuration={800}
            animationEasing="ease-out"
          />
          <Legend
            wrapperStyle={{ paddingTop: 16 }}
            formatter={(name: string) => <span style={{ fontSize: 11, color: "#64748b", fontWeight: 500 }}>{name}</span>}
          />
        </LineChart>
      </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}