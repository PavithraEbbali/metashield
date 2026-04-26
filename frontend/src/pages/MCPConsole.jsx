import { useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Play, Zap, ChevronDown, CheckCircle2 } from 'lucide-react'

const MCPConsole = () => {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [executing, setExecuting] = useState(false)
  
  const runQuery = () => {
    if (!query) {
      toast.error('Select a tool to execute')
      return
    }
    setExecuting(true)
    axios.post('http://localhost:8000/api/mcp/run', { tool: query })
      .then(res => {
        setResult(res.data)
        toast.success('Tool executed successfully')
      })
      .catch(() => toast.error('Tool execution failed'))
      .finally(() => setExecuting(false))
  }
  
  const renderResults = (results) => {
    if (Array.isArray(results)) {
      return (
        <div className="space-y-3">
          {results.map((item, index) => {
            if (typeof item === 'string') {
              return (
                <p key={index} className="text-sm text-gray-300">
                  {item}
                </p>
              )
            } else if (typeof item === 'object' && item !== null) {
              if (item.table) {
                return (
                  <div key={index} className="bg-muted/5 p-4 rounded-lg border border-muted/20 hover:border-muted/40 transition-all">
                    <p className="font-semibold text-sm mb-3 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-primary"></span>
                      {item.table}
                    </p>
                    <div className="space-y-2">
                      {item.governance_score !== undefined && (
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Governance Score</span>
                          <span className="font-semibold text-gray-200">{item.governance_score}%</span>
                        </div>
                      )}
                      {item.issues && Array.isArray(item.issues) && item.issues.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-gray-400 mb-2">Issues</p>
                          <ul className="space-y-1">
                            {item.issues.map((issue, idx) => (
                              <li key={idx} className="text-xs text-gray-300 flex items-start gap-2">
                                <span className="text-primary">•</span>
                                <span>{issue}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {item.suspicious_columns && Array.isArray(item.suspicious_columns) && item.suspicious_columns.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-gray-400 mb-2">Suspicious Columns</p>
                          <div className="flex flex-wrap gap-2">
                            {item.suspicious_columns.map((col, idx) => (
                              <span key={idx} className="text-xs bg-orange-500/20 text-orange-300 px-2 py-1 rounded border border-orange-500/30">
                                {col}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {item.columns && Array.isArray(item.columns) && item.columns.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-gray-400 mb-2">Columns</p>
                          <div className="flex flex-wrap gap-2">
                            {item.columns.map((col, idx) => (
                              <span key={idx} className="text-xs bg-muted/20 text-gray-300 px-2 py-1 rounded border border-muted/30">
                                {col}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {item.missing_metadata !== undefined && (
                        <div className="text-xs text-gray-400 pt-2 border-t border-muted/20">
                          Missing metadata: {item.missing_metadata ? 'Yes' : 'No'}
                        </div>
                      )}
                    </div>
                  </div>
                )
              } else {
                // Handle special cases like show_recent_improvements
                if (results.tool === 'show_recent_improvements' || (results.message && results.explanation)) {
                  return (
                    <div key={index} className="bg-amber-500/10 p-6 rounded-lg border border-amber-400/20">
                      <h4 className="text-lg font-semibold mb-2 text-amber-300">No Improvements Yet</h4>
                      <p className="text-sm text-amber-100 mb-2">Run multiple scans to track governance improvements over time.</p>
                      {results.next_steps && (
                        <div className="mt-4">
                          <p className="text-sm font-semibold text-amber-300 mb-2">Next Steps:</p>
                          <ul className="text-sm space-y-1">
                            {results.next_steps.map((step, idx) => (
                              <li key={idx} className="text-amber-100 flex items-start gap-2">
                                <span className="text-amber-300 mt-1">→</span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )
                } else {
                  return (
                    <div key={index} className="bg-muted/5 p-4 rounded-lg border border-muted/20">
                      {Object.entries(item).map(([key, value]) => (
                        <div key={key} className="grid gap-y-3 text-sm mb-2" style={{ gridTemplateColumns: '200px minmax(0, 1fr)', columnGap: '24px', alignItems: 'start' }}>
                          <span className="text-gray-400 font-semibold">{key}</span>
                          <span className="text-gray-200">
                            {Array.isArray(value) ? value.join(', ') : String(value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )
                }
              }
            } else {
              return (
                <p key={index} className="text-sm text-gray-300">
                  {String(item)}
                </p>
              )
            }
          })}
        </div>
      )
    } else if (typeof results === 'object' && results !== null) {
      // Handle object results, especially for show_recent_improvements
      if (results.tool === 'show_recent_improvements' || results.message) {
        return (
          <div className="bg-amber-500/10 p-6 rounded-lg border border-amber-400/20">
            <h4 className="text-lg font-semibold mb-2 text-amber-300">No Improvements Yet</h4>
            <p className="text-sm text-amber-100 mb-2">Run multiple scans to track governance improvements over time.</p>
            {results.next_steps && (
              <div className="mt-4">
                <p className="text-sm font-semibold text-amber-300 mb-2">Next Steps:</p>
                <ul className="text-sm space-y-1">
                  {results.next_steps.map((step, idx) => (
                    <li key={idx} className="text-amber-100 flex items-start gap-2">
                      <span className="text-amber-300 mt-1">→</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )
      } else {
        return (
          <div className="bg-muted/5 p-4 rounded-lg border border-muted/20 max-w-[600px] mx-auto">
            {Object.entries(results).map(([key, value]) => (
              <div key={key} className="grid gap-y-3 text-sm" style={{ gridTemplateColumns: '200px minmax(0, 1fr)', columnGap: '24px', alignItems: 'start' }}>
                <span className="text-gray-400 font-semibold">{key}</span>
                <span className="text-gray-200">
                  {Array.isArray(value) ? value.join(', ') : String(value)}
                </span>
              </div>
            ))}
          </div>
        )
      }
    }
    return <p className="text-sm text-gray-300">{String(results)}</p>
  }
  
  return (
    <div className="max-w-6xl mx-auto px-6">
      {/* Hero Section */}
      <div className="mb-8 p-8 rounded-2xl hero-gradient border border-primary/20">
        <h2 className="text-2xl font-bold mb-2">Governance Toolbox</h2>
        <p className="text-sm text-gray-300">Run targeted governance tools powered by OpenMetadata metadata for deeper risk analysis and compliance insights.</p>
      </div>

      {/* Tool Selector */}
      <div className="card-premium p-6 mb-8">
        <div className="flex items-center gap-3 mb-4">
          <Zap className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Execute Tool</h3>
        </div>
        <p className="text-sm text-gray-300 mb-6">Choose a Managed Control Plane (MCP) tool to get targeted governance insights, such as scanning risks or listing assets missing ownership.</p>
        <div className="space-y-3">
          <div className="relative max-w-[520px]">
            <select
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="w-full h-12 pr-10 pl-3 bg-background border border-muted/20 rounded-lg text-sm text-foreground placeholder-muted appearance-none focus:border-primary focus:outline-none transition-colors"
            >
              <option value="">Choose a tool...</option>
              <option value="scan_governance_risks">Scan Governance Risks</option>
              <option value="list_unresolved_pii_assets">List Unresolved PII Assets</option>
              <option value="list_assets_missing_owner">List Assets Missing Owner</option>
              <option value="summarize_governance_health">Summarize Governance Health</option>
              <option value="show_recent_improvements">Show Recent Improvements</option>
              <option value="list_critical_violations">List Critical Violations</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
          <button
            onClick={runQuery}
            disabled={executing || !query}
            className={`btn-glow w-full max-w-[520px] h-12 px-6 bg-primary text-background rounded-lg font-semibold transition-all text-sm flex items-center justify-center gap-2 ${executing || !query ? 'opacity-50 cursor-not-allowed' : 'hover:bg-primary/90'}`}
          >
            <Play className="w-4 h-4" />
            {executing ? 'Executing...' : 'Execute'}
          </button>
        </div>
      </div>

      {/* Results */}
      {result && (
        <div className="card-premium p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-green-400" />
            Execution Result
          </h3>
          {result.summary && (
            <p className="text-sm text-gray-300 mb-4 italic">{result.summary}</p>
          )}
          <p className="text-sm text-gray-400 mb-4">The output below summarizes the MCP tool findings so you can quickly see the risk level, impacted assets, and governance gaps.</p>
          <div className="mt-4 max-w-2xl mx-auto">
            {result.results && renderResults(result.results)}
          </div>
        </div>
      )}
    </div>
  )
}

export default MCPConsole