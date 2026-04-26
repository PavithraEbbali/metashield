from fastapi import APIRouter
from app.services.openmetadata.client import OpenMetadataClient
from app.services.governance.scorer import GovernanceScorer
from app.services.pii.detector import PIIDetector

router = APIRouter()

ALLOWED_DEMO_TABLES = {"customers", "employees", "orders"}

@router.get("/assets")
async def get_assets():
    from app.api.routes.autopilot import run_governance_scan

    client = OpenMetadataClient()
    try:
        # Try to fetch real OpenMetadata tables first
        tables = await client.get_real_tables_no_fallback()
    except Exception as e:
        print(f"Failed to fetch real OpenMetadata tables for catalog: {str(e)}")
        # Fall back to seed data only for read-only catalog display if real API is unavailable
        tables = client._get_seed_data()
    
    filtered_tables = [table for table in tables if table.get("name") in ALLOWED_DEMO_TABLES]
    if not filtered_tables:
        available = [table.get("name") for table in tables if table.get("name")]
        print("Catalog filter matched no allowed demo tables. Available table names:", available)

    scan_response = await run_governance_scan()
    scan_results = scan_response.get("results", []) if isinstance(scan_response, dict) else []
    scan_map = {result.get("table_name"): result for result in scan_results}

    detector = PIIDetector()
    scorer = GovernanceScorer()
    assets = []
    for table in filtered_tables:
        pii_detected = detector.detect_pii(table.get('columns', []))
        governance = scorer.calculate_score(table)
        scan_data = scan_map.get(table.get("name"), {})
        governance_score = scan_data.get("governance_score", governance["score"])
        recommendations = scan_data.get("recommendations", governance["recommendations"])
        suspicious_pii_columns = scan_data.get("suspicious_pii_columns", [p["column_name"] for p in pii_detected])

        asset = {
            "id": table.get("id", table["name"]),
            "name": table["name"],
            "fullyQualifiedName": table.get("fullyQualifiedName", table["name"]),
            "description": table.get("description", ""),
            "owner": table.get("owner", {}).get("name") if table.get("owner") else None,
            "tags": table.get("tags", []),
            "columns": table.get("columns", []),
            "type": "table",
            "governance_score": governance_score,
            "governanceScore": governance_score,
            "suspicious_pii_columns": suspicious_pii_columns,
            "recommendations": recommendations
        }
        assets.append(asset)
    return assets

@router.get("/assets/{asset_id}")
async def get_asset_detail(asset_id: str):
    client = OpenMetadataClient()
    tables = await client.fetch_assets()
    table = next((t for t in tables if t.get("id", t["name"]) == asset_id), None)
    if not table:
        return {"error": "Asset not found"}
    detector = PIIDetector()
    scorer = GovernanceScorer()
    pii_detected = detector.detect_pii(table.get('columns', []))
    governance = scorer.calculate_score(table)
    asset = {
        "id": table.get("id", table["name"]),
        "name": table["name"],
        "fullyQualifiedName": table.get("fullyQualifiedName", table["name"]),
        "description": table.get("description", ""),
        "owner": table.get("owner", {}).get("name") if table.get("owner") else None,
        "tags": table.get("tags", []),
        "columns": table.get("columns", []),
        "type": "table",
        "governance_score": governance["score"],
        "governanceScore": governance["score"],
        "suspicious_pii_columns": [p["column_name"] for p in pii_detected],
        "recommendations": governance["recommendations"]
    }
    return asset