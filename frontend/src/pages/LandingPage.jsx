import { Link } from 'react-router-dom'
import { Shield, ArrowRight, CheckCircle } from 'lucide-react'

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-surface">
      <div className="container mx-auto px-6 py-12">
        <div className="text-center mb-16">
          <div className="flex justify-center mb-6">
            <Shield className="w-16 h-16 text-primary" />
          </div>
          <h1 className="text-5xl font-bold mb-4">MetaShield</h1>
          <p className="text-xl text-muted-foreground mb-8">Automate your data governance. Protect your catalog.</p>
          <Link to="/app/dashboard" className="inline-flex items-center px-8 py-4 bg-primary text-background rounded-full font-semibold hover:bg-primary/90 transition-colors">
            Enter Dashboard
            <ArrowRight className="ml-2 w-5 h-5" />
          </Link>
        </div>
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <div className="bg-surface p-6 rounded-2xl border border-muted/20 hover:-translate-y-1 hover:shadow-[0_0_30px_rgba(20,184,166,0.25)] hover:border-primary/50 transition-all duration-300">
            <CheckCircle className="w-12 h-12 text-success mb-4" />
            <h3 className="text-xl font-semibold mb-2">Detect PII Exposure</h3>
            <p className="text-muted-foreground">Automatically scan assets for sensitive data and flag potential risks.</p>
          </div>
          <div className="bg-surface p-6 rounded-2xl border border-muted/20 hover:-translate-y-1 hover:shadow-[0_0_30px_rgba(20,184,166,0.25)] hover:border-primary/50 transition-all duration-300">
            <CheckCircle className="w-12 h-12 text-success mb-4" />
            <h3 className="text-xl font-semibold mb-2">Surface Metadata Gaps</h3>
            <p className="text-muted-foreground">Identify missing owners, descriptions, and classifications.</p>
          </div>
          <div className="bg-surface p-6 rounded-2xl border border-muted/20 hover:-translate-y-1 hover:shadow-[0_0_30px_rgba(20,184,166,0.25)] hover:border-primary/50 transition-all duration-300">
            <CheckCircle className="w-12 h-12 text-success mb-4" />
            <h3 className="text-xl font-semibold mb-2">Enforce Policy Readiness</h3>
            <p className="text-muted-foreground">Ensure compliance with governance rules and standards.</p>
          </div>
        </div>
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Powered by OpenMetadata</p>
          <p className="text-sm text-muted-foreground">Transform your catalog into a governed, trustworthy system.</p>
        </div>
      </div>
    </div>
  )
}

export default LandingPage