"""Serve the built v9.6 workspace and API together for local QA or temporary preview."""

import os
import sys
from pathlib import Path

import uvicorn
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "apps/api"))
from monolith.main import app

dist = root / "dist"


@app.get("/", include_in_schema=False)
@app.get("/index.html", include_in_schema=False)
def index():
    return HTMLResponse(
        (dist / "index.html")
        .read_text()
        .replace('data-runtime="showcase"', 'data-runtime="production"')
    )


app.mount("/", StaticFiles(directory=dist, html=True), name="workspace")

if __name__ == "__main__":
    uvicorn.run(
        app,
        host=os.getenv("HOST", "127.0.0.1"),
        port=int(os.getenv("PORT", "3000")),
        access_log=False,
    )
