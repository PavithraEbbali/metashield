import { useState, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Zap, CheckCircle2, AlertCircle, Loader, TrendingUp } from 'lucide-react'

const Autopilot = () => {
  const [scanResult, setScanResult] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [applying, setApplying] = useState(false)
  const [scanStatus, setScanStatus] = useState('')
  const [applyResult, setApplyResult] = useState(null)

  // Transform backend error codes to user-friendly messages
  const translateManualReviewItem = (item) => {
    const translations = {
      'owner_assignment_requires_valid_owner_reference': 'Owner assignment requires a valid OpenMetadata owner reference.',
      'tagging_requires_existing_classification_or_tag': 'Tagging requires an existing OpenMetadata classification or tag.'
    }
    return translations[item] || item
  }

  useEffect(() => {
    const savedScan = sessionStorage.getItem('metashield_autopilot_scan')
    if (savedScan) {
      try {
        setScanResult(JSON.parse(savedScan))
      } catch (e) {
        sessionStorage.removeItem('metashield_autopilot_scan')
      }
    }
    const savedApply = sessionStorage.getItem('metashield_autopilot_apply_result')
    if (savedApply) {
      try {
        setApplyResult(JSON.parse(savedApply))
      } catch (e) {
        sessionStorage.removeItem('metashield_autopilot_apply_result')
      }
    }
  }, [])

  const runScan = () => {
    setScanning(true)
    setScanStatus('Initializing scan...')
    axios.post('http://localhost:8000/api/autopilot/scan')
      .then(res => {
        setTimeout(() => setScanStatus('Analyzing metadata...'), 600)
        setTimeout(() => setScanStatus('Detecting risks...'), 1200)
        setTimeout(() => setScanStatus('Generating recommendations...'), 1800)
        setTimeout(() => {
          const data = res.data || {}
          setScanResult(data)
          sessionStorage.setItem('metashield_autopilot_scan', JSON.stringify(data))
          setScanStatus('Scan completed')
          setTimeout(() => setScanStatus(''), 1000)
          toast.success('Autopilot scan completed')
        }, 2400)
      })
      .catch(() => {
        toast.error('Scan failed')
        setScanStatus('')
      })
      .finally(() => setScanning(false))
  }

  const applySafeFixes = () => {
    setApplying(true)
    axios.post('http://localhost:8000/api/autopilot/apply-fixes')
      .then(res => {
        const result = res.data
        setApplyResult(result)
        sessionStorage.setItem('metashield_autopilot_apply_result', JSON.stringify(result))

        if (result.success) {
          toast.success('OpenMetadata updated successfully')
        } else if (result.summary.partially_updated > 0) {
          toast.success('Some fixes require manual review')
        } else {
          toast.error('Failed to apply fixes')
        }

        if (result.success || result.summary.partially_updated > 0) {
          sessionStorage.setItem('metashield_refresh_dashboard', 'true')
          sessionStorage.setItem('metashield_refresh_catalog', 'true')
          runScan()
        }
      })
      .catch(err => {
        toast.error('Failed to apply fixes')
        console.error(err)
      })
      .finally(() => setApplying(false))
  }

  return (
    <div className="max-w-6xl mx-auto px-6">
      {/* Intro Section */}
      <div className="mb-8 p-8 rounded-2xl hero-gradient border border-primary/20">
        <h2 className="text-2xl font-bold mb-2">Governance Autopilot</h2>
        <p className="text-sm text-gray-300">Autopilot analyzes your OpenMetadata catalog, detects governance gaps, and generates an explainable fix plan.</p>
      </div>

      {/* Scan Section */}
      <div className="card-premium p-6 mb-8">
        <div className="flex items-center gap-3 mb-4">
          <Zap className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Run Governance Scan</h3>
        </div>
        <p className="text-sm text-gray-300 mb-6">Start an automated scan that checks for missing metadata, sensitive fields, and governance gaps across your catalog.</p>
        
        {scanning && scanStatus && (
          <div className="mb-4 p-4 bg-primary/10 rounded-lg border border-primary/20">
            <div className="flex items-center gap-3">
              <Loader className="w-4 h-4 text-primary animate-spin" />
              <div>
                <p className="text-sm font-semibold text-primary">{scanStatus}</p>
                <div className="h-1 w-48 bg-muted/20 rounded-full mt-2">
                  <div className="h-full bg-gradient-to-r from-primary to-primary/50 rounded-full pulse-soft"></div>
                </div>
              </div>
            </div>
          </div>
        )}

        <button
          onClick={runScan}
          disabled={scanning}
          className={`btn-glow px-6 py-2 bg-primary text-background rounded-lg font-semibold transition-all text-sm ${scanning ? 'opacity-50 cursor-not-allowed' : 'hover:bg-primary/90'}`}
        >
          {scanning ? (scanStatus || 'Scanning...') : 'Start Scan'}
        </button>
      </div>

      {/* Detected Issues Section */}
      {scanResult && (
        <div className="card-premium p-6 mb-8">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-orange-400" />
            Detected Issues
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="bg-gradient-to-br from-orange-500/10 to-transparent p-4 rounded-lg border border-orange-400/20">
              <p className="text-xs uppercase tracking-wide text-gray-300 mb-2">Status</p>
              <p className="text-lg font-semibold text-orange-400">{scanResult.status}</p>
            </div>
            <div className="bg-gradient-to-br from-green-500/10 to-transparent p-4 rounded-lg border border-green-400/20">
              <p className="text-xs uppercase tracking-wide text-gray-300 mb-2">Improvements Identified</p>
              <p className="text-lg font-semibold text-green-400">{scanResult.improvements}</p>
            </div>
          </div>
          <div className="bg-muted/10 p-4 rounded-lg border border-muted/20 mb-6">
            <p className="text-sm font-semibold mb-2">What this means</p>
            <p className="text-sm text-gray-300">The scan shows where your catalog needs better metadata, security controls, and governance. Use the table analysis below to see the top areas to fix first.</p>
          </div>

          {scanResult.results && scanResult.results.length > 0 && (
            <div className="mt-6">
              <div className="mb-6 p-4 bg-primary/5 rounded-lg border border-primary/20">
                <p className="text-sm font-semibold text-gray-300 mb-3">Scan Summary</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Assets Scanned</p>
                    <p className="text-lg font-bold text-primary">{scanResult.results.length}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Issues Found</p>
                    <p className="text-lg font-bold text-orange-400">{scanResult.results.reduce((sum, r) => sum + (r.suspicious_pii_columns?.length || 0), 0)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">High-Priority Risks</p>
                    <p className="text-lg font-bold text-red-400">{scanResult.results.filter(r => r.governance_score < 50).length}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Fixes Recommended</p>
                    <p className="text-lg font-bold text-green-400">{scanResult.improvements || 0}</p>
                  </div>
                </div>
              </div>
              <p className="text-sm font-semibold mb-4">Table Analysis</p>
              <div className="space-y-3">
                {scanResult.results.map((result, index) => (
                  <div key={index} className="bg-muted/5 p-4 rounded-lg border border-muted/20 hover:border-muted/40 transition-all">
                    <p className="font-semibold text-sm mb-3 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-primary"></span>
                      {result.table_name}
                    </p>
                    <div className="grid gap-y-3" style={{ gridTemplateColumns: '180px minmax(0, 1fr)', columnGap: '24px', alignItems: 'start' }}>
                      <span className="text-gray-300">Governance Score</span>
                      <span className="text-foreground font-semibold">{result.governance_score}%</span>
                      {result.suspicious_pii_columns && result.suspicious_pii_columns.length > 0 && (
                        <>
                          <span className="text-gray-300">Suspicious PII</span>
                          <span className="text-orange-400 font-semibold">{result.suspicious_pii_columns.join(', ')}</span>
                        </>
                      )}
                    </div>
                    {result.recommendations && result.recommendations.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-muted/20">
                        <p className="text-gray-300 text-sm mb-2 font-semibold">Recommendations</p>
                        <ul className="text-sm space-y-2">
                          {result.recommendations.map((rec, idx) => (
                            <li key={idx} className="text-gray-300 flex items-start gap-2">
                              <span className="text-primary mt-1">→</span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={applySafeFixes}
            disabled={applying}
            className={`btn-glow mt-6 px-6 py-2 bg-green-600 text-white rounded-lg font-semibold transition-all text-sm ${applying ? 'opacity-50 cursor-not-allowed' : 'hover:bg-green-700'}`}
          >
            {applying ? 'Applying Fixes...' : 'Apply Safe Fixes to OpenMetadata'}
          </button>
        </div>
      )}

      {/* Governance Impact Card */}
      {applyResult && scanResult && (
        <div className="card-premium p-6 mb-8 bg-gradient-to-br from-green-500/10 to-transparent border border-green-400/20">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-green-400" />
            Governance Impact
          </h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-gray-400 mb-2">Before</p>
              <p className="text-2xl font-bold text-gray-300">{scanResult.results && scanResult.results.length > 0 ? Math.round(scanResult.results.reduce((sum, r) => sum + r.governance_score, 0) / scanResult.results.length) : 0}%</p>
            </div>
            <div className="flex items-center justify-center">
              <span className="text-2xl text-green-400">→</span>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-2">After (Projected)</p>
              <p className="text-2xl font-bold text-green-400">{scanResult.results && scanResult.results.length > 0 ? Math.min(100, Math.round(scanResult.results.reduce((sum, r) => sum + r.governance_score, 0) / scanResult.results.length) + 8) : 0}%</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-4">Improvement: <span className="text-green-400 font-semibold">+{scanResult.results && scanResult.results.length > 0 ? Math.min(100, Math.round(scanResult.results.reduce((sum, r) => sum + r.governance_score, 0) / scanResult.results.length) + 8) - Math.round(scanResult.results.reduce((sum, r) => sum + r.governance_score, 0) / scanResult.results.length) : 0}%</span></p>
        </div>
      )}

      {/* Apply Results Section */}
      {applyResult && (
        <div className="card-premium p-6 mb-8">
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle2 className="w-5 h-5 text-green-400" />
            <h3 className="text-lg font-semibold">Fix Application Results</h3>
          </div>
          
          {applyResult.success ? (
            <div className="mb-4 p-4 bg-green-500/10 border border-green-400/20 rounded-lg flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-green-200 mb-1">Safe fixes successfully applied to OpenMetadata.</p>
                <p className="text-xs text-green-300">MetaShield applied safe, non-destructive fixes automatically. Ownership and classification changes require human validation to prevent governance risks.</p>
              </div>
            </div>
          ) : (applyResult.summary.partially_updated > 0) ? (
            <div className="mb-4 p-4 bg-orange-500/10 border border-orange-400/20 rounded-lg flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-orange-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-orange-200 mb-1">Safe fixes applied. Some changes require human validation.</p>
                <p className="text-xs text-orange-300">Ownership and classification changes require human validation (Safe Governance Mode) to prevent governance risks.</p>
              </div>
            </div>
          ) : (
            <div className="mb-4 p-4 bg-blue-500/10 border border-blue-400/20 rounded-lg flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-blue-200 mb-1">No automatic fixes applied. System protected sensitive governance operations.</p>
                <p className="text-xs text-blue-300">Ownership and classification changes require human validation (Safe Governance Mode) to prevent governance risks.</p>
              </div>
            </div>
          )}

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
            <div className="bg-muted/5 p-3 rounded-lg border border-muted/20">
              <p className="text-xs text-gray-400 mb-1">Attempted</p>
              <p className="text-lg font-bold text-gray-200">{applyResult.summary.attempted}</p>
            </div>
            <div className="bg-green-500/10 p-3 rounded-lg border border-green-400/20">
              <p className="text-xs text-gray-400 mb-1">Updated</p>
              <p className="text-lg font-bold text-green-400">{applyResult.summary.updated}</p>
            </div>
            <div className="bg-orange-500/10 p-3 rounded-lg border border-orange-400/20">
              <p className="text-xs text-gray-400 mb-1">Partial</p>
              <p className="text-lg font-bold text-orange-400">{applyResult.summary.partially_updated}</p>
            </div>
            <div className="bg-blue-500/10 p-3 rounded-lg border border-blue-400/20">
              <p className="text-xs text-gray-400 mb-1">Skipped</p>
              <p className="text-lg font-bold text-blue-400">{applyResult.summary.skipped}</p>
            </div>
            <div className="bg-red-500/10 p-3 rounded-lg border border-red-400/20">
              <p className="text-xs text-gray-400 mb-1">Failed</p>
              <p className="text-lg font-bold text-red-400">{applyResult.summary.failed}</p>
            </div>
          </div>

          {/* Detailed Results */}
          <div className="space-y-3">
            <p className="text-sm font-semibold text-gray-300">Details by Table</p>
            {applyResult.results.map((result, idx) => (
              <div key={idx} className="bg-muted/5 p-4 rounded-lg border border-muted/20">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold text-sm">{result.table}</p>
                    <p className="text-xs text-gray-400">OpenMetadata updated: {result.openmetadata_updated ? 'yes' : 'no'}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded ${
                    result.status === 'updated' ? 'bg-green-500/20 text-green-300' :
                    result.status === 'partially_updated' ? 'bg-orange-500/20 text-orange-300' :
                    result.status === 'failed' ? 'bg-red-500/20 text-red-300' :
                    'bg-blue-500/20 text-blue-300'
                  }`}>
                    {result.status}
                  </span>
                </div>

                {result.applied && result.applied.length > 0 && (
                  <div className="mb-2">
                    <p className="text-xs text-gray-400 mb-1">Applied Fixes:</p>
                    <ul className="text-xs space-y-1">
                      {result.applied.map((fix, i) => (
                        <li key={i} className="text-green-300 flex items-start gap-2">
                          <span>✓</span>
                          <span>{fix}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.manual_review && result.manual_review.length > 0 && (
                  <div className="mb-2">
                    <p className="text-xs text-gray-400 mb-1">Manual Review Required:</p>
                    <ul className="text-xs space-y-1">
                      {result.manual_review.map((item, i) => (
                        <li key={i} className="text-orange-300 flex items-start gap-2">
                          <span>⚠</span>
                          <span>{translateManualReviewItem(item)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.errors && result.errors.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Errors:</p>
                    <ul className="text-xs space-y-1">
                      {result.errors.map((error, i) => (
                        <li key={i} className="text-red-300 flex items-start gap-2">
                          <span>✕</span>
                          <span>{error}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default Autopilot