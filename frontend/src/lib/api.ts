export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type Message = { role: "user" | "assistant"; content: string };
export type Match = { label: string; confidence: number }; // 0 to 1
export type Prediction = { image: string; label: string; confidence: number; time: string };

export type User = { id: string; name: string; email: string; role: "user" | "admin" };
export type Author = { id: string; name: string };
export type ReactionType = "helpful" | "same_problem" | "thanks";
export type PostType = "experience" | "question" | "event";
export type PostImage = { url: string; alt: string; width: number | null; height: number | null };

export type Post = {
  id: number;
  type: PostType;
  title: string;
  body: string;
  crop: string | null;
  event_at: string | null;
  event_location: string | null;
  author: Author;
  images: PostImage[];
  reactions: Record<ReactionType, number>;
  my_reaction: ReactionType | null;
  comment_count: number;
  hidden: boolean;
  created_at: string;
  updated_at: string | null;
};

export type Comment = {
  id: number;
  body: string;
  author: Author;
  hidden: boolean;
  created_at: string;
  updated_at: string | null;
};

export type Page<T> = { items: T[]; next_cursor: string | null };
export type PostFields = {
  title: string;
  body: string;
  crop: string;
  event_at: string | null;
  event_location: string;
};
export type ReportReason = "spam" | "harmful_advice" | "abuse" | "other";

/** Carries the HTTP status (0 when the server can't be reached) and the server's message. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public detail: string | null = null,
  ) {
    super(detail ?? `Request failed (${status})`);
  }
}

/** Sends a request and throws ApiError unless it succeeded. */
async function send(path: string, init?: RequestInit): Promise<Response> {
  let res: Response;
  try {
    // The session cookie travels with every request (it is HttpOnly, so scripts never see it)
    res = await fetch(`${API_BASE}/api${path}`, { ...init, credentials: "include" });
  } catch {
    throw new ApiError(0);
  }
  if (!res.ok) {
    const detail = await res
      .json()
      .then((b) => (typeof b?.detail === "string" ? b.detail : null))
      .catch(() => null);
    throw new ApiError(res.status, detail);
  }
  return res;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await send(path, init);
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

/** Reads a chat reply as it is written. Resolves once the server has saved it; throws if it breaks off. */
async function streamReply(id: string, content: string, onText: (piece: string) => void): Promise<void> {
  const res = await send(`/conversations/${id}/messages`, json("POST", { content }));
  if (!res.body) throw new ApiError(0);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) throw new ApiError(0); // ended without the "done" line
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? ""; // the last line may still be incomplete
    for (const line of lines) {
      if (!line) continue;
      const event = JSON.parse(line) as { text?: string; done?: true; error?: true };
      if (event.error) throw new ApiError(502);
      if (event.text) onText(event.text);
      if (event.done) return;
    }
  }
}

const query = (params: Record<string, string | null | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `?${s}` : "";
};

export const imageUrl = (url: string) => `${API_BASE}${url}`;

export const api = {
  // Diagnose
  createConversation: () => request<{ id: string }>("/conversations", { method: "POST" }),
  messages: (id: string) => request<Message[]>(`/conversations/${id}/messages`),
  streamReply,
  clearMessages: (id: string) => request<void>(`/conversations/${id}/messages`, { method: "DELETE" }),
  predictions: (id: string) => request<Prediction[]>(`/conversations/${id}/predictions`),
  predict: (id: string, file: File) => {
    const body = new FormData();
    body.append("file", file);
    return request<{ top3: Match[] }>(`/conversations/${id}/predictions`, { method: "POST", body });
  },
  classes: () => request<string[]>("/classes"),

  // Accounts
  me: () => request<User>("/auth/me"),
  signUp: (name: string, email: string, password: string) => request<User>("/auth/sign-up", json("POST", { name, email, password })),
  signIn: (email: string, password: string) => request<User>("/auth/sign-in", json("POST", { email, password })),
  signOut: () => request<void>("/auth/sign-out", { method: "POST" }),

  // CropPulse
  posts: (p: { type?: string; q?: string; cursor?: string | null }) => request<Page<Post>>(`/posts${query(p)}`),
  myPosts: (cursor?: string | null) => request<Page<Post>>(`/posts/mine${query({ cursor })}`),
  post: (id: number | string) => request<Post>(`/posts/${id}`),
  editPost: (id: number, f: PostFields) => request<Post>(`/posts/${id}`, json("PATCH", f)),
  deletePost: (id: number) => request<void>(`/posts/${id}`, { method: "DELETE" }),
  react: (id: number, type: ReactionType) =>
    request<Pick<Post, "reactions" | "my_reaction">>(`/posts/${id}/reaction`, json("PUT", { type })),
  unreact: (id: number) => request<Pick<Post, "reactions" | "my_reaction">>(`/posts/${id}/reaction`, { method: "DELETE" }),
  comments: (id: number, cursor?: string | null) => request<Page<Comment>>(`/posts/${id}/comments${query({ cursor })}`),
  addComment: (id: number, body: string) => request<Comment>(`/posts/${id}/comments`, json("POST", { body })),
  editComment: (id: number, body: string) => request<Comment>(`/comments/${id}`, json("PATCH", { body })),
  deleteComment: (id: number) => request<void>(`/comments/${id}`, { method: "DELETE" }),
  report: (target: { post_id: number } | { comment_id: number }, reason: ReportReason) =>
    request<{ ok: true }>("/reports", json("POST", { ...target, reason })),
  hidePost: (id: number, hidden: boolean) => request<Post>(`/admin/posts/${id}`, json("PATCH", { hidden })),
  hideComment: (id: number, hidden: boolean) => request<Comment>(`/admin/comments/${id}`, json("PATCH", { hidden })),
};

/** Create a post with photos. Uses XMLHttpRequest because fetch can't report upload progress. */
export function createPost(form: FormData, onProgress: (fraction: number) => void): Promise<Post> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}/api/posts`);
    xhr.withCredentials = true;
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response as Post);
      else reject(new ApiError(xhr.status, typeof xhr.response?.detail === "string" ? xhr.response.detail : null));
    };
    xhr.onerror = () => reject(new ApiError(0));
    xhr.send(form);
  });
}
