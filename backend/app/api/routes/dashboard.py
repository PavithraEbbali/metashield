from fastapi import APIRouter
from app.services.openmetadata.client import OpenMetadataClient
from app.services.governance.scorer import GovernanceScorer
from app.services.pii.detector import PIIDetector
from datetime import datetime

router = APIRouter()
ALLOWED_DEMO_TABLES = {"customers", "employees", "orders"}

@router.get("/summary")
async def get_dashboard_summary():
    client = OpenMetadataClient()
    assets = await client.fetch_assets()

    assets = [
        asset for asset in assets
        if asset.get("name") in ALLOWED_DEMO_TABLES
    ]

    print("Dashboard scoped assets:", [a.get("name") for a in assets])
    
    detector = PIIDetector()
    scorer = GovernanceScorer()
    
    total_assets = len(assets)
    pii_risks = 0
    missing_owners = 0
    missing_descriptions = 0
    total_score = 0
    total_issues = 0
    critical_issues = 0
    
    for asset in assets:
        # Detect PII
        asset['pii_detected'] = detector.detect_pii(asset['columns'])
        pii_risks += len(asset['pii_detected'])
        
        # Check missing metadata
        if not asset.get('owner'):
            missing_owners += 1
        if not asset.get('description'):
            missing_descriptions += 1
            
        # Calculate governance score
        score_data = scorer.calculate_score(asset)
        total_score += score_data['score']
        
        # Count issues by severity
        issue_count = len(score_data['recommendations'])
        total_issues += issue_count
        
        if score_data['risk_level'] == 'high':
            critical_issues += 1
    
    # Calculate average health score
    governance_score = total_score // total_assets if total_assets > 0 else 0
    
    return {
        "governance_score": governance_score,
        "total_assets": total_assets,
        "pii_risks": pii_risks,
        "missing_owners": missing_owners,
        "missing_descriptions": missing_descriptions,
        "total_issues": total_issues,
        "critical_issues": critical_issues,
        "last_scan_timestamp": datetime.now().isoformat()
    }