import type { Metadata } from "next";
import { Suspense } from "react";
import { DiagnoseWorkspace, WorkspaceLoading } from "@/components/DiagnoseWorkspace";

export const metadata: Metadata = { title: "Check a leaf" };

export default function DiagnoseConversationPage() {
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <DiagnoseWorkspace />
    </Suspense>
  );
}
