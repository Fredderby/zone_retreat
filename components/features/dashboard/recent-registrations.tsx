import Link from "next/link";
import type { RecentRegistration } from "@/lib/analytics/dashboard";

export function RecentRegistrations({ registrations }: { registrations: RecentRegistration[] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">Recent registrations</h2><Link href="/registrations" className="inline-flex min-h-11 items-center text-xs font-semibold text-blue-700 hover:underline">View all</Link></div>{!registrations.length ? <p className="rounded-lg bg-slate-50 p-5 text-sm text-slate-500">No registrations yet.</p> : <div className="divide-y divide-slate-100">{registrations.map((r) => <Link key={r.id} href={`/registrations/${r.id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50"><div className="min-w-0"><p className="truncate text-sm font-medium">{r.fullNameRaw}</p><p className="truncate text-xs text-slate-500">{r.registrationCode} · {r.regionGroupRaw ?? "Region not specified"}</p></div><div className="flex shrink-0 items-center gap-3"><span className={`rounded-full px-2 py-1 text-xs ${r.verificationStatus === "VERIFIED" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>{r.verificationStatus}</span><time className="hidden text-xs text-slate-400 sm:block">{new Date(r.createdAt).toLocaleDateString()}</time></div></Link>)}</div>}</section>
  );
}
