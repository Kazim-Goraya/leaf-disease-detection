import type { Metadata } from "next";
import { Suspense } from "react";
import { Feed } from "@/components/crop-pulse/Feed";

export const metadata: Metadata = {
  title: "CropPulse",
  description: "Real experiences from farmers, field by field: share what works, ask questions and find events.",
};

export default function CropPulsePage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Feed />
    </Suspense>
  );
}
