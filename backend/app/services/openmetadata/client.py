import httpx
from urllib.parse import quote
from app.config import settings

class OpenMetadataClient:
    def __init__(self):
        self.base_url = settings.openmetadata_url
        self.auth_token = settings.openmetadata_auth_token
        headers = {}
        if self.auth_token:
            headers["Authorization"] = f"Bearer {self.auth_token}"
        self.client = httpx.AsyncClient(headers=headers)

    async def get_health(self):
        try:
            response = await self.client.get(f"{self.base_url}/api/v1/health")
            return response.status_code == 200
        except:
            return False

    async def get_tables(self):
        try:
            all_tables = []
            params = {"limit": 100}
            while True:
                response = await self.client.get(f"{self.base_url}/api/v1/tables", params=params)
                if response.status_code != 200:
                    return self._get_seed_data()

                data = response.json()
                page_tables = data.get('data', [])
                all_tables.extend(page_tables)

                paging = data.get('paging', {}) or {}
                after = paging.get('after')
                if not after:
                    break

                params['after'] = after

            return all_tables
        except:
            return self._get_seed_data()

    async def get_real_tables_no_fallback(self):
        """
        Fetch real OpenMetadata tables directly from API without fallback.
        Returns only response["data"] or raises exception on failure.
        This should be used for write-back operations to ensure we never
        use seed/fallback IDs (1, 2, 3) that don't exist in real OpenMetadata.
        """
        try:
            all_tables = []
            params = {"limit": 100}
            while True:
                response = await self.client.get(f"{self.base_url}/api/v1/tables", params=params)
                if response.status_code != 200:
                    raise Exception(f"OpenMetadata API returned {response.status_code}: {response.text}")

                data = response.json()
                page_tables = data.get('data', [])
                all_tables.extend(page_tables)

                paging = data.get('paging', {}) or {}
                after = paging.get('after')
                if not after:
                    break

                params['after'] = after

            # Log real table IDs for debug
            print("REAL TABLE IDS:", [(t.get("name"), t.get("id"), t.get("fullyQualifiedName")) for t in all_tables if t.get("name") in ["customers","employees","orders"]])
            return all_tables
        except Exception as e:
            raise Exception(f"Failed to fetch real OpenMetadata tables: {str(e)}")

    async def get_raw_openmetadata_tables(self):
        """
        Deprecated: Use get_real_tables_no_fallback() instead.
        """
        return await self.get_real_tables_no_fallback()

    async def fetch_assets(self):
        # Alias for backward compatibility
        return await self.get_tables()

    async def get_table_by_id(self, table_id):
        try:
            response = await self.client.get(f"{self.base_url}/api/v1/tables/{table_id}")
            if response.status_code == 200:
                return response.json()
            return None
        except:
            return None

    async def get_table_by_fqn(self, fqn):
        try:
            encoded_fqn = fqn.replace('.', '%252E')
            response = await self.client.get(f"{self.base_url}/api/v1/tables/name/{encoded_fqn}")
            if response.status_code == 200:
                return response.json()
            return None
        except:
            return None

    async def patch_table_by_id(self, table_id, patch_ops):
        try:
            headers = {
                "Content-Type": "application/json-patch+json",
                "Accept": "application/json"
            }
            if self.auth_token:
                headers["Authorization"] = f"Bearer {self.auth_token}"
            url = f"{self.base_url}/api/v1/tables/{table_id}"
            print(f"PATCH table by ID: {table_id}, URL: {url}, ops: {patch_ops}")
            response = await self.client.patch(url, json=patch_ops, headers=headers)
            print(f"PATCH response status: {response.status_code}, text: {response.text}")
            success = response.status_code in [200, 201]
            error_msg = response.text if response.status_code >= 400 else None
            return success, response.status_code, error_msg
        except Exception as e:
            print(f"PATCH exception: {str(e)}")
            return False, 500, str(e)

    async def patch_table_by_fqn(self, fqn, patch_ops):
        try:
            headers = {
                "Content-Type": "application/json-patch+json",
                "Accept": "application/json"
            }
            if self.auth_token:
                headers["Authorization"] = f"Bearer {self.auth_token}"
            encoded_fqn = quote(fqn, safe="")
            url = f"{self.base_url}/api/v1/tables/name/{encoded_fqn}"
            print(f"PATCH table by FQN: {fqn}, encoded: {encoded_fqn}, URL: {url}, ops: {patch_ops}")
            response = await self.client.patch(url, json=patch_ops, headers=headers)
            print(f"PATCH response status: {response.status_code}, text: {response.text}")
            success = response.status_code in [200, 201]
            error_msg = response.text if response.status_code >= 400 else None
            return success, response.status_code, error_msg
        except Exception as e:
            print(f"PATCH exception: {str(e)}")
            return False, 500, str(e)

    def _get_seed_data(self):
        return [
            {
                "id": "1",
                "name": "customers",
                "fullyQualifiedName": "metashield_demo.customers",
                "description": None,
                "owner": None,
                "tags": [],
                "columns": [
                    {"name": "customer_id", "dataType": "INT"},
                    {"name": "email", "dataType": "VARCHAR"},
                    {"name": "phone_number", "dataType": "VARCHAR"},
                    {"name": "aadhaar_number", "dataType": "VARCHAR"},
                    {"name": "home_address", "dataType": "VARCHAR"}
                ]
            },
            {
                "id": "2",
                "name": "employees",
                "fullyQualifiedName": "metashield_demo.employees",
                "description": "Employee information",
                "owner": {"name": "data_team"},
                "tags": [{"name": "internal"}],
                "columns": [
                    {"name": "emp_id", "dataType": "INT"},
                    {"name": "pan_number", "dataType": "VARCHAR"},
                    {"name": "salary", "dataType": "FLOAT"}
                ]
            },
            {
                "id": "3",
                "name": "orders",
                "fullyQualifiedName": "metashield_demo.orders",
                "description": None,
                "owner": None,
                "tags": [],
                "columns": [
                    {"name": "order_id", "dataType": "INT"},
                    {"name": "customer_id", "dataType": "INT"},
                    {"name": "amount", "dataType": "FLOAT"}
                ]
            }
        ]