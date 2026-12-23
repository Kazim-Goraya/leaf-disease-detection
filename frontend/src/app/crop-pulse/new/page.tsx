import type { Metadata } from "next";
import { BackToFeed } from "@/components/crop-pulse/PostDetail";
import { NewPost } from "@/components/crop-pulse/PostEditor";

export const metadata: Metadata = { title: "Share an experience" };

export default function NewPostPage() {
  return (
    <div className="container-page py-10 md:py-14">
      <div className="mx-auto max-w-[760px]">
        <BackToFeed />
        <div className="mt-6"><NewPost /></div>
      </div>
    </div>
  );
}
