"use client";

import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Distribution } from "@/lib/analytics/dashboard";

const colors = ["#0b1f3a", "#1d4ed8", "#3b82f6", "#93c5fd", "#b88a44", "#10b981", "#f59e0b", "#64748b", "#8b5cf6", "#ef4444"];
const axis = { fontSize: 11, fill: "#64748b" };

export function ChartCard({ title, children, empty }: { title: string; children: React.ReactNode; empty: boolean }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-sm font-semibold text-slate-800">{title}</h2><div className="h-72">{empty ? <div className="flex h-full items-center justify-center rounded-lg bg-slate-50 text-sm text-slate-500">No registration data yet.</div> : children}</div></div>;
}

export function BarDistributionChart({ title, data }: { title: string; data: Distribution[] }) {
  const chartData = [...data].sort((a, b) => b.value - a.value).slice(0, 12);
  return <ChartCard title={title} empty={!chartData.length}><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 4, right: 8, left: -12, bottom: 24 }}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="name" tick={axis} interval={0} angle={-25} textAnchor="end" height={55} /><YAxis allowDecimals={false} tick={axis} /><Tooltip /><Bar dataKey="value" name="Registrations" radius={[5, 5, 0, 0]} fill="#1d4ed8" /><Legend /></BarChart></ResponsiveContainer></ChartCard>;
}

export function PieDistributionChart({ title, data }: { title: string; data: Distribution[] }) { return <ChartCard title={title} empty={!data.length}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={52} outerRadius={88} paddingAngle={3}>{data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></ChartCard>; }

export function TrendChart({ title, data }: { title: string; data: Distribution[] }) { return <ChartCard title={title} empty={!data.length}><ResponsiveContainer width="100%" height="100%"><LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="name" tick={axis} minTickGap={24} /><YAxis allowDecimals={false} tick={axis} /><Tooltip /><Line type="monotone" dataKey="value" name="Registrations" stroke="#0b1f3a" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} /></LineChart></ResponsiveContainer></ChartCard>; }
