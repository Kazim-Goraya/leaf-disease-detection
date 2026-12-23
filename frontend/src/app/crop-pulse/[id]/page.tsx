import type { Metadata } from "next";
import { Suspense } from "react";
import { BackToFeed, PostDetail } from "@/components/crop-pulse/PostDetail";

export const metadata: Metadata = { title: "CropPulse post" };

export default function PostPage() {
  return (
    <div className="container-page py-10 md:py-14">
      <div className="mx-auto max-w-[760px]">
        <BackToFeed />
        <div className="mt-6">
          <Suspense fallback={<div className="min-h-dvh" />}>
            <PostDetail />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
