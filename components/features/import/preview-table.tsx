import { MobileCard, MobileCardList } from "@/components/features/common/mobile-cards";
import type { RawRow } from "@/lib/import/parse";

const FOOTER_NOTE = "Showing first {count} rows; all 25 fields are checked.";

export function PreviewCards({ rows }: { rows: RawRow[] }) {
  if (!rows.length) return <p className="p-6 text-sm text-slate-500">No rows to preview.</p>;
  return (
    <MobileCardList label="Import preview as cards">
      {rows.map((row) => (
        <MobileCard
          key={row.index}
          title={`Row ${row.index}`}
          subtitle="Preview row"
          fields={Object.entries(row.values).slice(0, 8).map(([label, value]) => ({ label, value: value || "—", breakAll: true }))}
        />
      ))}
      <p className="col-span-full border-t border-slate-100 p-2 text-xs text-slate-500">{FOOTER_NOTE.replace("{count}", String(rows.length))}</p>
    </MobileCardList>
  );
}

export function PreviewTable({ rows }: { rows: RawRow[] }) {
  if (!rows.length) return <p className="p-6 text-sm text-slate-500">No rows to preview.</p>;
  return (
    <>
      <PreviewCards rows={rows} />
      <div className="executive-table-wrap hidden 2xl:block">
        <table className="executive-table min-w-[900px]">
          <thead>
            <tr>{["#", ...Object.keys(rows[0].values).slice(0, 8)].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.index} className="hover:bg-slate-50">
                <td className="px-3 py-2 text-slate-400">{row.index}</td>
                {Object.values(row.values).slice(0, 8).map((value, i) => <td key={i} className="max-w-[180px] truncate px-3 py-2">{value || <span className="text-slate-300">—</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-slate-100 p-2 text-xs text-slate-500">{FOOTER_NOTE.replace("{count}", String(rows.length))}</p>
      </div>
    </>
  );
}
