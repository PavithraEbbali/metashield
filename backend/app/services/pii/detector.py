import re

class PIIDetector:
    def detect_pii(self, columns):
        pii_fields = []
        for col in columns:
            name = col['name'].lower()
            pii_type = None
            confidence = 'low'
            reason = ""
            if 'email' in name:
                pii_type = 'email'
                confidence = 'high'
                reason = "Column name contains 'email'"
            elif 'phone' in name or 'mobile' in name:
                pii_type = 'phone'
                confidence = 'high'
                reason = "Column name contains 'phone' or 'mobile'"
            elif 'aadhaar' in name or 'aadhar' in name:
                pii_type = 'aadhaar'
                confidence = 'high'
                reason = "Column name contains 'aadhaar' or 'aadhar'"
            elif 'pan' in name:
                pii_type = 'pan'
                confidence = 'high'
                reason = "Column name contains 'pan'"
            elif 'ssn' in name:
                pii_type = 'ssn'
                confidence = 'high'
                reason = "Column name contains 'ssn'"
            elif 'passport' in name:
                pii_type = 'passport'
                confidence = 'high'
                reason = "Column name contains 'passport'"
            elif 'dob' in name or 'birth' in name:
                pii_type = 'dob'
                confidence = 'medium'
                reason = "Column name contains 'dob' or 'birth'"
            elif 'address' in name:
                pii_type = 'address'
                confidence = 'medium'
                reason = "Column name contains 'address'"
            elif 'name' in name:
                pii_type = 'name'
                confidence = 'medium'
                reason = "Column name contains 'name'"
            # Regex checks
            if re.search(r'\b\d{12}\b', name):  # Aadhaar-like
                pii_type = 'aadhaar'
                confidence = 'high'
                reason = "Column name matches Aadhaar pattern"
            if re.search(r'\b\d{10}\b', name):  # Phone-like
                pii_type = 'phone'
                confidence = 'medium'
                reason = "Column name matches phone pattern"
            if pii_type:
                pii_fields.append({
                    "column_name": col['name'],
                    "pii_type": pii_type,
                    "confidence": confidence,
                    "reason": reason
                })
        return pii_fields