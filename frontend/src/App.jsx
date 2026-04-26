import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import Dashboard from './pages/Dashboard'
import Catalog from './pages/Catalog'
import AssetDetail from './pages/AssetDetail'
import Autopilot from './pages/Autopilot'
import Policies from './pages/Policies'
import MCPConsole from './pages/MCPConsole'
import Settings from './pages/Settings'
import Layout from './components/layout/Layout'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/app" element={<Layout />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="catalog" element={<Catalog />} />
          <Route path="catalog/:id" element={<AssetDetail />} />
          <Route path="autopilot" element={<Autopilot />} />
          <Route path="policies" element={<Policies />} />
          <Route path="mcp" element={<MCPConsole />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </Router>
  )
}

export default App