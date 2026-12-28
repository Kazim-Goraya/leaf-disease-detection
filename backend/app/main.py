"""PhytoScan API: leaf predictions, plant chat and history, accounts and CropPulse."""

import io
import json
import logging
import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, Field

from . import auth, community, db, uploads
from .auth import FRONTEND_ORIGIN, current_user
from .chat import ChatUnavailable, stream_reply
from .model import CLASSES, LeafModel

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
ALLOWED_FORMATS = {"JPEG", "PNG"}

state: dict = {}
log = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    db.init_db()
    state["model"] = LeafModel()
    yield
    db.pool.close()


app = FastAPI(title="PhytoScan API", lifespan=lifespan)

UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


@app.middleware("http")
async def require_frontend_origin(request: Request, call_next):
    """Changes are only accepted from the PhytoScan site itself (blocks cross-site request forgery)."""
    if request.method in UNSAFE_METHODS and request.headers.get("origin", "").rstrip("/") != FRONTEND_ORIGIN:
        return JSONResponse({"detail": "Requests must come from the PhytoScan site"}, status_code=403)
    return await call_next(request)


# Added last so it runs first: even refused requests carry CORS headers the browser can read
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN],  # exact origin: credentials are never allowed for "*"
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Content-Type"],
)
app.include_router(auth.router)
app.include_router(community.router)
uploads.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads.UPLOAD_DIR), name="uploads")


def require_conversation(cid: str, user: dict | None) -> None:
    """404 for unknown conversations and for one that belongs to a different account."""
    if not db.conversation_visible(cid, str(user["id"]) if user else None):
        raise HTTPException(404, "Conversation not found")


class NewMessage(BaseModel):
    content: str = Field(min_length=1, max_length=2000)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/classes")
def classes() -> list[str]:
    return CLASSES


@app.post("/api/conversations", status_code=201)
def create_conversation(user: dict | None = Depends(current_user)):
    return {"id": db.create_conversation(str(user["id"]) if user else None)}


@app.get("/api/conversations/{cid}/messages")
def get_messages(cid: str, user: dict | None = Depends(current_user)):
    require_conversation(cid, user)
    return db.list_messages(cid)


@app.post("/api/conversations/{cid}/messages")
def post_message(cid: str, body: NewMessage, user: dict | None = Depends(current_user)):
    """Stream the answer as one JSON object per line: {"text": ...} pieces, then {"done": true} once it is
    saved, or {"error": true} if it broke off (nothing is saved then)."""
    require_conversation(cid, user)
    question = body.content.strip()
    if not question:
        raise HTTPException(422, "Message is empty")

    context = None
    latest = db.latest_prediction(cid)
    if latest:
        readable = state["model"].readable
        matches = ", ".join(f"{readable[m['label']]} ({m['confidence'] * 100:.0f}%)" for m in latest["top3"])
        context = f"photo '{latest['image']}', top matches: {matches}"

    pieces = stream_reply(db.list_messages(cid), question, context)
    try:
        first = next(pieces)  # wait for the first words, so a failure to start is still a plain 502
    except ChatUnavailable as e:
        log.warning("Chat reply failed to start: %s", e)
        raise HTTPException(502, "The assistant is unavailable")

    def events():
        answer = first
        yield json.dumps({"text": first}) + "\n"
        try:
            for piece in pieces:
                answer += piece
                yield json.dumps({"text": piece}) + "\n"
            db.add_exchange(cid, question, answer.strip())
        except Exception as e:  # headers are already sent, so the failure has to travel in the stream
            log.warning("Chat reply broke off: %s", e)
            yield json.dumps({"error": True}) + "\n"
            return
        yield json.dumps({"done": True}) + "\n"

    return StreamingResponse(events(), media_type="application/x-ndjson", headers={"Cache-Control": "no-store"})


@app.delete("/api/conversations/{cid}/messages", status_code=204)
def clear_messages(cid: str, user: dict | None = Depends(current_user)) -> None:
    """Start the chat over: the assistant no longer sees the earlier messages."""
    require_conversation(cid, user)
    db.clear_messages(cid)


@app.post("/api/conversations/{cid}/predictions")
def post_prediction(cid: str, file: UploadFile = File(...), user: dict | None = Depends(current_user)):
    require_conversation(cid, user)
    data = file.file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "File is over 10 MB")
    try:
        image = Image.open(io.BytesIO(data))
        if image.format not in ALLOWED_FORMATS:
            raise HTTPException(415, "Only JPG and PNG images are accepted")
        image.load()
    except (UnidentifiedImageError, OSError):
        raise HTTPException(415, "Only JPG and PNG images are accepted")

    top3 = state["model"].predict(image)
    name = os.path.basename(file.filename or "photo")[:200] or "photo"
    db.add_prediction(cid, name, top3)
    return {"top3": top3}


@app.get("/api/conversations/{cid}/predictions")
def get_predictions(cid: str, user: dict | None = Depends(current_user)):
    require_conversation(cid, user)
    return db.list_predictions(cid)
