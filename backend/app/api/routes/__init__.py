from fastapi import APIRouter

from .dashboard import router as dashboard_router
from .catalog import router as catalog_router
from .autopilot import router as autopilot_router
from .policies import router as policies_router
from .mcp import router as mcp_router
from .settings import router as settings_router
from .openmetadata import router as openmetadata_router

router = APIRouter()

router.include_router(dashboard_router, prefix="/dashboard")
router.include_router(catalog_router, prefix="/catalog")
router.include_router(autopilot_router, prefix="/autopilot")
router.include_router(policies_router, prefix="/policies")
router.include_router(mcp_router, prefix="/mcp")
router.include_router(settings_router)
router.include_router(openmetadata_router, prefix="/openmetadata")