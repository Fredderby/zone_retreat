"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download, ExternalLink, LoaderCircle, QrCode, X } from "lucide-react";
import { toast } from "sonner";

export function SelfRegistrationShare({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const publicUrl = `${window.location.origin}/self-register`;
    setUrl(publicUrl);
    setQr("");
    let active = true;
    import("qrcode")
      .then(async (module) => {
        const QRCode = module.default ?? module;
        const dataUrl = await QRCode.toDataURL(publicUrl, { width: 520, margin: 2, color: { dark: "#0b1f3aff", light: "#ffffffff" } });
        if (active) setQr(dataUrl);
      })
      .catch(() => { if (active) toast.error("Could not generate the QR code."); });
    return () => { active = false; };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Self-registration link copied.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy the link.");
    }
  }

  function downloadQr() {
    if (!qr) return;
    const link = document.createElement("a");
    link.href = qr;
    link.download = "retreat-self-registration-qr.png";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="share-self-registration-title" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="relative w-full max-w-lg overflow-hidden rounded-[1.5rem] border border-[var(--border)] bg-white p-5 shadow-2xl sm:p-6">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-sky-400 via-blue-600 to-cyan-400" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-[0_14px_30px_-14px_rgba(37,99,235,.6)]" aria-hidden="true"><QrCode className="h-5 w-5" /></span>
            <div>
              <h2 id="share-self-registration-title" className="text-lg font-black tracking-[-0.03em] text-slate-950">Share self-registration link</h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">Participants can scan the QR code or open the link to register themselves. New registrations arrive as Pending.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close share panel" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50"><X className="h-4 w-4" /></button>
        </div>

        <div className="mt-5 flex flex-col items-center rounded-2xl border border-[var(--border)] bg-gradient-to-b from-slate-50 to-white p-4">
          {qr
            ? <img src={qr} alt={`QR code for ${url}`} width={220} height={220} className="h-[220px] w-[220px] rounded-xl border border-slate-200 bg-white p-2 shadow-sm" />
            : <div className="flex h-[220px] w-[220px] items-center justify-center rounded-xl border border-dashed border-slate-200 text-slate-400" role="status"><LoaderCircle className="h-5 w-5 animate-spin" /></div>}
          <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Scan to register</p>
          <p className="mt-0.5 max-w-full break-all text-center font-mono text-[11px] font-semibold text-slate-600">{url || "Preparing link…"}</p>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={() => void copyLink()} disabled={!url} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 shadow-sm transition hover:border-sky-300 hover:bg-sky-50 disabled:opacity-50">{copied ? <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}{copied ? "Copied" : "Copy link"}</button>
          <a href={url || "#"} target="_blank" rel="noreferrer" aria-disabled={!url || undefined} className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 shadow-sm transition hover:border-sky-300 hover:bg-sky-50 ${!url ? "pointer-events-none opacity-50" : ""}`}><ExternalLink className="h-4 w-4" aria-hidden="true" />Open form</a>
          <button type="button" onClick={downloadQr} disabled={!qr} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 px-4 text-xs font-bold text-white shadow-sm transition hover:brightness-105 disabled:opacity-50"><Download className="h-4 w-4" aria-hidden="true" />Download QR</button>
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-slate-400">Public self-registration can be opened or closed from Settings → Public self-registration.</p>
      </div>
    </div>
  );
}
