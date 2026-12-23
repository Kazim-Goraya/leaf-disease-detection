"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatLabel } from "@/lib/labels";

/** Supported classes, loaded from the API and grouped by plant. */
export function ClassList() {
  const [classes, setClasses] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.classes().then(setClasses).catch(() => setFailed(true));
  }, []);

  if (failed) return <p className="mt-6 text-rust" role="alert">The class list couldn&apos;t load. Check that the server is running.</p>;
  if (!classes) return <p className="mt-6 text-stone" role="status">Loading classes…</p>;

  const byPlant = new Map<string, string[]>();
  for (const raw of classes) {
    const { plant, condition } = formatLabel(raw);
    byPlant.set(plant, [...(byPlant.get(plant) ?? []), condition]);
  }

  return (
    <>
      <p className="mt-4 text-stone">{classes.length} classes across {byPlant.size} plants.</p>
      <dl className="mt-6 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {[...byPlant].map(([plant, conditions]) => (
          <div key={plant} className="border-t border-line py-4">
            <dt className="font-semibold">{plant}</dt>
            <dd className="mt-1 text-stone">
              {conditions.map((c) => c[0].toUpperCase() + c.slice(1)).join(", ")}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
