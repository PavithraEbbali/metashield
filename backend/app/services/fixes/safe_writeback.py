"""Safe write-back service for applying governance fixes to OpenMetadata"""
import re

# Hard-limit write-back to ONLY these business demo tables
ALLOWED_DEMO_TABLES = {"customers", "employees", "orders"}

class SafeFixGenerator:
    """Generate deterministic, safe descriptions for tables and PII columns"""
    
    @staticmethod
    def get_table_description(table_name):
        """Generate a safe table description based on table name"""
        table_lower = table_name.lower().strip()
        
        descriptions = {
            'customers': 'Customer master data containing contact and identity-related fields used for governance analysis.',
            'employees': 'Employee data asset containing workforce-related metadata and sensitive identifiers.',
            'orders': 'Order transaction data used to track purchases, amounts, and customer relationships.',
            'products': 'Product catalog data containing item descriptions, pricing, and inventory information.',
            'transactions': 'Financial transaction records used for payment processing and audit trails.',
            'users': 'User account data containing authentication credentials and profile information.',
        }
        
        return descriptions.get(table_lower, 
            f'Data asset analyzed by MetaShield for governance quality, ownership, and sensitive field exposure.')
    
    @staticmethod
    def get_column_description(column_name, pii_type=None):
        """Generate a safe column description for PII fields"""
        column_lower = column_name.lower().strip()
        
        # PII-type-based descriptions
        if pii_type:
            pii_descriptions = {
                'email': 'Potential personal email field detected by MetaShield and recommended for governance review.',
                'phone': 'Potential personal phone field detected by MetaShield and recommended for governance review.',
                'aadhaar': 'Potential government identifier detected by MetaShield and recommended for sensitive data governance review.',
                'pan': 'Potential financial identifier detected by MetaShield and recommended for sensitive data governance review.',
                'address': 'Potential personal address field detected by MetaShield and recommended for privacy governance review.',
                'ssn': 'Potential social security identifier detected by MetaShield and recommended for sensitive data governance review.',
                'passport': 'Potential passport identifier detected by MetaShield and recommended for sensitive data governance review.',
                'dob': 'Potential date of birth field detected by MetaShield and recommended for privacy governance review.',
                'name': 'Potential personal name field detected by MetaShield and recommended for governance review.',
            }
            if pii_type in pii_descriptions:
                return pii_descriptions[pii_type]
        
        # Column name-based fallback
        if 'email' in column_lower:
            return 'Potential personal email field detected by MetaShield and recommended for governance review.'
        elif 'phone' in column_lower or 'mobile' in column_lower:
            return 'Potential personal phone field detected by MetaShield and recommended for governance review.'
        elif 'aadhaar' in column_lower or 'aadhar' in column_lower:
            return 'Potential government identifier detected by MetaShield and recommended for sensitive data governance review.'
        elif 'pan' in column_lower:
            return 'Potential financial identifier detected by MetaShield and recommended for sensitive data governance review.'
        elif 'address' in column_lower:
            return 'Potential personal address field detected by MetaShield and recommended for privacy governance review.'
        elif 'ssn' in column_lower:
            return 'Potential social security identifier detected by MetaShield and recommended for sensitive data governance review.'
        elif 'passport' in column_lower:
            return 'Potential passport identifier detected by MetaShield and recommended for sensitive data governance review.'
        elif 'dob' in column_lower or 'birth' in column_lower:
            return 'Potential date of birth field detected by MetaShield and recommended for privacy governance review.'
        elif 'name' in column_lower:
            return 'Potential personal name field detected by MetaShield and recommended for governance review.'
        
        return f'Field analyzed by MetaShield for governance and compliance review.'


