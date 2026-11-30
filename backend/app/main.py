from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import agents, auth, clarity, knowledge
from app.modules.positioning.router import router as positioning_router
from app.modules.visibility.router import router as visibility_router
from app.modules.school_career.router import router as school_career_router
from app.modules.graduate_launch.router import router as graduate_launch_router
from app.modules.founder_growth.router import router as founder_growth_router
from app.modules.institutions.router import router as institutions_router
from app.modules.enterprise_workforce.router import router as enterprise_workforce_router
from app.modules.incubators.router import router as incubators_router
from app.core.config import get_settings
from app.core.errors import register_exception_handlers
from app.core.logging import configure_logging, get_logger
from app.core.rate_limit import RateLimitMiddleware
from app.db.base import Base
from app.db.seed import seed_database
from app.db.session import SessionLocal, engine

settings = get_settings()
configure_logging(settings.debug)
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.validate_production_config()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
        logger.info("database_initialized_and_seeded")
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Module 01: Complete Career Clarity Engine REST API (FastAPI + LangGraph + RAG)",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RateLimitMiddleware)
register_exception_handlers(app)

app.include_router(auth.router, prefix="/api/v1")
app.include_router(clarity.router, prefix="/api/v1")
app.include_router(agents.router, prefix="/api/v1")
app.include_router(knowledge.router, prefix="/api/v1")
app.include_router(positioning_router, prefix="/api/v1")
app.include_router(visibility_router, prefix="/api/v1")
app.include_router(school_career_router, prefix="/api/v1")
app.include_router(graduate_launch_router, prefix="/api/v1")
app.include_router(founder_growth_router, prefix="/api/v1")
app.include_router(institutions_router, prefix="/api/v1")
app.include_router(enterprise_workforce_router, prefix="/api/v1")
app.include_router(incubators_router, prefix="/api/v1")


@app.get("/health", tags=["Health"])
def health_check() -> dict:
    return {
        "status": "ok",
        "module": "careertech-ai-os",
        "db_mode": "sqlite" if settings.database_url.startswith("sqlite") else "postgresql",
        "llm_mode": "live" if settings.has_live_llm else "deterministic_fallback",
        "assessment_methodology": settings.assessment_methodology,
        "storage_backend": settings.storage_backend,
    }
