"""CropPulse: posts, photos, reactions, comments, reports and admin hiding. Every access rule is checked here."""

import re
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile
from psycopg.errors import UniqueViolation
from pydantic import BaseModel, Field

from . import db, uploads
from .auth import current_user, limiter, require_admin, require_user

router = APIRouter(prefix="/api")

PAGE_POSTS = 10
PAGE_COMMENTS = 20
POST_TYPES = ("experience", "question", "event")
REACTIONS = ("helpful", "same_problem", "thanks")
SIZE_RE = re.compile(r"_(\d+)x(\d+)\.webp$")


# ── Shapes returned to the browser (never an email, hash or token) ───────────
def _image(filename: str, alt: str | None, author: str) -> dict:
    m = SIZE_RE.search(filename)
    w, h = (int(m[1]), int(m[2])) if m else (None, None)
    return {"url": f"/uploads/{filename}", "alt": alt or f"Photo shared by {author}", "width": w, "height": h}


def _post(row: dict) -> dict:
    author = row["author_name"]
    counts = {k: int(row["reactions"].get(k, 0)) for k in REACTIONS}
    return {
        "id": row["id"], "type": row["type"], "title": row["title"], "body": row["body"], "crop": row["crop"],
        "event_at": row["event_at"].isoformat() if row["event_at"] else None,
        "event_location": row["event_location"],
        "author": {"id": str(row["author_id"]), "name": author},
        "images": [_image(i["filename"], i["alt"], author) for i in row["images"]],
        "reactions": counts, "my_reaction": row["my_reaction"],
        "comment_count": row["comment_count"], "hidden": row["hidden"],
        "created_at": row["created_at"].isoformat(),
        "updated_at": row["updated_at"].isoformat() if row["updated_at"] else None,
    }


def _comment(row: dict) -> dict:
    return {
        "id": row["id"], "body": row["body"], "author": {"id": str(row["author_id"]), "name": row["author_name"]},
        "hidden": row["hidden"], "created_at": row["created_at"].isoformat(),
        "updated_at": row["updated_at"].isoformat() if row["updated_at"] else None,
    }


def _is_admin(user: dict | None) -> bool:
    return bool(user and user["role"] == "admin")


POST_SELECT = """
SELECT p.*, u.name AS author_name,
  (SELECT count(*) FROM comments c WHERE c.post_id = p.id AND (NOT c.hidden OR %(admin)s))::int AS comment_count,
  COALESCE((SELECT jsonb_object_agg(t.type, t.n) FROM
            (SELECT type, count(*) AS n FROM reactions r WHERE r.post_id = p.id GROUP BY type) t), '{}') AS reactions,
  (SELECT r.type FROM reactions r WHERE r.post_id = p.id AND r.user_id = %(uid)s) AS my_reaction,
  COALESCE((SELECT jsonb_agg(jsonb_build_object('filename', i.filename, 'alt', i.alt_text) ORDER BY i.position)
            FROM post_images i WHERE i.post_id = p.id), '[]') AS images
FROM posts p JOIN users u ON u.id = p.author_id
"""


def _query_posts(where: list[str], params: dict, user: dict | None, limit: int) -> list[dict]:
    params = {**params, "admin": _is_admin(user), "uid": user["id"] if user else None, "limit": limit}
    if not _is_admin(user):
        where = [*where, "NOT p.hidden"]
    sql = POST_SELECT + (" WHERE " + " AND ".join(where) if where else "") + " ORDER BY p.id DESC LIMIT %(limit)s"
    with db.pool.connection() as conn:
        return conn.execute(sql, params).fetchall()


def _page(rows: list[dict], size: int, shape) -> dict:
    more = len(rows) > size
    rows = rows[:size]
    return {"items": [shape(r) for r in rows], "next_cursor": str(rows[-1]["id"]) if more and rows else None}


def _cursor(cursor: str | None) -> int | None:
    if not cursor:
        return None
    if not cursor.isdigit():
        raise HTTPException(422, "Invalid cursor")
    return int(cursor)


def _visible_post(post_id: int, user: dict | None) -> dict:
    rows = _query_posts(["p.id = %(pid)s"], {"pid": post_id}, user, 1)
    if not rows:
        raise HTTPException(404, "This post is no longer available.")
    return rows[0]


