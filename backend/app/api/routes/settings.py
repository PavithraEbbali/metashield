from fastapi import APIRouter
from app.services.openmetadata.client import OpenMetadataClient

router = APIRouter()

@router.get("/settings/status")
async def get_settings_status():
    client = OpenMetadataClient()
    tables = await client.get_tables()
    healthy = bool(tables)

    return {
        "healthy": healthy,
        "status": "connected" if healthy else "disconnected",
        "url": getattr(client, "base_url", None),
    }

@router.post("/integrations/openmetadata/test")
async def test_openmetadata_connection():
    client = OpenMetadataClient()
    tables = await client.get_tables()
    healthy = bool(tables)

    return {
        "connected": healthy,  
        "success": healthy,
        "healthy": healthy,
        "status": "connected" if healthy else "disconnected",
        "url": getattr(client, "base_url", None),
    }