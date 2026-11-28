import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from .database import init_db
from .api.routes import router
from .api.auth import router as auth_router

app = FastAPI(title="SELLERIQ API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")
app.include_router(auth_router, prefix="/api")


@app.on_event("startup")
def startup():
    init_db()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/")
def serve_root():
    return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))


# Serve the built React frontend (production) from the backend
FRONTEND_DIST = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend", "dist")


@app.get("/{full_path:path}")
def serve_spa(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(404, "Not found")
    if full_path == "api" or full_path == "":
        raise HTTPException(404, "Not found")
    if full_path and os.path.isfile(os.path.join(FRONTEND_DIST, full_path)):
        return FileResponse(os.path.join(FRONTEND_DIST, full_path))
    return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))

