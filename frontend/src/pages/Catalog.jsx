import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { AlertTriangle, TrendingUp, Lock } from 'lucide-react'

const Catalog = () => {
  const [assets, setAssets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const loadAssets = () => {
    setLoading(true)
    axios.get('http://localhost:8000/api/catalog/assets')
      .then(res => {
        setAssets(res.data)
        setLoading(false)
      })
      .catch(err => {
        console.error('Error loading catalog:', err)
        setError('Failed to load catalog')
        setAssets([])
        setLoading(false)
      })
  }

  useEffect(() => {
    loadAssets()
    if (sessionStorage.getItem('metashield_refresh_catalog')) {
      sessionStorage.removeItem('metashield_refresh_catalog')
      loadAssets()
    }
  }, [])
  if (loading) return <div className="text-center py-12">Loading catalog...</div>
  if (error) return <div className="text-center py-12 text-danger">{error}</div>
  if (assets.length === 0) return <div className="text-center py-12">No assets found in catalog.</div>
  return (
    <div className="max-w-6xl mx-auto px-6">
      {/* Hero Section */}
      <div className="mb-8 p-8 rounded-2xl hero-gradient border border-primary/20">
        <h2 className="text-2xl font-bold mb-2">Catalog Explorer</h2>
        <p className="text-sm text-gray-300">Catalog assets are pulled from OpenMetadata and scored using the latest governance scan.</p>
      </div>

      <div className="card-premium rounded-2xl overflow-hidden">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-muted/20 to-muted/10 border-b border-muted/20">
            <tr>
              <th className="p-4 text-left text-xs uppercase tracking-wide text-gray-300 font-semibold">Asset Name</th>
              <th className="p-4 text-left text-xs uppercase tracking-wide text-gray-300 font-semibold">Type</th>
              <th className="p-4 text-left text-xs uppercase tracking-wide text-gray-300 font-semibold">Owner</th>
              <th className="p-4 text-left text-xs uppercase tracking-wide text-gray-300 font-semibold">Governance</th>
              <th className="p-4 text-left text-xs uppercase tracking-wide text-gray-300 font-semibold">Risk Level</th>
            </tr>
          </thead>
          <tbody>
            {assets.map(asset => {
              const rawScore = asset.governance_score ?? asset.governanceScore
              const score = typeof rawScore === 'number' && !Number.isNaN(rawScore) ? rawScore : null
              const piiCount = (asset.suspicious_pii_columns || []).length
              const recommendations = asset.recommendations || []
              const hasIssues = recommendations.length > 0
              const gaugeColor = score === null ? 'bg-muted/40' : score >= 80 ? 'bg-green-500' : score >= 60 ? 'bg-orange-400' : 'bg-red-500'
              let riskText = 'Not scanned'
              let riskColor = 'text-gray-400'

              if (score !== null) {
                if (score >= 85) {
                  riskColor = 'text-green-400'
                  if (piiCount > 0) {
                    riskText = `Low Risk · ${piiCount} sensitive field${piiCount !== 1 ? 's' : ''} to review`
                  } else {
                    riskText = 'Low Risk · No issues detected'
                  }
                } else if (score >= 50) {
                  riskColor = 'text-orange-400'
                  if (piiCount > 0) {
                    riskText = `Medium Risk · ${piiCount} sensitive field${piiCount !== 1 ? 's' : ''}`
                  } else if (hasIssues) {
                    riskText = `Medium Risk · ${recommendations.length} issue${recommendations.length !== 1 ? 's' : ''} detected`
                  } else {
                    riskText = 'Medium Risk'
                  }
                } else {
                  riskText = `High Risk${piiCount > 0 ? ` · ${piiCount} sensitive field${piiCount !== 1 ? 's' : ''}` : ''}`
                  riskColor = 'text-red-400'
                }
              }
              
              return (
                <tr key={asset.id || asset.name} className="border-t border-muted/20 hover:bg-muted/5 transition-colors">
                  <td className="p-4">
                    <Link to={`/app/catalog/${asset.id || asset.name}`} className="text-primary hover:underline font-semibold">
                      {asset.name || 'Unknown'}
                    </Link>
                  </td>
                  <td className="p-4 text-sm text-gray-300">{asset.type || 'Unknown'}</td>
                  <td className="p-4 text-sm text-gray-400">{asset.owner || <span className="text-amber-400 font-semibold">Unassigned</span>}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1 bg-muted/20 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${gaugeColor}`}
                          style={{ width: score !== null ? `${score}%` : '0%' }}
                        ></div>
                      </div>
                      <span className="text-xs font-semibold text-gray-300">{score !== null ? `${score}%` : 'Not scanned'}</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      {piiCount > 0 && <Lock className="w-3 h-3 text-orange-400" />}
                      <span className={`text-xs font-semibold ${riskColor}`}>{riskText}</span>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default Catalog