from fastapi import APIRouter
from app.services.openmetadata.client import OpenMetadataClient
from app.services.governance.scorer import GovernanceScorer
from app.services.pii.detector import PIIDetector

router = APIRouter()
ALLOWED_DEMO_TABLES = {"customers", "employees", "orders"}

@router.post("/run")
async def run_mcp_query(query: dict):
    tool = query.get('tool')
    client = OpenMetadataClient()
    tables = await client.get_tables()

    tables = [
        table for table in tables
        if table.get("name") in ALLOWED_DEMO_TABLES
    ]

    print("MCP scoped tables:", [table.get("name") for table in tables])

    detector = PIIDetector()
    scorer = GovernanceScorer()
    
    if tool == 'scan_governance_risks':
        results = []
        for table in tables:
            pii = detector.detect_pii(table.get('columns', []))
            gov = scorer.calculate_score(table)
            if gov['score'] < 80 or pii:
                results.append({
                    'table': table['name'],
                    'governance_score': gov['score'],
                    'issues': gov['reasons'],
                    'suspicious_columns': [p['column_name'] for p in pii]
                })
        return {
            "tool": tool,
            "success": True,
            "summary": f"{len(results)} governance risks found",
            "results": results
        }
    elif tool == 'list_unresolved_pii_assets':
        results = []
        for table in tables:
            pii = detector.detect_pii(table.get('columns', []))
            if pii:
                results.append({
                    'table': table['name'],
                    'columns': [p['column_name'] for p in pii],
                    'missing_metadata': not table.get('owner') or not table.get('description') or not table.get('tags')
                })
        return {
            "tool": tool,
            "success": True,
            "summary": f"{len(results)} assets with unresolved PII",
            "results": results
        }
    elif tool == 'list_assets_missing_owner':
        results = [table['name'] for table in tables if not table.get('owner')]
        return {
            "tool": tool,
            "success": True,
            "summary": f"{len(results)} assets missing owner",
            "results": results
        }
    elif tool == 'summarize_governance_health':
        total = len(tables)
        risky = sum(1 for t in tables if scorer.calculate_score(t)['score'] < 80)
        missing_owners = sum(1 for t in tables if not t.get('owner'))
        missing_desc = sum(1 for t in tables if not t.get('description'))
        avg_score = sum(scorer.calculate_score(t)['score'] for t in tables) / total if total > 0 else 0
        return {
            "tool": tool,
            "success": True,
            "summary": f"Total assets: {total}, Risky: {risky}, Avg score: {avg_score:.1f}",
            "results": {
                "total_assets": total,
                "risky_assets": risky,
                "missing_owners": missing_owners,
                "missing_descriptions": missing_desc,
                "average_governance_score": avg_score
            }
        }
    elif tool == 'show_recent_improvements':
        # No persistence, so provide helpful guidance
        return {
            "tool": tool,
            "success": True,
            "summary": "No historical improvements are available yet",
            "results": {
                "message": "No historical improvements are available yet.",
                "explanation": "MetaShield needs at least two scans with stored results to compare improvements.",
                "next_steps": [
                    "Run a governance scan",
                    "Generate a fix plan",
                    "Re-scan after changes to compare improvement"
                ]
            }
        }
    elif tool == 'list_critical_violations':
        results = []
        for table in tables:
            pii = detector.detect_pii(table.get('columns', []))
            critical_pii = [p for p in pii if p['pii_type'] in ['aadhaar', 'pan', 'email', 'phone']]
            if critical_pii and (not table.get('owner') or not table.get('description') or not table.get('tags')):
                results.append({
                    "table": table['name'],
                    "severity": "critical",
                    "issue": "Sensitive PII without governance metadata",
                    "evidence": [p['column_name'] for p in critical_pii],
                    "recommendation": "Tag these columns as PII and assign an owner"
                })
        return {
            "tool": tool,
            "success": True,
            "summary": f"{len(results)} critical violations found",
            "results": results
        }
    return {
        "tool": tool,
        "success": False,
        "summary": "Unknown tool",
        "results": []
    }