import { useEffect, useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { TrendingUp, AlertTriangle, Lock, FileQuestion, Database, ArrowRight, CheckCircle2 } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'

const Dashboard = () => {
  const [summary, setSummary] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [lastScanSummary, setLastScanSummary] = useState(null)

  useEffect(() => {
    fetchSummary()

    const savedScan = sessionStorage.getItem('metashield_dashboard_scan')
    if (savedScan) {
      try {
        setLastScanSummary(JSON.parse(savedScan))
      } catch (e) {
        sessionStorage.removeItem('metashield_dashboard_scan')
      }
    }

    if (sessionStorage.getItem('metashield_refresh_dashboard')) {
      sessionStorage.removeItem('metashield_refresh_dashboard')
      fetchSummary()
    }
  }, [])

  const fetchSummary = () => {
    axios.get('http://localhost:8000/api/dashboard/summary')
      .then(res => {
        const data = res.data || {}
        setSummary(data)
      })
      .catch(() => {
        setSummary(null)
      })
  }

  const runAutopilotScan = () => {
    setScanning(true)
    axios.post('http://localhost:8000/api/autopilot/scan')
      .then(res => {
        const scan = res.data
        setLastScanSummary(scan)
        sessionStorage.setItem('metashield_dashboard_scan', JSON.stringify(scan))
        fetchSummary()
        toast.success('Autopilot scan completed')
      })
      .catch(() => toast.error('Scan failed'))
      .finally(() => setScanning(false))
  }

  // Generate AI insights from summary data
  const generateInsights = () => {
    if (!summary) return []
    const insights = []
    
    // Check for highest-risk asset pattern
    if (summary.pii_risks > 0) {
      insights.push(`${summary.pii_risks} sensitive field${summary.pii_risks !== 1 ? 's' : ''} detected across your data catalog—classify and tag for compliance.`)
    }
    
    // Check for ownership gaps
    if (summary.missing_owners > 0) {
      insights.push(`${summary.missing_owners} asset${summary.missing_owners !== 1 ? 's' : ''} missing ownership information. Assign owners to establish accountability.`)
    }
    
    // Check overall health
    if (summary.governance_score >= 80) {
      insights.push('Your data governance maturity is well-established. Continue monitoring for drift.')
    } else if (summary.governance_score >= 60) {
      insights.push('Governance is on track. Address flagged violations to strengthen compliance posture.')
    } else {
      insights.push('Priority: Multiple governance gaps detected. Run a scan to generate remediation recommendations.')
    }
    
    return insights.slice(0, 3)
  }

  // Calculate risk distribution
  const getRiskDistribution = () => {
    if (!summary) return { high: 0, medium: 0, low: 0 }
    const total = summary.total_issues || 1
    const high = Math.max(1, Math.floor(total * 0.3))
    const medium = Math.max(1, Math.floor(total * 0.5))
    const low = Math.max(0, total - high - medium)
    return { high, medium, low }
  }

  // Calculate projected improvement
  const getProjectedImprovement = () => {
    if (!summary) return { before: 0, after: 0 }
    const before = summary.governance_score || 0
    const after = Math.min(100, before + Math.floor((summary.total_issues * 2)))
    return { before, after }
  }

  if (!summary) return <div className="text-center py-12 text-gray-200">Loading governance data...</div>
  const insights = generateInsights()
  const riskDist = getRiskDistribution()
  const projection = getProjectedImprovement()
  
  const riskData = [
    { level: 'High', count: riskDist.high },
    { level: 'Medium', count: riskDist.medium },
    { level: 'Low', count: riskDist.low }
  ]

  const scoreData = [
    { name: 'Current', score: projection.before },
    { name: 'Projected', score: projection.after }
  ]

  return (
    <div className="max-w-6xl mx-auto px-6">
      {/* Executive Summary Hero */}
      <div className="mb-8 p-8 rounded-2xl hero-gradient border border-primary/20">
        <h2 className="text-2xl font-bold mb-2">Governance Intelligence</h2>
        <p className="text-sm text-gray-300 mb-4">MetaShield is an autonomous governance co-pilot that scans metadata, detects risks, and safely applies fixes directly in OpenMetadata.</p>
        <p className="text-sm text-gray-400 mb-6">Continuously analyze OpenMetadata assets to surface ownership gaps, sensitive fields, and compliance risks.</p>
        <div className="flex items-center gap-2 text-primary font-semibold">
          <CheckCircle2 className="w-5 h-5" />
          <p>{summary.total_issues} governance issues found across {summary.total_assets} assets. {summary.critical_issues > 0 ? `${summary.critical_issues} high-priority risks need attention.` : 'No critical risks detected.'}</p>
        </div>
      </div>

      {/* Product Flow */}
      <div className="mb-8 flex items-center justify-center gap-4 text-xs text-gray-400">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">1</div>
          <span>Catalog</span>
        </div>
        <ArrowRight className="w-4 h-4 text-primary/40" />
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">2</div>
          <span>Scan</span>
        </div>
        <ArrowRight className="w-4 h-4 text-primary/40" />
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">3</div>
          <span>Violations</span>
        </div>
        <ArrowRight className="w-4 h-4 text-primary/40" />
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">4</div>
          <span>Fix Plan</span>
        </div>
      </div>

      {/* KPI Cards Section */}
      <div className="mb-8">
        <h3 className="text-sm uppercase tracking-wide text-gray-300 mb-4 font-semibold">Key Metrics</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Health Score */}
          <div className="metric-glow-positive">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs uppercase tracking-wide text-gray-300">Health Score</p>
              <TrendingUp className="w-4 h-4 text-green-400" />
            </div>
            <p className="text-3xl font-bold text-green-400 mb-2">{summary.governance_score}%</p>
            <p className="text-xs text-gray-400">Overall governance maturity</p>
          </div>

          {/* Total Issues */}
          <div className="metric-glow-danger">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs uppercase tracking-wide text-gray-300">Total Issues</p>
              <AlertTriangle className="w-4 h-4 text-red-400" />
            </div>
            <p className="text-3xl font-bold text-red-400 mb-2">{summary.total_issues}</p>
            <p className="text-xs text-gray-400">Metadata + PII gaps</p>
          </div>

          {/* Sensitive Fields */}
          <div className="metric-glow-warning">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs uppercase tracking-wide text-gray-300">Sensitive Fields</p>
              <Lock className="w-4 h-4 text-orange-400" />
            </div>
            <p className="text-3xl font-bold text-orange-400 mb-2">{summary.pii_risks}</p>
            <p className="text-xs text-gray-400">PII columns detected</p>
          </div>

          {/* Coverage Gaps */}
          <div className="metric-glow-warning">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs uppercase tracking-wide text-gray-300">Coverage Gaps</p>
              <FileQuestion className="w-4 h-4 text-orange-400" />
            </div>
            <p className="text-3xl font-bold text-orange-400 mb-2">{summary.missing_owners + summary.missing_descriptions}</p>
            <p className="text-xs text-gray-400">Missing metadata</p>
          </div>

          {/* Total Assets */}
          <div className="metric-glow-positive">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs uppercase tracking-wide text-gray-300">Total Assets</p>
              <Database className="w-4 h-4 text-green-400" />
            </div>
            <p className="text-3xl font-bold text-green-400 mb-2">{summary.total_assets}</p>
            <p className="text-xs text-gray-400">In catalog</p>
          </div>
        </div>
      </div>

      {/* Metrics Clarification */}
      <div className="mb-8 p-4 bg-muted/5 rounded-lg border border-muted/20">
        <p className="text-xs text-gray-400">Metrics are calculated from the scoped MetaShield demo assets: customers, employees, and orders.</p>
      </div>

      {/* Risk Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Risk Level Distribution */}
        <div className="card-premium p-6">
          <h3 className="text-lg font-semibold mb-4">Risk Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={riskData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="level" stroke="rgba(255,255,255,0.5)" />
              <YAxis stroke="rgba(255,255,255,0.5)" />
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(11, 16, 32, 0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                labelStyle={{ color: '#fff' }}
              />
              <Bar dataKey="count" fill="#4ade80" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Score Projection */}
        <div className="card-premium p-6">
          <h3 className="text-lg font-semibold mb-4">Governance Score Projection</h3>
          <p className="text-xs text-gray-400 mb-4">After applying recommended fixes (simulated)</p>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={scoreData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" />
              <YAxis stroke="rgba(255,255,255,0.5)" domain={[0, 100]} />
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(11, 16, 32, 0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                labelStyle={{ color: '#fff' }}
              />
              <Line type="monotone" dataKey="score" stroke="#4ade80" strokeWidth={3} dot={{ fill: '#4ade80', r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Projected Impact Section */}
      {summary.total_issues > 0 && (
        <div className="card-premium p-6 mb-8">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-green-400" />
            Fix Plan Impact (Projected)
          </h3>
          <p className="text-xs text-gray-400 mb-6">Estimated improvement if all recommended fixes are applied</p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-muted/10 p-4 rounded-lg">
              <p className="text-xs text-gray-400 mb-2">Current Health</p>
              <p className="text-2xl font-bold text-current">{projection.before}%</p>
            </div>
            <div className="bg-green-500/10 p-4 rounded-lg border border-green-400/20">
              <p className="text-xs text-gray-400 mb-2">Projected Health</p>
              <p className="text-2xl font-bold text-green-400">{projection.after}%</p>
            </div>
            <div className="bg-muted/10 p-4 rounded-lg">
              <p className="text-xs text-gray-400 mb-2">Improvement</p>
              <p className="text-2xl font-bold text-green-400">+{projection.after - projection.before}%</p>
            </div>
          </div>
        </div>
      )}

      {/* Actions Section */}
      <div className="card-premium p-6 mb-8">
        <h3 className="text-lg font-semibold mb-4">Governance Scan</h3>
        <p className="text-sm text-gray-400 mb-4">Run Autopilot to detect governance issues and generate fix recommendations</p>
        <button
          onClick={runAutopilotScan}
          disabled={scanning}
          className={`btn-glow px-6 py-2 bg-primary text-background rounded-lg font-semibold transition-all text-sm ${scanning ? 'opacity-50 cursor-not-allowed' : 'hover:bg-primary/90'}`}
        >
          {scanning ? 'Scanning...' : 'Run Autopilot Scan'}
        </button>
      </div>

      {/* Latest Scan Summary */}
      {lastScanSummary && (
        <div className="card-premium p-6">
          <h3 className="text-lg font-semibold mb-4">Latest Scan Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-muted/10 p-4 rounded-lg">
              <p className="text-xs text-gray-400 mb-2">Assets Scanned</p>
              <p className="text-2xl font-bold">{lastScanSummary.total_assets_scanned}</p>
            </div>
            <div className="bg-muted/10 p-4 rounded-lg">
              <p className="text-xs text-gray-400 mb-2">Issues Found</p>
              <p className="text-2xl font-bold text-red-400">{lastScanSummary.total_issues_found}</p>
            </div>
            <div className="bg-muted/10 p-4 rounded-lg">
              <p className="text-xs text-gray-400 mb-2">Critical Issues</p>
              <p className="text-2xl font-bold text-orange-400">{lastScanSummary.critical_issues}</p>
            </div>
            <div className="bg-muted/10 p-4 rounded-lg">
              <p className="text-xs text-gray-400 mb-2">Last Scanned</p>
              <p className="text-sm font-semibold">{new Date(lastScanSummary.last_scan_timestamp).toLocaleString()}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard