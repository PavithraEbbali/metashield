import { Link, useLocation } from 'react-router-dom'
import { Shield, BarChart3, Database, Zap, AlertTriangle, Terminal, Settings } from 'lucide-react'

const Sidebar = () => {
  const location = useLocation()
  const menuItems = [
    { to: '/app/dashboard', icon: BarChart3, label: 'Dashboard' },
    { to: '/app/catalog', icon: Database, label: 'Catalog' },
    { to: '/app/autopilot', icon: Zap, label: 'Autopilot' },
    { to: '/app/policies', icon: AlertTriangle, label: 'Policies' },
    { to: '/app/mcp', icon: Terminal, label: 'MCP Console' },
    { to: '/app/settings', icon: Settings, label: 'Settings' },
  ]
  return (
    <div className="w-64 bg-surface border-r border-muted/20 flex flex-col">
      <div className="p-6">
        <Link to="/" className="flex items-center space-x-2">
          <Shield className="w-8 h-8 text-primary" />
          <span className="text-xl font-bold">MetaShield</span>
        </Link>
      </div>
      <nav className="flex-1 px-4">
        <ul className="space-y-2">
          {menuItems.map((item) => {
            const routeName = item.to.split('/').pop()
            const isActive = location.pathname.includes(`/${routeName}`)
            return (
              <li key={item.to}>
                <Link to={item.to} className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-primary/20 text-primary' : 'hover:bg-primary/10'}`}>
                  <item.icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}

export default Sidebar