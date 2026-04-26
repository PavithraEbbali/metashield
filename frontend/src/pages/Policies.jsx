import { useEffect, useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { AlertTriangle, RefreshCw } from 'lucide-react'

const Policies = () => {
  const [violations, setViolations] = useState([])
  const [loading, setLoading] = useState(false)
  const [severityFilter, setSeverityFilter] = useState('all')

  useEffect(() => {
    const saved = sessionStorage.getItem('metashield_policies_violations')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          setViolations(parsed)
        } else {
          throw new Error('Invalid data format')
        }
      } catch (e) {
        sessionStorage.removeItem('metashield_policies_violations')
        fetchViolations()
      }
    } else {
      fetchViolations()
    }
  }, [])

  const fetchViolations = () => {
    setLoading(true)
    axios.get('http://localhost:8000/api/policies/violations')
      .then(res => {
        const data = Array.isArray(res.data) ? res.data : []
        setViolations(data)
        sessionStorage.setItem('metashield_policies_violations', JSON.stringify(data))
      })
      .catch(() => {
        toast.error('Failed to load violations')
        setViolations([])
      })
      .finally(() => setLoading(false))
  }

  // Group violations by table with aggregation
  const safeViolations = Array.isArray(violations) ? violations : []
  const normalizedViolations = safeViolations.reduce((acc, item) => {
    if (!item || !item.table) return acc
    const table = item.table || 'Unknown'
    if (!acc[table]) {
      acc[table] = {
        table,
        issues: [],
        affected_assets: [table],
        evidence: [],
        recommendations: [],
        severity: item.severity || 'low',
        ai_insight: item.ai_insight || 'Requires governance attention.'
      }
    }

    const current = acc[table]
    if (item.rule_violated) {
      if (!current.issues.includes(item.rule_violated)) {
        current.issues.push(item.rule_violated)
      }
      if (item.column) {
        const asset = `${table}.${item.column}`
        if (!current.affected_assets.includes(asset)) {
          current.affected_assets.push(asset)
        }
      }
      if (item.evidence && !current.evidence.includes(item.evidence)) {
        current.evidence.push(item.evidence)
      }
      if (item.recommendation && !current.recommendations.includes(item.recommendation)) {
        current.recommendations.push(item.recommendation)
      }
      if (item.severity === 'high') current.severity = 'high'
      else if (item.severity === 'medium' && current.severity !== 'high') current.severity = 'medium'
    } else {
      if (Array.isArray(item.issues)) {
        item.issues.forEach(issue => {
          if (issue && !current.issues.includes(issue)) current.issues.push(issue)
        })
      }
      if (Array.isArray(item.affected_assets)) {
        item.affected_assets.forEach(asset => {
          if (asset && !current.affected_assets.includes(asset)) current.affected_assets.push(asset)
        })
      }
      if (Array.isArray(item.evidence)) {
        item.evidence.forEach(e => {
          if (e && !current.evidence.includes(e)) current.evidence.push(e)
        })
      }
      if (Array.isArray(item.recommendations)) {
        item.recommendations.forEach(rec => {
          if (rec && !current.recommendations.includes(rec)) current.recommendations.push(rec)
        })
      }
    }
    return acc
  }, {})
  const displayViolations = Object.values(normalizedViolations).filter(v => {
    if (severityFilter === 'all') return true
    return v.severity === severityFilter
  })

  const getSeverityColor = (severity) => {
    switch(severity) {
      case 'high': return 'bg-red-500/10 border-l-4 border-l-red-500 border border-red-500/20 text-red-400'
      case 'medium': return 'bg-orange-500/10 border-l-4 border-l-orange-500 border border-orange-500/20 text-orange-400'
      default: return 'bg-green-500/10 border-l-4 border-l-green-500 border border-green-500/20 text-green-400'
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-6">
      {/* Hero Section */}
      <div className="mb-8 p-8 rounded-2xl hero-gradient border border-primary/20">
        <h2 className="text-2xl font-bold mb-2">Governance Violations</h2>
        <p className="text-sm text-gray-300">Review violations grouped by table, understand their impact, and prioritize remediation actions.</p>
      </div>
      
      <div className="flex flex-col gap-4 mb-8">
        <div className="flex gap-3">
          <button
            onClick={fetchViolations}
            disabled={loading}
            className={`btn-glow px-4 py-2 bg-primary text-background rounded-lg font-semibold transition-all text-sm flex items-center gap-2 ${loading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-primary/90'}`}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Refreshing...' : 'Refresh Violations'}
          </button>
          <div className="flex-1 flex items-center">
            {displayViolations.length > 0 && (
              <span className="text-xs text-gray-400">{displayViolations.length} table{displayViolations.length !== 1 ? 's' : ''} with violations</span>
            )}
          </div>
        </div>
        <div className="flex gap-2 items-center flex-wrap">
          <span className="text-xs text-gray-400 font-semibold">Filter by severity:</span>
          {['all', 'high', 'medium', 'low'].map(level => (
            <button
              key={level}
              onClick={() => setSeverityFilter(level)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                severityFilter === level
                  ? level === 'all'
                    ? 'bg-primary text-background'
                    : level === 'high'
                    ? 'bg-red-500 text-white'
                    : level === 'medium'
                    ? 'bg-orange-500 text-white'
                    : 'bg-green-500 text-white'
                  : 'bg-muted/20 text-gray-300 hover:bg-muted/40'
              }`}
            >
              {level.charAt(0).toUpperCase() + level.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {displayViolations.length === 0 ? (
          <div className="text-center py-12 bg-surface p-6 rounded-2xl border border-muted/20">
            <p className="text-gray-200">No governance violations detected.</p>
          </div>
        ) : (
          displayViolations.map((v, index) => {
            const table = v?.table || 'Unknown'
            const severity = v?.severity || 'low'
            const issues = Array.isArray(v?.issues) ? v.issues : []
            const affectedAssets = Array.isArray(v?.affected_assets) ? v.affected_assets : []
            const recommendations = Array.isArray(v?.recommendations) ? v.recommendations : []
            const aiInsight = v?.ai_insight || "Requires governance attention."
            
            return (
              <div key={`${table}_${index}`} className={`card-premium p-6 ${getSeverityColor(severity)}`}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold">{table}</h3>
                    <p className="text-xs text-gray-400 mt-1">Data asset</p>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-bold ${severity === 'high' ? 'bg-red-500/20 text-red-400' : severity === 'medium' ? 'bg-orange-500/20 text-orange-400' : 'bg-green-500/20 text-green-400'}`}>
                    {severity.toUpperCase()}
                  </div>
                </div>

                {issues.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Issues</p>
                    <div className="flex flex-wrap gap-2">
                      {issues.map((issue, idx) => (
                        <span key={idx} className="text-xs bg-muted/20 px-2 py-1 rounded border border-muted/30 text-gray-300 hover:bg-muted/30 transition-colors">
                          {issue}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {affectedAssets.length > 1 && (
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Affected Fields</p>
                    <ul className="text-sm space-y-1">
                      {affectedAssets.slice(1, 4).map((asset, idx) => (
                        <li key={idx} className="text-gray-300 flex items-center gap-2">
                          <span className={`w-1 h-1 rounded-full ${severity === 'high' ? 'bg-red-400' : severity === 'medium' ? 'bg-orange-400' : 'bg-green-400'}`}></span>
                          {asset}
                        </li>
                      ))}
                      {affectedAssets.length > 4 && (
                        <li className="text-gray-400 text-xs italic">+ {affectedAssets.length - 4} more</li>
                      )}
                    </ul>
                  </div>
                )}

                <div className="mb-4 p-4 rounded-lg bg-muted/10 border border-muted/20">
                  <p className="text-xs font-semibold text-gray-300 uppercase tracking-wide mb-2">Why this matters</p>
                  <p className="text-sm text-gray-300 leading-relaxed">These governance gaps increase risk and make it harder to trust or secure the affected data asset. Prioritize the highest-severity issues first.</p>
                </div>

                <div className="bg-muted/10 p-4 rounded-lg border border-muted/20 mb-4">
                  <p className="text-xs font-semibold text-gray-300 uppercase tracking-wide mb-2">AI Insight</p>
                  <p className="text-sm text-gray-300 leading-relaxed">{aiInsight}</p>
                </div>

                {recommendations.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-300 uppercase tracking-wide mb-2">Next Steps</p>
                    <ul className="text-sm space-y-2">
                      {recommendations.slice(0, 2).map((rec, idx) => (
                        <li key={idx} className="text-gray-300 flex items-start gap-2">
                          <span className="text-primary mt-1 text-xs">✓</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export default Policies