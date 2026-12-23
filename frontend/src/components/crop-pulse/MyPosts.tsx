"use client";

import Link from "next/link";
import { useSignedInPage } from "@/components/auth/AuthProvider";
import { api } from "@/lib/api";
import { PostList, PostSkeleton } from "./PostList";

export function MyPosts() {
  const { status, user } = useSignedInPage();
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="section-title">My posts</h1>
          {user && <p className="mt-2 text-stone">Everything you&apos;ve shared on CropPulse.</p>}
        </div>
        <Link href="/crop-pulse/new" className="btn-primary">Share an experience</Link>
      </div>
      <div className="mt-8">
        {status !== "signed-in" ? (
          <PostSkeleton />
        ) : (
          <PostList
            queryKey={`mine|${user?.id}`}
            load={(cursor) => api.myPosts(cursor)}
            empty={
              <div>
                <p className="text-lg">You haven&apos;t posted yet.</p>
                <Link href="/crop-pulse/new" className="btn-primary mt-4">Share an experience</Link>
              </div>
            }
          />
        )}
      </div>
    </>
  );
}
