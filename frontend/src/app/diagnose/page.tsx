import type { Metadata } from "next";
import { NewConversation } from "./NewConversation";

export const metadata: Metadata = { title: "Check a leaf" };

export default function DiagnosePage() {
  return <NewConversation />;
}
