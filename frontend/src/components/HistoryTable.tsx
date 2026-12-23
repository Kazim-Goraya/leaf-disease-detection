import type { Prediction } from "@/lib/api";
import { formatLabel, percent } from "@/lib/labels";
import { LOW_CONFIDENCE } from "@/lib/metrics";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function Confidence({ value }: { value: number }) {
  return (
    <>
      {percent(value)}
      {value < LOW_CONFIDENCE && <span className="text-stone"> (not sure)</span>}
    </>
  );
}

export function HistoryTable({ predictions }: { predictions: Prediction[] | null }) {
  return (
    <section aria-labelledby="history-title" className="panel p-5 md:p-6">
      <h2 id="history-title" className="subheading">History</h2>

      {predictions === null ? (
        <p className="mt-3 text-stone" role="status">Loading history…</p>
      ) : predictions.length === 0 ? (
        <p className="mt-3 text-stone">No leaves checked yet. Your results will appear here.</p>
      ) : (
        <>
          {/* Small screens: stacked list */}
          <ul className="mt-4 divide-y divide-line border-y border-line sm:hidden">
            {predictions.map((p, i) => (
              <li key={i} className="py-3">
                <p className="font-semibold">{formatLabel(p.label).text}</p>
                <p className="small-text mt-1 text-stone">
                  <Confidence value={p.confidence} /> confidence · {dateFormat.format(new Date(p.time))}
                </p>
                <p className="small-text mt-1 truncate text-stone" title={p.image}>{p.image}</p>
              </li>
            ))}
          </ul>

          {/* Larger screens: table */}
          <div className="relative mt-4 hidden overflow-x-auto sm:block">
            <table className="w-full text-left">
              <caption className="sr-only">Leaves checked in this conversation, newest first</caption>
              <thead>
                <tr className="border-b border-line text-stone">
                  <th scope="col" className="py-3 pr-4 font-semibold">Photo name</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Result</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Confidence</th>
                  <th scope="col" className="py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody>
                {predictions.map((p, i) => (
                  <tr key={i} className="border-b border-line last:border-0">
                    <td className="max-w-56 truncate py-3 pr-4" title={p.image}>{p.image}</td>
                    <td className="py-3 pr-4">{formatLabel(p.label).text}</td>
                    <td className="py-3 pr-4 tabular-nums whitespace-nowrap"><Confidence value={p.confidence} /></td>
                    <td className="py-3 whitespace-nowrap text-stone">{dateFormat.format(new Date(p.time))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