# ── Field checks shared by create and edit ───────────────────────────────────
def _clean_fields(type_: str, title: str, body: str, crop: str | None,
                  event_at: str | None, event_location: str | None) -> dict:
    title, body = title.strip(), body.strip()
    crop = (crop or "").strip() or None
    if not 5 <= len(title) <= 120:
        raise HTTPException(422, "The title needs 5 to 120 characters.")
    if not 20 <= len(body) <= 5000:
        raise HTTPException(422, "The text needs 20 to 5,000 characters.")
    if crop and len(crop) > 60:
        raise HTTPException(422, "The crop name can be up to 60 characters.")
    when, where = None, None
    if type_ == "event":
        try:
            when = datetime.fromisoformat((event_at or "").strip())
        except ValueError:
            raise HTTPException(422, "Enter the event's date and time.")
        if when.tzinfo is None:
            raise HTTPException(422, "The event time needs a time zone.")
        where = (event_location or "").strip()
        if not 1 <= len(where) <= 160:
            raise HTTPException(422, "Enter where the event takes place (up to 160 characters).")
    return {"title": title, "body": body, "crop": crop, "event_at": when, "event_location": where}


# ── Posts ────────────────────────────────────────────────────────────────────
@router.get("/posts")
def list_posts(type: str = "", q: str = "", cursor: str | None = None, user: dict | None = Depends(current_user)):
    where, params = [], {}
    if type:
        if type not in POST_TYPES:
            raise HTTPException(422, "Unknown post type")
        where.append("p.type = %(type)s"); params["type"] = type
    q = q.strip()[:100]
    if q:
        like = "%" + q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
        where.append("(p.title ILIKE %(q)s OR p.body ILIKE %(q)s OR p.crop ILIKE %(q)s)"); params["q"] = like
    if (c := _cursor(cursor)) is not None:
        where.append("p.id < %(cursor)s"); params["cursor"] = c
    return _page(_query_posts(where, params, user, PAGE_POSTS + 1), PAGE_POSTS, _post)


@router.get("/posts/mine")  # declared before /posts/{post_id}
def my_posts(cursor: str | None = None, user: dict = Depends(require_user)):
    where, params = ["p.author_id = %(me)s"], {"me": user["id"]}
    if (c := _cursor(cursor)) is not None:
        where.append("p.id < %(cursor)s"); params["cursor"] = c
    return _page(_query_posts(where, params, user, PAGE_POSTS + 1), PAGE_POSTS, _post)


@router.post("/posts", status_code=201)
def create_post(
    type: str = Form("experience"),
    title: str = Form(...),
    body: str = Form(...),
    crop: str | None = Form(None),
    event_at: str | None = Form(None),
    event_location: str | None = Form(None),
    images: list[UploadFile] = File(default=[]),
    alt_texts: list[str] = Form(default=[]),
    user: dict = Depends(require_user),
):
    if type not in POST_TYPES:
        raise HTTPException(422, "Unknown post type")
    fields = _clean_fields(type, title, body, crop, event_at, event_location)
    images = [f for f in images if f.filename]
    if len(images) > uploads.MAX_IMAGES:
        raise HTTPException(422, "You can add up to 4 photos.")
    limiter.hit(f"post:{user['id']}", 5, 600)

    contents = [uploads.read_limited(f) for f in images]  # size check for every photo before saving any
    saved: list[str] = []
    try:
        for data in contents:
            saved.append(uploads.save_image(data))
        with db.pool.connection() as conn, conn.transaction():
            row = conn.execute(
                """INSERT INTO posts (author_id, type, title, body, crop, event_at, event_location)
                   VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING id""",
                (user["id"], type, fields["title"], fields["body"], fields["crop"],
                 fields["event_at"], fields["event_location"]),
            ).fetchone()
            for pos, name in enumerate(saved):
                alt = (alt_texts[pos] if pos < len(alt_texts) else "").strip()[:200] or None
                conn.execute("INSERT INTO post_images (post_id, filename, alt_text, position) VALUES (%s, %s, %s, %s)",
                             (row["id"], name, alt, pos))
    except BaseException:
        uploads.delete_files(saved)  # never leave files for a post that wasn't saved
        raise
    return _post(_visible_post(row["id"], user))


