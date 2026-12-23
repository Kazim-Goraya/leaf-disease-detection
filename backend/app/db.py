"""PostgreSQL access: migrations, and Diagnose conversations, chat messages and predictions."""

import json
import os
import uuid
from pathlib import Path

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

pool = ConnectionPool(os.environ["DATABASE_URL"], min_size=1, max_size=5, open=False,
                      kwargs={"row_factory": dict_row})

MIGRATIONS_DIR = Path(__file__).parent / "migrations"


def init_db() -> None:
    """Open the pool and apply any migration in app/migrations that hasn't run yet, in file order."""
    pool.open(wait=True)
    with pool.connection() as conn, conn.transaction():
        conn.execute("SELECT pg_advisory_xact_lock(4207311)")  # one migrator at a time
        conn.execute("""CREATE TABLE IF NOT EXISTS schema_migrations (
            version    text PRIMARY KEY,
            applied_at timestamptz NOT NULL DEFAULT now())""")
        done = {r["version"] for r in conn.execute("SELECT version FROM schema_migrations").fetchall()}
        for path in sorted(MIGRATIONS_DIR.glob("*.sql")):
            if path.stem in done:
                continue
            conn.execute(path.read_text(encoding="utf-8"))
            conn.execute("INSERT INTO schema_migrations (version) VALUES (%s)", (path.stem,))


def create_conversation(user_id: str | None = None) -> str:
    """Signed-in users keep one ongoing check, so their history builds up in one place."""
    with pool.connection() as conn:
        if user_id:
            row = conn.execute(
                "SELECT id FROM conversations WHERE user_id = %s ORDER BY created_at DESC LIMIT 1", (user_id,)
            ).fetchone()
            if row:
                return str(row["id"])
        cid = str(uuid.uuid4())
        conn.execute("INSERT INTO conversations (id, user_id) VALUES (%s, %s)", (cid, user_id))
    return cid


def conversation_visible(cid: str, user_id: str | None) -> bool:
    """A guest conversation is open to anyone with its link; an account's one only to its owner."""
    try:
        uuid.UUID(cid)
    except ValueError:
        return False
    with pool.connection() as conn:
        row = conn.execute("SELECT user_id FROM conversations WHERE id = %s", (cid,)).fetchone()
    return row is not None and (row["user_id"] is None or str(row["user_id"]) == user_id)


def list_messages(cid: str) -> list[dict]:
    with pool.connection() as conn:
        return conn.execute(
            "SELECT role, content FROM messages WHERE conversation_id = %s ORDER BY id", (cid,)
        ).fetchall()


def add_exchange(cid: str, question: str, answer: str) -> None:
    """Store a question and its answer together, so a failed reply never leaves half an exchange."""
    with pool.connection() as conn:
        conn.execute(
            "INSERT INTO messages (conversation_id, role, content) VALUES (%s, 'user', %s), (%s, 'assistant', %s)",
            (cid, question, cid, answer),
        )


def clear_messages(cid: str) -> None:
    """Delete the chat of a conversation; its predictions are kept."""
    with pool.connection() as conn:
        conn.execute("DELETE FROM messages WHERE conversation_id = %s", (cid,))


def add_prediction(cid: str, image: str, top3: list[dict]) -> None:
    with pool.connection() as conn:
        conn.execute(
            "INSERT INTO predictions (conversation_id, image, label, confidence, top3) VALUES (%s, %s, %s, %s, %s)",
            (cid, image, top3[0]["label"], top3[0]["confidence"], json.dumps(top3)),
        )


def list_predictions(cid: str) -> list[dict]:
    with pool.connection() as conn:
        rows = conn.execute(
            "SELECT image, label, confidence, created_at FROM predictions WHERE conversation_id = %s ORDER BY id DESC",
            (cid,),
        ).fetchall()
    return [{"image": r["image"], "label": r["label"], "confidence": round(r["confidence"], 4),
             "time": r["created_at"].isoformat()} for r in rows]


def latest_prediction(cid: str) -> dict | None:
    with pool.connection() as conn:
        row = conn.execute(
            "SELECT image, top3 FROM predictions WHERE conversation_id = %s ORDER BY id DESC LIMIT 1", (cid,)
        ).fetchone()
    return row
