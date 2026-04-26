import { useEffect, useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { Settings as SettingsIcon, Link2, CheckCircle, AlertCircle } from 'lucide-react'

const Settings = () => {
  const [status, setStatus] = useState(() => {
    const saved = sessionStorage.getItem('metashield_status')
    return saved ? JSON.parse(saved) : { connected: false, url: 'http://localhost:8585', isChecking: true }
  })
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    axios.get('http://localhost:8000/api/settings/status')
      .then(res => {
        const newStatus = { connected: res.data.status === 'connected', url: res.data.url, isChecking: false }
        setStatus(newStatus)
        sessionStorage.setItem('metashield_status', JSON.stringify(newStatus))
      })
      .catch(() => {
        setStatus(prev => ({ ...prev, isChecking: false }))
      })
  }, [])

  const testConnection = () => {
    setTesting(true)
    axios.post('http://localhost:8000/api/integrations/openmetadata/test')
      .then(res => {
        const newStatus = { ...status, connected: res.data.status === 'connected' }
        setStatus(newStatus)
        sessionStorage.setItem('metashield_status', JSON.stringify(newStatus))
        toast.success('OpenMetadata connected successfully')
      })
      .catch(() => toast.error('Failed to connect to OpenMetadata'))
      .finally(() => setTesting(false))
  }

  return (
    <div>
      <h2 className="text-3xl font-bold mb-8">Settings</h2>

      {/* OpenMetadata Integration Card */}
      <div className="bg-surface p-6 rounded-2xl border border-muted/20">
        <div className="flex items-center gap-3 mb-6">
          <Link2 className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">OpenMetadata Integration</h3>
        </div>

        <div className="space-y-4">
          {/* Connection Status */}
          <div className="bg-muted/5 p-4 rounded-lg border border-muted/20">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Connection Status</p>
            <div className="flex items-center gap-2">
              {status.isChecking ? (
                <>
                  <AlertCircle className="w-5 h-5 text-blue-400 animate-pulse" />
                  <span className="font-semibold text-blue-400">Checking connection...</span>
                </>
              ) : status.connected ? (
                <>
                  <CheckCircle className="w-5 h-5 text-success" />
                  <span className="font-semibold text-success">Connected</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-5 h-5 text-warning" />
                  <span className="font-semibold text-warning">Disconnected</span>
                </>
              )}
            </div>
          </div>

          {/* URL Info */}
          <div className="bg-muted/5 p-4 rounded-lg border border-muted/20">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Endpoint</p>
            <p className="font-mono text-sm text-muted-foreground break-all">{status.url}</p>
          </div>

          {/* Test Connection Button */}
          <button
            onClick={testConnection}
            disabled={testing}
            className="w-full px-6 py-2 bg-primary text-background rounded-lg font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 text-sm"
          >
            {testing ? 'Testing Connection...' : 'Test Connection'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default Settings