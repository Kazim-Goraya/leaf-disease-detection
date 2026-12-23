"""Accounts: Argon2id passwords, cookie sessions, origin checks and rate limits."""

import hashlib
import os
import re
import secrets
import threading
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from . import db

FRONTEND_ORIGIN = os.environ.get("FRONTEND_ORIGIN", "http://localhost:3000").rstrip("/")
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "false").lower() == "true"
COOKIE_NAME = "phytoscan_session"
# Readable by the site's scripts and holds no secret: it only says "a session may exist", so
# signed-out visitors aren't asked for /api/auth/me (which would answer 401 on every page)
HINT_COOKIE = "phytoscan_signed_in"
COOKIE_DOMAIN = os.environ.get("COOKIE_DOMAIN") or None  # e.g. ".example.com" when site and API are subdomains
SESSION_DAYS = 30

hasher = PasswordHasher()  # Argon2id with the library's recommended parameters
# Verified when the email is unknown, so a wrong email takes as long as a wrong password
_DUMMY_HASH = hasher.hash(secrets.token_urlsafe(16))
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


# ── Rate limits (in memory: the API runs as one process) ─────────────────────
class RateLimiter:
    def __init__(self) -> None:
        self._hits: dict[str, deque] = defaultdict(deque)
        self._lock = threading.Lock()

    def hit(self, key: str, limit: int, window_s: int) -> None:
        """Count one attempt for `key`; raise 429 when it is over `limit` within `window_s` seconds."""
        now = time.monotonic()
        with self._lock:
            q = self._hits[key]
            while q and q[0] <= now - window_s:
                q.popleft()
            if len(q) >= limit:
                raise HTTPException(429, "Too many attempts. Try again in a few minutes.")
            q.append(now)


limiter = RateLimiter()


def client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


# ── Sessions ─────────────────────────────────────────────────────────────────
def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def public_user(row: dict) -> dict:
    return {"id": str(row["id"]), "name": row["name"], "email": row["email"], "role": row["role"]}


def start_session(response: Response, user_id: str) -> None:
    token = secrets.token_urlsafe(32)
    expires = datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)
    with db.pool.connection() as conn:
        conn.execute("DELETE FROM sessions WHERE user_id = %s AND expires_at < now()", (user_id,))
        conn.execute("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (%s, %s, %s)",
                     (_token_hash(token), user_id, expires))
    response.set_cookie(COOKIE_NAME, token, max_age=SESSION_DAYS * 86400, httponly=True,
                        samesite="lax", secure=COOKIE_SECURE, path="/", domain=COOKIE_DOMAIN)
    response.set_cookie(HINT_COOKIE, "1", max_age=SESSION_DAYS * 86400, httponly=False,
                        samesite="lax", secure=COOKIE_SECURE, path="/", domain=COOKIE_DOMAIN)


def current_user(request: Request) -> dict | None:
    """The signed-in user, or None. Expired sessions are removed."""
    token = request.cookies.get(COOKIE_NAME)
    if not token or len(token) > 200:
        return None
    with db.pool.connection() as conn:
        row = conn.execute(
            """SELECT u.id, u.name, u.email, u.role, s.expires_at FROM sessions s
               JOIN users u ON u.id = s.user_id WHERE s.token_hash = %s""",
            (_token_hash(token),),
        ).fetchone()
        if row and row["expires_at"] <= datetime.now(timezone.utc):
            conn.execute("DELETE FROM sessions WHERE token_hash = %s", (_token_hash(token),))
            return None
    return row


def require_user(user: dict | None = Depends(current_user)) -> dict:
    if user is None:
        raise HTTPException(401, "Sign in to continue")
    return user


def require_admin(user: dict = Depends(require_user)) -> dict:
    if user["role"] != "admin":
        raise HTTPException(403, "Admins only")
    return user


# ── Routes ───────────────────────────────────────────────────────────────────
router = APIRouter(prefix="/api/auth")


class SignUp(BaseModel):  # no `role`: accounts are never created as admins
    name: str = Field(min_length=1, max_length=80)
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(max_length=256)


class SignIn(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=256)


def _clean_email(email: str) -> str:
    return email.strip().lower()


@router.post("/sign-up", status_code=201)
def sign_up(body: SignUp, request: Request, response: Response):
    email, name = _clean_email(body.email), body.name.strip()
    limiter.hit(f"auth-ip:{client_ip(request)}", 20, 600)
    limiter.hit(f"auth-email:{email}", 8, 600)
    if not name:
        raise HTTPException(422, "Enter your name")
    if not EMAIL_RE.match(email):
        raise HTTPException(422, "Enter a valid email")
    if len(body.password) < 8:
        raise HTTPException(422, "Use at least 8 characters.")
    password_hash = hasher.hash(body.password)
    with db.pool.connection() as conn:
        row = conn.execute(
            """INSERT INTO users (name, email, password_hash) VALUES (%s, %s, %s)
               ON CONFLICT (email) DO NOTHING RETURNING id, name, email, role""",
            (name, email, password_hash),
        ).fetchone()
    if row is None:
        raise HTTPException(409, "An account with this email already exists. Sign in instead.")
    start_session(response, str(row["id"]))
    return public_user(row)


@router.post("/sign-in")
def sign_in(body: SignIn, request: Request, response: Response):
    email = _clean_email(body.email)
    limiter.hit(f"auth-ip:{client_ip(request)}", 20, 600)
    limiter.hit(f"auth-email:{email}", 8, 600)
    with db.pool.connection() as conn:
        row = conn.execute("SELECT id, name, email, role, password_hash FROM users WHERE email = %s",
                           (email,)).fetchone()
    try:
        hasher.verify(row["password_hash"] if row else _DUMMY_HASH, body.password)
        ok = row is not None
    except (VerificationError, InvalidHashError):
        ok = False
    if not ok:
        raise HTTPException(401, "Email or password is incorrect.")
    if hasher.check_needs_rehash(row["password_hash"]):
        with db.pool.connection() as conn:
            conn.execute("UPDATE users SET password_hash = %s WHERE id = %s", (hasher.hash(body.password), row["id"]))
    start_session(response, str(row["id"]))
    return public_user(row)


@router.post("/sign-out", status_code=204)
def sign_out(request: Request, response: Response, user: dict = Depends(require_user)):
    token = request.cookies.get(COOKIE_NAME, "")
    with db.pool.connection() as conn:
        conn.execute("DELETE FROM sessions WHERE token_hash = %s", (_token_hash(token),))
    response.delete_cookie(COOKIE_NAME, path="/", httponly=True, samesite="lax", secure=COOKIE_SECURE, domain=COOKIE_DOMAIN)
    response.delete_cookie(HINT_COOKIE, path="/", samesite="lax", secure=COOKIE_SECURE, domain=COOKIE_DOMAIN)


@router.get("/me")
def me(user: dict | None = Depends(current_user)):
    if user is None:
        # Session ended: drop the hint too, so the site stops asking
        refused = JSONResponse({"detail": "Sign in to continue"}, status_code=401)
        refused.delete_cookie(HINT_COOKIE, path="/", samesite="lax", secure=COOKIE_SECURE, domain=COOKIE_DOMAIN)
        return refused
    return public_user(user)
