# 🚀 MetaShield

## 🛡️ Tagline  
**Automate your data governance. Protect your catalog.**

---

## 💡 What is MetaShield?

MetaShield is an AI-powered data governance copilot built on top of OpenMetadata.

It continuously:
- Scans metadata  
- Detects risks (PII + governance gaps)  
- Recommends fixes  
- Safely applies improvements  

👉 Turning messy data catalogs into trusted, production-ready systems

---

## ⚡ Why MetaShield?

Modern data platforms suffer from:
- ❌ Missing ownership  
- ❌ No descriptions  
- ❌ Unclassified sensitive data  
- ❌ Invisible governance risks  

This leads to:
- Compliance failures  
- Data breaches  
- Poor data trust  

---

## ✅ Solution

MetaShield introduces a closed-loop governance system:

Catalog → Scan → Violations → Fix → OpenMetadata → Improved Score

It doesn’t just detect problems — it acts on them safely.

---

## 🔥 Key Features

### 🧠 Governance Autopilot
- One-click scan of all metadata assets  
- Detects:
  - Missing owners  
  - Missing descriptions  
  - Missing tags  
  - Sensitive PII fields  
- Generates actionable fix plans  

### 📊 Dashboard
- Governance Health Score  
- Risk distribution  
- Total issues & sensitive fields  
- Before vs After improvement projection  

### 🗂️ Catalog Explorer
- Real-time OpenMetadata integration  
- Asset-level governance scoring  
- PII detection per column  
- Recommendations per asset  

### ⚠️ Policies & Violations
- Aggregated governance issues  
- Severity classification  

### 🤖 MCP Console
- Scan governance risks  
- List unresolved PII assets  
- Find missing ownership  
- Identify critical violations  

### 🔧 Safe Fix Engine
- Applies safe updates automatically  
- Requires human validation for critical changes  

---

## 🏗️ Architecture

### Frontend
- React (Vite)
- Tailwind CSS
- Recharts
- Framer Motion
- Axios

### Backend
- FastAPI
- Python (PII detection + scoring)

### Infrastructure
- OpenMetadata (Docker)
- MySQL + Elasticsearch

---

## ⚙️ Setup Instructions

### 1. Start OpenMetadata

docker compose up -d

---

### 2. Backend Setup

cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload

---

### 3. Frontend Setup

cd frontend
npm install
npm run dev

---

## 🌐 Access

Frontend → http://localhost:5173  
Backend → http://localhost:8000  
OpenMetadata → http://localhost:8585  

---

## 🔐 Environment Variables

OPENMETADATA_URL=http://localhost:8585  
OPENMETADATA_AUTH_TOKEN=your_token_here  
SLACK_WEBHOOK_URL=  
LLM_API_KEY=  

---

## 🧠 Key Innovation

Safe Governance Mode:
- Applies only safe changes automatically  
- Requires human validation for sensitive updates  

---

## 🚀 Future Scope

- LLM-powered governance insights  
- Multi-platform support  
- Real-time monitoring  

---

## 👩‍💻 Author

Pavithra Ebbali.  
AI + Full Stack Developer
