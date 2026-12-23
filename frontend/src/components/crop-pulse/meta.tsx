import { CalendarDays, CircleHelp, Sprout } from "lucide-react";
import type { PostType, ReactionType } from "@/lib/api";

export const POST_TYPES: Record<PostType, { label: string; plural: string; Icon: typeof Sprout; tone: string }> = {
  experience: { label: "Experience", plural: "Experiences", Icon: Sprout, tone: "bg-leaf/10 text-leaf" },
  question: { label: "Question", plural: "Questions", Icon: CircleHelp, tone: "bg-sun/30 text-[#6b4e08]" },
  event: { label: "Event", plural: "Events", Icon: CalendarDays, tone: "bg-rust/10 text-rust" },
};

export const REACTION_LABELS: Record<ReactionType, string> = {
  helpful: "Helpful",
  same_problem: "Same problem",
  thanks: "Thanks",
};

export function TypeBadge({ type }: { type: PostType }) {
  const { label, Icon, tone } = POST_TYPES[type];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[14px] font-semibold ${tone}`}>
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}

export const Chip = ({ children }: { children: React.ReactNode }) => (
  <span className="inline-flex items-center rounded-full border border-line px-2.5 py-0.5 text-[14px] text-stone">{children}</span>
);

export const HiddenBadge = () => (
  <span className="inline-flex items-center rounded-full bg-canopy px-2.5 py-0.5 text-[13px] font-semibold text-white">
    Hidden
  </span>
);

export const DISCLAIMER = "Posts are personal experiences, not expert advice.";
