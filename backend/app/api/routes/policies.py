from fastapi import APIRouter
from app.services.openmetadata.client import OpenMetadataClient
from app.services.governance.scorer import GovernanceScorer
from app.services.pii.detector import PIIDetector

router = APIRouter()
ALLOWED_DEMO_TABLES = {"customers", "employees", "orders"}

@router.get("/violations")
async def get_policy_violations():
    client = OpenMetadataClient()
    tables = await client.get_tables()
    tables = [table for table in tables if table.get("name") in ALLOWED_DEMO_TABLES]
    print("MCP scoped tables:", [table.get("name") for table in tables])
    tables = [table for table in tables if table.get("name") in ALLOWED_DEMO_TABLES]
    print("Policies scoped tables:", [table.get("name") for table in tables])
    detector = PIIDetector()
    scorer = GovernanceScorer()
    grouped_violations = {}
    
    for table in tables:
        table_name = table['name']
        pii = detector.detect_pii(table.get('columns', []))
        gov = scorer.calculate_score(table)
        
        if table_name not in grouped_violations:
            grouped_violations[table_name] = {
                "table": table_name,
                "issues": [],
                "affected_assets": [table_name],
                "evidence": [],
                "recommendations": [],
                "severity": "low"
            }
        
        # Collect all issues for this table
        issues_set = set()
        max_severity = "low"
        
        if not table.get('owner'):
            issues_set.add("Missing owner")
            grouped_violations[table_name]["evidence"].append("Owner field is null")
            if max_severity != "high":
                max_severity = "medium"
            if "Assign an owner to this table" not in grouped_violations[table_name]["recommendations"]:
                grouped_violations[table_name]["recommendations"].append("Assign an owner to this table")
        
        if not table.get('description'):
            issues_set.add("Missing description")
            grouped_violations[table_name]["evidence"].append("Description field is empty")
            if "Add a description to this table" not in grouped_violations[table_name]["recommendations"]:
                grouped_violations[table_name]["recommendations"].append("Add a description to this table")
        
        if not table.get('tags'):
            issues_set.add("Missing tags")
            grouped_violations[table_name]["evidence"].append("No tags or classifications applied")
            if "Apply appropriate tags" not in grouped_violations[table_name]["recommendations"]:
                grouped_violations[table_name]["recommendations"].append("Apply appropriate tags")
        
        # Handle PII
        if pii:
            issues_set.add("Unclassified PII")
            max_severity = "high"
            for p in pii:
                if p['confidence'] == 'high':
                    col_name = p['column_name']
                    grouped_violations[table_name]["affected_assets"].append(f"{table_name}.{col_name}")
                    grouped_violations[table_name]["evidence"].append(f"{col_name} detected as {p['pii_type']}")
            if "Classify sensitive columns and apply governance controls" not in grouped_violations[table_name]["recommendations"]:
                grouped_violations[table_name]["recommendations"].append("Classify sensitive columns and apply governance controls")
        
        grouped_violations[table_name]["issues"] = list(issues_set)
        grouped_violations[table_name]["severity"] = max_severity
        
        # Generate AI Insight
        insight_parts = []
        if "Unclassified PII" in issues_set:
            insight_parts.append("contains sensitive data fields that are not classified")
        if "Missing owner" in issues_set:
            insight_parts.append("lacks an assigned owner")
        if "Missing description" in issues_set:
            insight_parts.append("has no description")
        if "Missing tags" in issues_set:
            insight_parts.append("is missing governance tags")
        
        if insight_parts:
            grouped_violations[table_name]["ai_insight"] = f"This table {', '.join(insight_parts)}."
        else:
            grouped_violations[table_name]["ai_insight"] = "This table appears to be well-governed."
    
    # Return as list, filtering out tables with no issues
    return [v for v in grouped_violations.values() if v["issues"]]