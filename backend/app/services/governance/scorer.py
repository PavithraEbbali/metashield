class GovernanceScorer:
    def calculate_score(self, asset):
        score = 100
        reasons = []
        if not asset.get('owner'):
            score -= 20
            reasons.append("Missing owner")
        if not asset.get('description'):
            score -= 15
            reasons.append("Missing description")
        if not asset.get('tags'):
            score -= 10
            reasons.append("Missing tags/classifications")
        pii_count = len(asset.get('pii_detected', []))
        if pii_count > 0:
            score -= min(pii_count * 5, 20)
            reasons.append(f"Detected {pii_count} potential PII fields")
        risk_level = 'low' if score > 80 else 'medium' if score > 60 else 'high'
        return {
            "score": score,
            "risk_level": risk_level,
            "reasons": reasons,
            "recommendations": self.generate_recommendations(asset)
        }

    def generate_recommendations(self, asset):
        recs = []
        if not asset.get('owner'):
            recs.append("Assign an owner to this asset")
        if not asset.get('description'):
            recs.append("Add a description to this asset")
        if not asset.get('tags'):
            recs.append("Apply appropriate tags and classifications")
        if asset.get('pii_detected'):
            recs.append("Review and classify detected PII fields")
        return recs