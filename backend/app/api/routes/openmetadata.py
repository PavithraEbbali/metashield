from fastapi import APIRouter
from app.services.openmetadata.client import OpenMetadataClient

router = APIRouter()

@router.get("/health")
async def get_health():
    client = OpenMetadataClient()
    try:
        tables = await client.get_tables()
        healthy = len(tables) > 0
    except:
        healthy = False
    return {"healthy": healthy}

@router.get("/tables")
async def get_tables():
    client = OpenMetadataClient()
    tables = await client.get_tables()
    return tables