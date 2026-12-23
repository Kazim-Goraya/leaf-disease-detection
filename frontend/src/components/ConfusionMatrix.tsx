import { formatLabel } from "@/lib/labels";

type Props = { classes: string[]; matrix: number[][] };

/** Rows are the true class, columns the predicted class. Columns are numbered to keep the table narrow. */
export function ConfusionMatrix({ classes, matrix }: Props) {
  return (
    <div className="relative mt-6 overflow-x-auto rounded-xl border border-line bg-surface" tabIndex={0} role="region" aria-label="Confusion matrix, scrolls sideways">
      <table className="small-text border-collapse tabular-nums">
        <caption className="sr-only">
          Confusion matrix. Each row is the true class; each column is the class the model predicted, numbered in the same order as the rows.
        </caption>
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-10 bg-surface px-3 py-2 text-left font-semibold">True class ↓ / predicted →</th>
            {classes.map((c, j) => (
              <th key={c} scope="col" className="min-w-10 px-1 py-2 text-center font-semibold text-stone" title={formatLabel(c).text}>
                {j + 1}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => {
            const total = row.reduce((a, b) => a + b, 0) || 1;
            return (
              <tr key={classes[i]} className="border-t border-line">
                <th scope="row" className="sticky left-0 z-10 bg-surface px-3 py-1.5 text-left font-normal whitespace-nowrap">
                  <span className="text-stone">{i + 1}.</span> {formatLabel(classes[i]).text}
                </th>
                {row.map((n, j) => {
                  if (n === 0) return <td key={j} className="px-1 py-1.5"><span className="sr-only">0</span></td>;
                  const diagonal = i === j;
                  const share = n / total;
                  return (
                    <td
                      key={j}
                      className={`px-1 py-1.5 text-center ${diagonal ? "bg-leaf font-semibold text-white" : "font-semibold text-rust"}`}
                      style={diagonal ? undefined : { backgroundColor: `rgba(168, 70, 31, ${Math.min(0.18, 0.06 + share * 2)})` }}
                      title={`${formatLabel(classes[i]).text} predicted as ${formatLabel(classes[j]).text}: ${n}`}
                    >
                      {n}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