@router.get("/posts/{post_id}")
def get_post(post_id: int, user: dict | None = Depends(current_user)):
    return _post(_visible_post(post_id, user))


class PostEdit(BaseModel):
    title: str = Field(max_length=500)
    body: str = Field(max_length=6000)
    crop: str | None = Field(default=None, max_length=200)
    event_at: str | None = Field(default=None, max_length=60)
    event_location: str | None = Field(default=None, max_length=400)


@router.patch("/posts/{post_id}")
def edit_post(post_id: int, edit: PostEdit, user: dict = Depends(require_user)):
    post = _visible_post(post_id, user)
    if str(post["author_id"]) != str(user["id"]):
        raise HTTPException(403, "You can only edit your own posts.")
    f = _clean_fields(post["type"], edit.title, edit.body, edit.crop, edit.event_at, edit.event_location)
    with db.pool.connection() as conn:
        conn.execute(
            """UPDATE posts SET title = %s, body = %s, crop = %s, event_at = %s, event_location = %s,
               updated_at = now() WHERE id = %s""",
            (f["title"], f["body"], f["crop"], f["event_at"], f["event_location"], post_id),
        )
    return _post(_visible_post(post_id, user))


@router.delete("/posts/{post_id}", status_code=204)
def delete_post(post_id: int, user: dict = Depends(require_user)):
    post = _visible_post(post_id, user)
    if str(post["author_id"]) != str(user["id"]) and not _is_admin(user):
        raise HTTPException(403, "You can only delete your own posts.")
    with db.pool.connection() as conn:
        conn.execute("DELETE FROM posts WHERE id = %s", (post_id,))
    uploads.delete_files([i["filename"] for i in post["images"]])
    return Response(status_code=204)


# ── Reactions ────────────────────────────────────────────────────────────────
class ReactionIn(BaseModel):
    type: Literal["helpful", "same_problem", "thanks"]


def _reaction_state(post_id: int, user: dict) -> dict:
    p = _post(_visible_post(post_id, user))
    return {"reactions": p["reactions"], "my_reaction": p["my_reaction"]}


@router.put("/posts/{post_id}/reaction")
def set_reaction(post_id: int, body: ReactionIn, user: dict = Depends(require_user)):
    _visible_post(post_id, user)
    limiter.hit(f"react:{user['id']}", 60, 60)
    with db.pool.connection() as conn:  # one reaction per user per post: a new choice replaces the old one
        conn.execute(
            """INSERT INTO reactions (post_id, user_id, type) VALUES (%s, %s, %s)
               ON CONFLICT (post_id, user_id) DO UPDATE SET type = EXCLUDED.type""",
            (post_id, user["id"], body.type),
        )
    return _reaction_state(post_id, user)


@router.delete("/posts/{post_id}/reaction")
def remove_reaction(post_id: int, user: dict = Depends(require_user)):
    _visible_post(post_id, user)
    with db.pool.connection() as conn:
        conn.execute("DELETE FROM reactions WHERE post_id = %s AND user_id = %s", (post_id, user["id"]))
    return _reaction_state(post_id, user)


# ── Comments ─────────────────────────────────────────────────────────────────
COMMENT_SELECT = """SELECT c.*, u.name AS author_name FROM comments c JOIN users u ON u.id = c.author_id"""


def _visible_comment(comment_id: int, user: dict | None) -> dict:
    with db.pool.connection() as conn:
        row = conn.execute(COMMENT_SELECT + " WHERE c.id = %s", (comment_id,)).fetchone()
    if not row or (row["hidden"] and not _is_admin(user)):
        raise HTTPException(404, "This comment is no longer available.")
    _visible_post(row["post_id"], user)  # a comment on a hidden post is hidden too
    return row


class CommentIn(BaseModel):
    body: str = Field(max_length=2000)


def _comment_text(body: str) -> str:
    text = body.strip()
    if not 1 <= len(text) <= 1000:
        raise HTTPException(422, "A comment needs 1 to 1,000 characters.")
    return text


