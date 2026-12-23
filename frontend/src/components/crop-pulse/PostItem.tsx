"use client";

import { CalendarDays, Clock, MapPin, MessageCircle, ThumbsUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Post } from "@/lib/api";
import { eventDate, eventTime, fullDate, timeAgo } from "@/lib/time";
import { Avatar } from "@/components/auth/UserMenu";
import { ImageGallery } from "./ImageGallery";
import { Chip, HiddenBadge, TypeBadge } from "./meta";

export function PostByline({ post }: { post: Post }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="flex min-w-0 items-center gap-2.5">
        <Avatar name={post.author.name} />
        <span className="min-w-0">
          <span className="block truncate font-semibold leading-tight">{post.author.name}</span>
          <span className="small-text block text-stone">
            <time dateTime={post.created_at} title={fullDate(post.created_at)}>{timeAgo(post.created_at)}</time>
            {post.updated_at && <span title={fullDate(post.updated_at)}> · Edited</span>}
          </span>
        </span>
      </span>
      <span className="ml-auto flex flex-wrap items-center gap-1.5">
        {post.hidden && <HiddenBadge />}
        <TypeBadge type={post.type} />
        {post.crop && <Chip>{post.crop}</Chip>}
      </span>
    </div>
  );
}

export function EventDetails({ post }: { post: Post }) {
  const [now] = useState(() => Date.now()); // read once, so the page renders the same every time
  if (post.type !== "event" || !post.event_at) return null;
  const ended = new Date(post.event_at).getTime() < now;
  return (
    <div className={`mt-4 rounded-lg border px-4 py-3 ${ended ? "border-line bg-mist" : "border-rust/25 bg-rust/[0.04]"}`}>
      {ended && <p className="mb-2 font-semibold text-stone">This event has ended.</p>}
      <ul className={`small-text space-y-1.5 ${ended ? "text-stone" : ""}`}>
        <li className="flex items-center gap-2.5">
          <CalendarDays className="size-4 shrink-0 text-rust" aria-hidden="true" />
          <span><span className="sr-only">Date: </span>{eventDate(post.event_at)}</span>
        </li>
        <li className="flex items-center gap-2.5">
          <Clock className="size-4 shrink-0 text-rust" aria-hidden="true" />
          <span><span className="sr-only">Time: </span>{eventTime(post.event_at)}</span>
        </li>
        <li className="flex items-center gap-2.5">
          <MapPin className="size-4 shrink-0 text-rust" aria-hidden="true" />
          <span><span className="sr-only">Location: </span>{post.event_location}</span>
        </li>
      </ul>
    </div>
  );
}

/** A post in a list: byline, title, event details, the first three lines, photos and counts. */
export function PostItem({ post }: { post: Post }) {
  const href = `/crop-pulse/${post.id}`;
  const reactions = Object.values(post.reactions).reduce((a, b) => a + b, 0);
  return (
    <article aria-labelledby={`post-${post.id}`} className={`py-7 ${post.hidden ? "opacity-70" : ""}`}>
      <PostByline post={post} />
      <h2 id={`post-${post.id}`} className="subheading mt-4">
        <Link href={href} className="hover:text-leaf hover:underline hover:underline-offset-4">{post.title}</Link>
      </h2>
      <EventDetails post={post} />
      <p className="mt-3 line-clamp-3 whitespace-pre-line text-canopy/90">{post.body}</p>
      <ImageGallery images={post.images} />
      <div className="small-text mt-4 flex items-center gap-5 text-stone">
        <span className="inline-flex items-center gap-1.5">
          <ThumbsUp className="size-4" aria-hidden="true" />
          {reactions} {reactions === 1 ? "reaction" : "reactions"}
        </span>
        <Link href={`${href}#comments`} className="inline-flex items-center gap-1.5 hover:text-leaf hover:underline">
          <MessageCircle className="size-4" aria-hidden="true" />
          {post.comment_count} {post.comment_count === 1 ? "comment" : "comments"}
        </Link>
        <Link href={href} className="ml-auto font-semibold text-leaf hover:underline">
          Read more<span className="sr-only">: {post.title}</span>
        </Link>
      </div>
    </article>
  );
}
