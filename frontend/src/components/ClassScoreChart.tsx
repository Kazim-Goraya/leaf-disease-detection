import { formatLabel } from "@/lib/labels";
import type { ClassMetric } from "@/lib/metrics";

// `min` is inclusive; the lowest band matches the rust-coloured F1 scores in the table
const BANDS = [
  { name: "Excellent", range: "F1 of 0.990 or higher", min: 0.99, color: "var(--color-leaf)" },
  { name: "Strong", range: "F1 from 0.970 to 0.989", min: 0.97, color: "#5b9f78" },
  { name: "Weaker", range: "F1 below 0.970", min: -Infinity, color: "var(--color-rust)" },
];

const CENTER = 120;
const RADIUS = 78;
const LABEL_RADIUS = 107;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 3;

/** Ring chart: how many classes fall in each F1 band. */
export function ClassScoreChart({ classes }: { classes: ClassMetric[] }) {
  const total = classes.length;
  const groups = BANDS.map((band, i) => ({
    ...band,
    members: classes.filter((c) => c.f1 >= band.min && (i === 0 || c.f1 < BANDS[i - 1].min)),
  })).filter((g) => g.members.length > 0);
  const segments = groups.map((g, i) => {
    const before = groups.slice(0, i).reduce((sum, p) => sum + p.members.length, 0);
    const middle = ((before + g.members.length / 2) / total) * 2 * Math.PI;
    return {
      ...g,
      length: (g.members.length / total) * CIRCUMFERENCE,
      offset: (before / total) * CIRCUMFERENCE,
      // Rounded so server and browser render identical markup
      x: (CENTER + LABEL_RADIUS * Math.sin(middle)).toFixed(2),
      y: (CENTER - LABEL_RADIUS * Math.cos(middle)).toFixed(2),
    };
  });

  return (
    <figure className="mt-6 grid items-center gap-8 rounded-xl border border-line bg-surface p-5 md:grid-cols-[260px_1fr] md:gap-12 md:p-8">
      <svg
        viewBox="0 0 240 240"
        className="mx-auto w-full max-w-[260px]"
        role="img"
        aria-label={`Classes by F1 score: ${groups.map((g) => `${g.members.length} ${g.name.toLowerCase()}`).join(", ")}`}
      >
        {segments.map((s) => (
          <g key={s.name}>
            <circle
              cx={CENTER}
              cy={CENTER}
              r={RADIUS}
              fill="none"
              stroke={s.color}
              strokeWidth={26}
              strokeDasharray={`${(s.length - GAP).toFixed(2)} ${(CIRCUMFERENCE - s.length + GAP).toFixed(2)}`}
              strokeDashoffset={(-s.offset - GAP / 2).toFixed(2)}
              transform={`rotate(-90 ${CENTER} ${CENTER})`}
              pointerEvents="stroke"
              className="transition-opacity duration-150 hover:opacity-80"
            >
              <title>{`${s.name}: ${s.members.length} of ${total} classes (${s.range})`}</title>
            </circle>
            <text x={s.x} y={s.y} textAnchor="middle" dominantBaseline="central" className="fill-canopy text-base font-semibold">
              {s.members.length}
            </text>
          </g>
        ))}
        <text x={CENTER} y={CENTER - 6} textAnchor="middle" className="fill-canopy font-heading text-4xl font-semibold">{total}</text>
        <text x={CENTER} y={CENTER + 20} textAnchor="middle" className="fill-stone text-[15px]">classes</text>
      </svg>

      <figcaption>
        <p className="font-semibold">Classes grouped by F1 score</p>
        <ul className="mt-4 space-y-4">
          {groups.map((g) => (
            <li key={g.name} className="flex gap-3">
              <span className="mt-1.5 size-3.5 shrink-0 rounded-sm" style={{ backgroundColor: g.color }} aria-hidden="true" />
              <div>
                <p><strong className="font-semibold">{g.name}</strong>: {g.members.length} classes</p>
                <p className="small-text text-stone">{g.range}</p>
                {g.min === -Infinity && (
                  <p className="small-text mt-1 text-stone">{g.members.map((c) => formatLabel(c.label).text).join("; ")}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
