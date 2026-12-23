"""CropPulse photos: verified with Pillow, rotated upright, resized, saved as WebP without EXIF."""

import io
import os
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

UPLOAD_DIR = Path(os.environ.get("UPLOAD_DIR", "/app/uploads"))
MAX_BYTES = 5 * 1024 * 1024
MAX_IMAGES = 4
MAX_PIXELS = 40_000_000          # refuses decompression bombs before decoding
LONG_SIDE = 1600
FORMATS = {"JPEG", "PNG", "WEBP"}


def read_limited(file: UploadFile) -> bytes:
    data = file.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "This photo is over 5 MB. Choose a smaller one.")
    return data


def save_image(data: bytes) -> str:
    """Check the bytes are a real JPG, PNG or WebP image and store a clean copy. Returns the filename."""
    try:
        with Image.open(io.BytesIO(data)) as probe:
            if probe.format not in FORMATS:
                raise HTTPException(400, "Choose a JPG, PNG or WebP image.")
            if probe.width * probe.height > MAX_PIXELS:
                raise HTTPException(400, "This photo is too large in pixels.")
            probe.verify()                       # structure check; the image must be reopened afterwards
        with Image.open(io.BytesIO(data)) as im:
            im = ImageOps.exif_transpose(im)     # apply the camera's rotation, then forget its EXIF
            has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
            im = im.convert("RGBA" if has_alpha else "RGB")
            im.thumbnail((LONG_SIDE, LONG_SIDE), Image.LANCZOS)
            # Size in the name lets pages reserve the right space before the photo loads
            name = f"{uuid.uuid4().hex}_{im.width}x{im.height}.webp"
            UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
            im.save(UPLOAD_DIR / name, "WEBP", quality=82, method=4)  # no exif= argument: nothing is copied
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
        raise HTTPException(400, "Choose a JPG, PNG or WebP image.")
    return name


def delete_files(names: list[str]) -> None:
    for name in names:
        try:
            (UPLOAD_DIR / Path(name).name).unlink(missing_ok=True)
        except OSError:
            pass
