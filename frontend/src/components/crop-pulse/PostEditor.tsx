"use client";

import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useSignedInPage } from "@/components/auth/AuthProvider";
import { api, ApiError, type Post } from "@/lib/api";
import { Unavailable } from "./PostDetail";
import { PostForm } from "./PostForm";

const Waiting = () => (
  <p className="flex items-center gap-2 py-16 text-stone" role="status">
    <LoaderCircle className="size-5 animate-spin" aria-hidden="true" /> Loading…
  </p>
);

/** /crop-pulse/new: signed-in visitors only. */
export function NewPost() {
  const { status } = useSignedInPage();
  if (status !== "signed-in") return <Waiting />;
  return (
    <>
      <h1 className="section-title">Share an experience</h1>
      <p className="mt-2 text-stone">Tell other farmers what you saw, what you tried and what happened.</p>
      <div className="mt-8"><PostForm /></div>
    </>
  );
}

/** /crop-pulse/[id]/edit: the author only. */
export function EditPost() {
  const { id } = useParams<{ id: string }>();
  const { status, user } = useSignedInPage();
  const [post, setPost] = useState<Post | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (status !== "signed-in") return;
    let current = true;
    api
      .post(id)
      .then((p) => current && setPost(p))
      .catch((e) => current && e instanceof ApiError && setMissing(true));
    return () => {
      current = false;
    };
  }, [id, status]);

  if (missing) return <Unavailable />;
  if (status !== "signed-in" || !post) return <Waiting />;
  if (post.author.id !== user?.id) {
    return (
      <div className="py-10" role="alert">
        <h1 className="section-title">You can only edit your own posts.</h1>
        <Link href={`/crop-pulse/${post.id}`} className="btn-primary mt-6">Back to the post</Link>
      </div>
    );
  }
  return (
    <>
      <h1 className="section-title">Edit post</h1>
      <div className="mt-8"><PostForm post={post} /></div>
    </>
  );
}
