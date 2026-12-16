"""Bounded text extraction. Retain the supplied document separately from its excerpt."""

import base64
import hashlib
import io
import re
import uuid
import zipfile
from xml.etree import ElementTree

from fastapi import HTTPException
from pypdf import PdfReader

from .team_store import now, put

SOURCES = {"brief": "scope", "brand": "brand", "transcript": "scope", "seo": "seo"}
MAX = 4 * 1024 * 1024


def extract(name, data):
    if not data or len(data) > MAX:
        raise HTTPException(413, "Each document must contain 1 byte to 4 MiB.")
    ext = name.rsplit(".", 1)[-1].lower()
    try:
        if ext == "pdf":
            reader = PdfReader(io.BytesIO(data))
            if reader.is_encrypted or len(reader.pages) > 60:
                raise ValueError
            text = "\n".join(page.extract_text() for page in reader.pages)
        elif ext == "docx":
            with (
                zipfile.ZipFile(io.BytesIO(data)) as archive,
                archive.open("word/document.xml") as file,
            ):
                raw = file.read(MAX + 1)
            if len(raw) > MAX or b"<!DOCTYPE" in raw.upper():
                raise ValueError
            text = " ".join(
                x.text or ""
                for x in ElementTree.fromstring(raw).iter()
                if x.tag.endswith("}t")
            )
        elif ext in ("txt", "md", "csv", "srt", "vtt", "json"):
            text = data.decode("utf-8-sig")
        else:
            raise ValueError
        text = text.strip()
        if not text or "\x00" in text:
            raise ValueError
    except Exception:  # noqa: BLE001 - normalise parser failures without returning document contents.
        raise HTTPException(
            422, "Provide readable UTF-8 text, DOCX or a text PDF of up to 60 pages."
        ) from None
    return text


def collect(files):
    if not 1 <= len(files) <= 6:
        raise HTTPException(422, "Upload one to six documents.")
    items = []
    for file in files:
        name = re.split(r"[/\\]", file.filename or "")[-1][:180]
        data = file.file.read(MAX + 1)
        items.append((name, data, extract(name, data)))
    return items


def save(c, t, p, category, items):
    files, excerpts = [], []
    for name, data, text in items:
        key = uuid.uuid4().hex
        put(
            c,
            t,
            "file",
            key,
            {"project": p["id"], "data": base64.b64encode(data).decode()},
        )
        files.append(
            {
                "id": key,
                "name": name,
                "size": len(data),
                "sha256": hashlib.sha256(data).hexdigest(),
                "characters": len(text),
            }
        )
        excerpts.append(text[: 6000 // len(items)])
    versions = p["sources"].setdefault(category, [])
    versions.append(
        {
            "files": files,
            "at": now(),
            "version": len(versions) + 1,
            "text": "\n".join(excerpts),
        }
    )