@router.get("/posts/{post_id}/comments")
def list_comments(post_id: int, cursor: str | None = None, user: dict | None = Depends(current_user)):
    _visible_post(post_id, user)
    where, params = ["c.post_id = %(pid)s"], {"pid": post_id, "limit": PAGE_COMMENTS + 1}
    if not _is_admin(user):
        where.append("NOT c.hidden")
    if (c := _cursor(cursor)) is not None:
        where.append("c.id > %(cursor)s"); params["cursor"] = c
    with db.pool.connection() as conn:
        rows = conn.execute(COMMENT_SELECT + " WHERE " + " AND ".join(where) + " ORDER BY c.id LIMIT %(limit)s",
                            params).fetchall()
    return _page(rows, PAGE_COMMENTS, _comment)


@router.post("/posts/{post_id}/comments", status_code=201)
def add_comment(post_id: int, body: CommentIn, user: dict = Depends(require_user)):
    _visible_post(post_id, user)
    text = _comment_text(body.body)
    limiter.hit(f"comment:{user['id']}", 15, 300)
    with db.pool.connection() as conn:
        row = conn.execute("INSERT INTO comments (post_id, author_id, body) VALUES (%s, %s, %s) RETURNING id",
                           (post_id, user["id"], text)).fetchone()
    return _comment(_visible_comment(row["id"], user))


@router.patch("/comments/{comment_id}")
def edit_comment(comment_id: int, body: CommentIn, user: dict = Depends(require_user)):
    row = _visible_comment(comment_id, user)
    if str(row["author_id"]) != str(user["id"]):
        raise HTTPException(403, "You can only edit your own comments.")
    with db.pool.connection() as conn:
        conn.execute("UPDATE comments SET body = %s, updated_at = now() WHERE id = %s",
                     (_comment_text(body.body), comment_id))
    return _comment(_visible_comment(comment_id, user))


@router.delete("/comments/{comment_id}", status_code=204)
def delete_comment(comment_id: int, user: dict = Depends(require_user)):
    row = _visible_comment(comment_id, user)
    if str(row["author_id"]) != str(user["id"]) and not _is_admin(user):
        raise HTTPException(403, "You can only delete your own comments.")
    with db.pool.connection() as conn:
        conn.execute("DELETE FROM comments WHERE id = %s", (comment_id,))
    return Response(status_code=204)


# ── Reports and moderation ───────────────────────────────────────────────────
class ReportIn(BaseModel):
    post_id: int | None = None
    comment_id: int | None = None
    reason: Literal["spam", "harmful_advice", "abuse", "other"]


@router.post("/reports", status_code=201)
def report(body: ReportIn, user: dict = Depends(require_user)):
    if (body.post_id is None) == (body.comment_id is None):
        raise HTTPException(422, "Report one post or one comment.")
    if body.post_id is not None:
        _visible_post(body.post_id, user)
    else:
        _visible_comment(body.comment_id, user)
    limiter.hit(f"report:{user['id']}", 10, 600)
    try:
        with db.pool.connection() as conn:
            conn.execute("INSERT INTO reports (reporter_id, post_id, comment_id, reason) VALUES (%s, %s, %s, %s)",
                         (user["id"], body.post_id, body.comment_id, body.reason))
    except UniqueViolation:
        raise HTTPException(409, "You've already reported this.")
    return {"ok": True}


class HiddenIn(BaseModel):
    hidden: bool


@router.patch("/admin/posts/{post_id}")
def hide_post(post_id: int, body: HiddenIn, admin: dict = Depends(require_admin)):
    with db.pool.connection() as conn:
        if conn.execute("UPDATE posts SET hidden = %s WHERE id = %s RETURNING id", (body.hidden, post_id)).fetchone() is None:
            raise HTTPException(404, "This post is no longer available.")
    return _post(_visible_post(post_id, admin))


@router.patch("/admin/comments/{comment_id}")
def hide_comment(comment_id: int, body: HiddenIn, admin: dict = Depends(require_admin)):
    with db.pool.connection() as conn:
        if conn.execute("UPDATE comments SET hidden = %s WHERE id = %s RETURNING id", (body.hidden, comment_id)).fetchone() is None:
            raise HTTPException(404, "This comment is no longer available.")
    return _comment(_visible_comment(comment_id, admin))