class SafeWritebackService:
    """Service to safely apply governance fixes to OpenMetadata"""
    
    def __init__(self, client):
        self.client = client
        self.fix_generator = SafeFixGenerator()
    
    async def apply_safe_fixes(self, assets, pii_detected_by_table):
        """
        Apply safe fixes to OpenMetadata tables
        
        Returns:
            dict: Summary of what was applied, partially applied, skipped, etc.
        """
        # Reuse the same working Catalog asset source provided by the calling route
        # Filter to ONLY allowed demo tables to prevent patching system tables
        allowed_assets = [
            asset for asset in assets
            if asset.get("name") in ALLOWED_DEMO_TABLES
        ]
        
        # Log non-demo tables that were skipped
        skipped_tables = [
            asset.get("name") for asset in assets
            if asset.get("name") not in ALLOWED_DEMO_TABLES
        ]
        if skipped_tables:
            print(f"Skipping non-demo tables from writeback: {skipped_tables}")
        
        real_tables = allowed_assets
        print("Real OpenMetadata tables for writeback:", [(t.get("name"), t.get("id"), t.get("fullyQualifiedName")) for t in real_tables[:20]])

        # Build map only for tables with UUID-like IDs
        UUID_RE = re.compile(r"^[0-9a-fA-F-]{36}$")
        real_table_map = {}
        for table in real_tables:
            table_name = table.get('name')
            table_id = table.get('id')
            table_fqn = table.get('fullyQualifiedName', '')
            if table_name and table_id and UUID_RE.match(str(table_id)):
                # If multiple tables with same name, prefer the one with demo-mysql.metashield_demo.metashield_demo in FQN
                if table_name not in real_table_map or 'demo-mysql.metashield_demo.metashield_demo' in table_fqn:
                    real_table_map[table_name] = table
        
        results = []
        attempted = 0
        updated = 0
        partially_updated = 0
        skipped = 0
        failed = 0
        
        for asset in allowed_assets:
            table_name = asset.get('name', 'unknown')
            real_table = real_table_map.get(table_name)
            
            if not real_table:
                skipped += 1
                results.append({
                    'table': table_name,
                    'status': 'skipped',
                    'openmetadata_updated': False,
                    'applied': [],
                    'manual_review': [],
                    'errors': ['real_openmetadata_table_not_found']
                })
                continue
            
            table_id = real_table.get('id')
            table_fqn = real_table.get('fullyQualifiedName')
            
            if not table_id and not table_fqn:
                skipped += 1
                results.append({
                    'table': table_name,
                    'status': 'skipped',
                    'openmetadata_updated': False,
                    'applied': [],
                    'manual_review': [],
                    'errors': ['No table ID or FQN available in real OpenMetadata']
                })
                continue
            
            attempted += 1
            applied_fixes = []
            manual_review_items = []
            errors = []
            patch_ops = []
            
            # 1. Check if table description is missing
            current_description = real_table.get('description')
            if not current_description:
                safe_description = self.fix_generator.get_table_description(table_name)
                patch_ops.append({
                    "op": "add",
                    "path": "/description",
                    "value": safe_description
                })

            # Use real table columns from fetched data
            table_columns = real_table.get('columns', [])

            # 2. Check for PII columns needing descriptions
            pii_columns = pii_detected_by_table.get(table_name, [])
            pii_description_added = False

            for pii_item in pii_columns:
                pii_column_name = pii_item.get('column_name', '')
                pii_type = pii_item.get('pii_type', '')

                matching_index = None
                for index, col in enumerate(table_columns):
                    if col.get('name', '').lower() == pii_column_name.lower():
                        matching_index = index
                        break

                if matching_index is not None:
                    col = table_columns[matching_index]
                    col_description = col.get('description')

                    if not col_description:
                        safe_col_description = self.fix_generator.get_column_description(pii_column_name, pii_type)
                        patch_ops.append({
                            "op": "add" if col.get('description') is None else "replace",
                            "path": f"/columns/{matching_index}/description",
                            "value": safe_col_description
                        })
                        pii_description_added = True

            # 3. Owner assignment - skip with manual review reason
            if not asset.get('owner'):
                manual_review_items.append('owner_assignment_requires_valid_owner_reference')
            
            # 4. Tag/classification - skip with manual review reason
            if not asset.get('tags'):
                manual_review_items.append('tagging_requires_existing_classification_or_tag')
            
            # Apply patches if any
            patch_success = True
            if patch_ops:
                # Safety guard: ensure we're only patching allowed demo tables
                if table_name not in ALLOWED_DEMO_TABLES:
                    patch_success = False
                    errors.append("outside_demo_scope_not_modified")
                    print(f"Safety guard triggered: refusing to patch non-demo table '{table_name}'")
                elif not UUID_RE.match(str(table_id)):
                    patch_success = False
                    errors.append("real_openmetadata_table_not_found")
                    print(f"Safety guard triggered: table '{table_name}' has invalid UUID '{table_id}'")
                else:
                    success, status_code, error_msg = await self._apply_patches(table_id, table_fqn, patch_ops)
                    if success:
                        if current_description is None:
                            applied_fixes.append('table_description_added')
                        if any(op.get('path', '').startswith('/columns/') for op in patch_ops):
                            applied_fixes.append('pii_column_descriptions_added')
                    else:
                        patch_success = False
                        errors.append(f"Failed to apply table patches (HTTP {status_code}): {error_msg}")
            
            # Determine overall status
            if errors and not applied_fixes:
                failed += 1
                status = 'failed'
            elif errors and applied_fixes:
                partially_updated += 1
                status = 'partially_updated'
            elif applied_fixes:
                updated += 1
                status = 'updated'
            else:
                skipped += 1
                status = 'skipped'
            
            results.append({
                'table': table_name,
                'status': status,
                'openmetadata_updated': patch_success and len(applied_fixes) > 0,
                'applied': applied_fixes,
                'manual_review': manual_review_items,
                'errors': errors
            })
        
        return {
            'success': (updated > 0 or partially_updated > 0) and failed == 0,
            'mode': 'openmetadata_writeback',
            'summary': {
                'attempted': attempted,
                'updated': updated,
                'partially_updated': partially_updated,
                'skipped': skipped,
                'failed': failed
            },
            'results': results
        }
    
    async def _apply_patches(self, table_id, table_fqn, patch_ops):
        """Apply JSON patch operations to a table"""
        # Try by ID first, then by FQN
        if table_id:
            print(f"Applying patches to table ID: {table_id}, ops: {patch_ops}")
            return await self.client.patch_table_by_id(table_id, patch_ops)
        elif table_fqn:
            print(f"Applying patches to table FQN: {table_fqn}, ops: {patch_ops}")
            return await self.client.patch_table_by_fqn(table_fqn, patch_ops)
        else:
            return False, 400, "No table ID or FQN provided"
