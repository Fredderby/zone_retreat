import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-5 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">Page not found</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">We couldn’t find that page</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        The address may be incorrect, or the record may have been moved.
      </p>
      <Link href="/dashboard" className="mt-8 rounded-lg bg-[#0b1f3a] px-5 py-2.5 text-sm font-semibold text-white">
        Back to dashboard
      </Link>
    </main>
  );
}
