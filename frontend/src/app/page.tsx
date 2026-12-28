import { ArrowRight, Check, X } from "lucide-react";
import Link from "next/link";
import { Hero } from "@/components/Hero";
import { ScrollReveal } from "@/components/ScrollReveal";

const steps = [
  { title: "Photograph one leaf.", body: "Use daylight and fill the frame with the leaf." },
  { title: "Review the matches.", body: "See the top three results with a confidence score for each." },
  { title: "Ask a question.", body: "Use the chat to learn about symptoms and care." },
];

const dos = ["One leaf", "Sharp focus", "Even light", "Plain background"];
const avoids = ["Whole plants", "Blur", "Strong shadows", "Several leaves together"];

export default function Home() {
  return (
    <>
      <Hero />
      <ScrollReveal />

      <section aria-labelledby="how-title" className="section">
        <div className="container-page">
          <h2 data-reveal="" id="how-title" className="section-title">From photo to answer</h2>
          <ol className="mt-10 grid gap-10 md:mt-14 md:grid-cols-3 md:gap-8">
            {steps.map((step, i) => (
              <li
                key={step.title}
                data-reveal=""
                style={{ "--reveal-delay": `${i * 120}ms` } as React.CSSProperties}
                className="border-t-2 border-leaf pt-6"
              >
                <span className="font-heading text-5xl font-semibold text-leaf" aria-hidden="true">
                  {i + 1}
                </span>
                <h3 className="subheading mt-4">
                  <span className="sr-only">Step {i + 1}: </span>
                  {step.title}
                </h3>
                <p className="mt-2 text-stone">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="photo-title" className="section border-y border-line bg-surface">
        <div className="container-page">
          <h2 data-reveal="" id="photo-title" className="section-title">A clear photo gives a better result</h2>
          <p data-reveal="" className="measure mt-4 text-stone">
            The model learned from close-up photos of single leaves. The closer your photo is to that, the more
            reliable the result.
          </p>
          <div className="mt-10 grid gap-6 md:grid-cols-2 md:gap-8">
            <div data-reveal="" className="rounded-xl border border-line p-6 md:p-8">
              <h3 className="subheading flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-full bg-leaf text-white">
                  <Check className="size-5" aria-hidden="true" />
                </span>
                Do
              </h3>
              <ul className="mt-5 space-y-3">
                {dos.map((item) => (
                  <li key={item} className="flex items-center gap-3">
                    <Check className="size-5 shrink-0 text-leaf" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div data-reveal="" style={{ "--reveal-delay": "120ms" } as React.CSSProperties} className="rounded-xl border border-line p-6 md:p-8">
              <h3 className="subheading flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-full bg-rust text-white">
                  <X className="size-5" aria-hidden="true" />
                </span>
                Avoid
              </h3>
              <ul className="mt-5 space-y-3">
                {avoids.map((item) => (
                  <li key={item} className="flex items-center gap-3">
                    <X className="size-5 shrink-0 text-rust" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="limits-title" className="section">
        <div className="container-page">
          <h2 data-reveal="" id="limits-title" className="section-title">Know the limits</h2>
          <p data-reveal="" className="measure mt-6">
            PhytoScan recognises 38 classes, including healthy leaves. It can&apos;t identify a plant or disease
            outside that list, and it can be wrong. Before treating a crop, confirm the result with a local
            agriculture expert.
          </p>
          <Link data-reveal="" href="/about#classes" className="text-link mt-6 inline-flex items-center gap-2 py-2">
            See supported classes and test results
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section aria-labelledby="cta-title" className="border-t border-line bg-surface py-16 md:py-24">
        <div data-reveal="" className="container-page flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <h2 id="cta-title" className="section-title">Have a leaf to check?</h2>
          <Link href="/diagnose" className="btn-primary">Check a leaf</Link>
        </div>
      </section>
    </>
  );
}
