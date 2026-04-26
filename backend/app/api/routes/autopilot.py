from fastapi import APIRouter
from app.services.openmetadata.client import OpenMetadataClient
from app.services.governance.scorer import GovernanceScorer
from app.services.pii.detector import PIIDetector
from app.services.fixes.safe_writeback import SafeWritebackService
from datetime import datetime

router = APIRouter()
ALLOWED_DEMO_TABLES = {"customers", "employees", "orders"}

@router.post("/scan")
async def run_governance_scan():
    global last_scan_timestamp
    client = OpenMetadataClient()
    assets = await client.fetch_assets()
    assets = [asset for asset in assets if asset.get("name") in ALLOWED_DEMO_TABLES]
    detector = PIIDetector()
    scorer = GovernanceScorer()
    results = []
    total_issues = 0
    critical_issues = 0
    for asset in assets:
        asset['pii_detected'] = detector.detect_pii(asset['columns'])
        governance = scorer.calculate_score(asset)
        issues = len(governance['recommendations'])
        total_issues += issues
        if governance['risk_level'] == 'high':
            critical_issues += issues
        result = {
            'table_name': asset['name'],
            'database': 'metashield_demo',
            'columns': [c['name'] for c in asset['columns']],
            'suspicious_pii_columns': [p['column_name'] for p in asset['pii_detected']],
            'missing_owner': not asset.get('owner'),
            'missing_description': not asset.get('description'),
            'missing_tags': not asset.get('tags'),
            'governance_score': governance['score'],
            'recommendations': governance['recommendations']
        }
        results.append(result)
    improvements = sum(len(r['recommendations']) for r in results)
    last_scan_timestamp = datetime.now().isoformat()
    return {
        "status": "scan_completed",
        "total_assets_scanned": len(assets),
        "total_issues_found": total_issues,
        "critical_issues": critical_issues,
        "results": results,
        "improvements": improvements,
        "last_scan_timestamp": last_scan_timestamp
    }

@router.post("/apply")
async def apply_recommendations():
    # Simulate applying recommendations - does not write to OpenMetadata
    client = OpenMetadataClient()
    assets = await client.fetch_assets()
    assets = [asset for asset in assets if asset.get("name") in ALLOWED_DEMO_TABLES]
    detector = PIIDetector()
    scorer = GovernanceScorer()
    grouped_fixes = {}
    for asset in assets:
        asset['pii_detected'] = detector.detect_pii(asset['columns'])
        governance = scorer.calculate_score(asset)
        if asset['name'] not in grouped_fixes:
            grouped_fixes[asset['name']] = []
        for rec in governance['recommendations']:
            grouped_fixes[asset['name']].append(rec)
    return {
        "status": "simulated",
        "grouped_fixes": grouped_fixes,
        "message": "Fix plan generated. No changes were written to OpenMetadata."
    }

@router.post("/apply-fixes")
async def apply_safe_fixes():
    """Apply safe fixes to OpenMetadata - writes table descriptions and PII column annotations"""
    client = OpenMetadataClient()
    detector = PIIDetector()
    
    try:
        # Use real OpenMetadata tables without fallback for write-back operations
        assets = await client.get_real_tables_no_fallback()
        assets = [asset for asset in assets if asset.get("name") in ALLOWED_DEMO_TABLES]
        print("Autopilot writeback scoped assets:", [(a.get("name"), a.get("id"), a.get("fullyQualifiedName")) for a in assets])
    except Exception as e:
        print(f"Failed to fetch real OpenMetadata tables: {str(e)}")
        # Return error response instead of using fallback seed data
        return {
            'success': False,
            'mode': 'openmetadata_writeback',
            'summary': {
                'attempted': 0,
                'updated': 0,
                'partially_updated': 0,
                'skipped': 0,
                'failed': 0
            },
            'results': [],
            'error': f'Unable to connect to OpenMetadata: {str(e)}'
        }
    
    # Build PII detection map by table
    pii_detected_by_table = {}
    for asset in assets:
        table_name = asset.get('name', 'unknown')
        pii_detected = detector.detect_pii(asset.get('columns', []))
        pii_detected_by_table[table_name] = pii_detected
    
    # Apply safe fixes
    writeback_service = SafeWritebackService(client)
    result = await writeback_service.apply_safe_fixes(assets, pii_detected_by_table)
    
    return result