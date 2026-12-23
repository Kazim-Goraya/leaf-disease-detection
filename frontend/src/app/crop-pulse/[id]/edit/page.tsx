import type { Metadata } from "next";
import { Suspense } from "react";
import { BackToFeed } from "@/components/crop-pulse/PostDetail";
import { EditPost } from "@/components/crop-pulse/PostEditor";

export const metadata: Metadata = { title: "Edit post" };

export default function EditPostPage() {
  return (
    <div className="container-page py-10 md:py-14">
      <div className="mx-auto max-w-[760px]">
        <BackToFeed />
        <div className="mt-6">
          <Suspense fallback={<div className="min-h-dvh" />}>
            <EditPost />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
