"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api, type PostType } from "@/lib/api";
import { POST_TYPES, DISCLAIMER } from "./meta";
import { PostFilters } from "./PostFilters";
import { PostList } from "./PostList";

export function Feed() {
  const params = useSearchParams();
  const raw = params.get("type") ?? "";
  const type = raw in POST_TYPES ? (raw as PostType) : "";
  const q = (params.get("q") ?? "").trim();
  const filtered = Boolean(type || q);

  return (
    <div className="container-page py-12 md:py-16">
      <div className="mx-auto max-w-[760px]">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
          <div>
            <h1 className="section-title">CropPulse</h1>
            <p className="mt-2 text-lg text-stone">Real experiences from farmers, field by field.</p>
          </div>
          <Link href="/crop-pulse/new" className="btn-primary">
            <Plus className="size-5" aria-hidden="true" /> Share an experience
          </Link>
        </div>

        <div className="mt-8">
          <PostFilters key={q} type={type} q={q} />
        </div>

        <div className="mt-6">
          <PostList
            queryKey={`${type}|${q}`}
            load={(cursor) => api.posts({ type, q, cursor })}
            empty={
              filtered ? (
                <div>
                  <p className="text-lg">No posts match your search.</p>
                  <Link href="/crop-pulse" className="btn-secondary mt-4">Clear filters</Link>
                </div>
              ) : (
                <div>
                  <p className="text-lg">No posts yet. Share the first experience from your field.</p>
                  <Link href="/crop-pulse/new" className="btn-primary mt-4">Share an experience</Link>
                </div>
              )
            }
          />
        </div>
        <p className="small-text mt-10 text-stone">{DISCLAIMER}</p>
      </div>
    </div>
  );
}
