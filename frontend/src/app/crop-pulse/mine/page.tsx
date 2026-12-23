import type { Metadata } from "next";
import { BackToFeed } from "@/components/crop-pulse/PostDetail";
import { MyPosts } from "@/components/crop-pulse/MyPosts";

export const metadata: Metadata = { title: "My posts" };

export default function MyPostsPage() {
  return (
    <div className="container-page py-10 md:py-14">
      <div className="mx-auto max-w-[760px]">
        <BackToFeed />
        <div className="mt-6"><MyPosts /></div>
      </div>
    </div>
  );
}
