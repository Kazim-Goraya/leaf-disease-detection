"use client";

import { MessageCircle, Sprout } from "lucide-react";
import type { Match } from "@/lib/api";
import { useAssistant } from "@/lib/assistant";
import { formatLabel } from "@/lib/labels";

type Props = { matches: Match[] | null; threshold: number; disabled?: boolean };

/** Where treatment advice starts: questions here open the plant assistant with the latest result as context. */
export function TreatmentCard({ matches, threshold, disabled = false }: Props) {
  const { ask, setOpen } = useAssistant();
  const top = matches?.[0];
  const label = top ? formatLabel(top.label) : null;
  const unsure = !!top && top.confidence < threshold;

  let intro: string;
  let primary: { text: string; question: string } | null = null;
  let questions: string[];

  if (!top || !label) {
    intro = "Check a leaf first. The assistant then uses the result to suggest how to treat it.";
    questions = ["How do I spot early signs of disease?", "Which plant diseases spread fastest?"];
  } else if (unsure) {
    intro = "The result isn't certain, so a treatment plan could be wrong. Retake the photo, or ask a general question.";
    questions = [`What could cause these symptoms on ${label.plant.toLowerCase()}?`, "How do I take a clearer leaf photo?"];
  } else if (label.healthy) {
    intro = `This ${label.plant.toLowerCase()} leaf looks healthy. Ask how to keep it that way.`;
    questions = [`How often should I water ${label.plant.toLowerCase()}?`, `What diseases should I watch for on ${label.plant.toLowerCase()}?`];
  } else {
    intro = `The likely problem is ${label.condition} on ${label.plant.toLowerCase()}. Get a step-by-step plan from the assistant.`;
    primary = {
      text: "Get a treatment plan",
      question: `My ${label.plant.toLowerCase()} has ${label.condition}. Give me a step-by-step treatment plan.`,
    };
    questions = [`How does ${label.condition} spread?`, "How can I prevent it next season?"];
  }

  return (
    <section aria-labelledby="treatment-title" className="panel p-5 md:p-6">
      <h2 id="treatment-title" className="subheading flex items-center gap-2">
        <Sprout className="size-5 text-leaf" aria-hidden="true" />
        Treatment
      </h2>
      <p className="mt-3 text-stone">{intro}</p>

      <div className="mt-5 flex flex-wrap gap-2">
        {primary && (
          <button type="button" className="btn-primary" disabled={disabled} onClick={() => ask(primary.question)}>
            {primary.text}
          </button>
        )}
        {questions.map((q) => (
          <button
            key={q}
            type="button"
            disabled={disabled}
            onClick={() => ask(q)}
            className="small-text min-h-11 rounded-md border border-edge px-3 py-2 text-left transition-colors duration-150 hover:bg-mist"
          >
            {q}
          </button>
        ))}
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="text-link mt-5 inline-flex items-center gap-2 font-semibold"
      >
        <MessageCircle className="size-4" aria-hidden="true" />
        Ask your own question
      </button>

      <p className="small-text mt-5 text-stone">
        Advice comes from an AI assistant. Check with a local agriculture expert before using any chemical treatment.
      </p>
    </section>
  );
}
