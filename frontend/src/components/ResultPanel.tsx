import { CircleAlert, CircleCheck, CircleHelp } from "lucide-react";
import type { Match } from "@/lib/api";
import { formatLabel, percent } from "@/lib/labels";

type Props = { matches: Match[] | null; threshold: number };

export function ResultPanel({ matches, threshold }: Props) {
  return (
    <section aria-labelledby="result-title" className="panel p-5 md:p-6">
      <h2 id="result-title" className="subheading">Result</h2>
      <div aria-live="polite">
        {matches && matches.length > 0 ? (
          <ResultBody key={matches.map((m) => m.label + m.confidence).join()} matches={matches} threshold={threshold} />
        ) : (
          <p className="mt-3 text-stone">Your result will appear here after you diagnose a photo.</p>
        )}
      </div>
    </section>
  );
}

function ResultBody({ matches, threshold }: { matches: Match[]; threshold: number }) {
  const [top, ...others] = matches;
  const label = formatLabel(top.label);
  const unsure = top.confidence < threshold;

  const status = unsure
    ? { Icon: CircleHelp, text: "Low confidence", tone: "text-stone" }
    : label.healthy
      ? { Icon: CircleCheck, text: "Looks healthy", tone: "text-leaf" }
      : { Icon: CircleAlert, text: "Signs of disease", tone: "text-rust" };

  return (
    <div className="fade-in mt-4">
      <p className={`flex items-center gap-2 font-semibold ${status.tone}`}>
        <status.Icon className="size-5 shrink-0" aria-hidden="true" />
        {status.text}
      </p>

      {unsure && (
        <p className="mt-3 rounded-md border border-edge bg-mist px-4 py-3">
          Not sure about this one. Try a sharper photo of a single leaf.
        </p>
      )}

      <p className={`mt-4 font-heading text-[28px] leading-tight font-semibold ${label.healthy || unsure ? "" : "text-rust"}`}>
        {label.text}
      </p>

      <p className="mt-4 flex items-baseline justify-between gap-4">
        <span className="font-semibold">{percent(top.confidence)} confidence</span>
        {unsure && <span className="small-text text-stone">Below {percent(threshold)}</span>}
      </p>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-mist" aria-hidden="true">
        <div
          className={`h-full rounded-full ${unsure ? "bg-edge" : label.healthy ? "bg-leaf" : "bg-rust"}`}
          style={{ width: `${Math.max(2, Math.round(top.confidence * 100))}%` }}
        />
      </div>

      {others.length > 0 && (
        <div className="mt-6">
          <p className="font-semibold">Other possible matches</p>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {others.map((m) => (
              <li key={m.label} className="flex justify-between gap-4 py-2.5">
                <span>{formatLabel(m.label).text}</span>
                <span className="text-stone tabular-nums">{percent(m.confidence)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="small-text mt-5 text-stone">This is a suggestion, not a confirmed diagnosis.</p>
    </div>
  );
}
