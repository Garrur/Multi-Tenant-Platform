import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { ArrowRight, Layers, ShieldCheck, ActivitySquare, TerminalSquare } from 'lucide-react';

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // If already logged in, maybe don't force them out, but provide the option to go to dashboard.
  // Actually, if they navigate to "/" while logged in, it's nice to see the landing page, 
  // but with "Go to Dashboard" button instead of Login.

  return (
    <div className="landing-wrap">
      {/* Navbar */}
      <nav className="landing-nav">
        <div className="landing-logo">
          <Layers size={24} color="var(--primary)" />
          <span>NexusSaaS</span>
        </div>
        <div className="landing-nav-links">
          {user ? (
            <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>
              Go to Dashboard <ArrowRight size={16} />
            </button>
          ) : (
            <>
              <button className="btn" style={{ background: 'transparent' }} onClick={() => navigate('/login')}>
                Sign In
              </button>
              <button className="btn btn-primary" onClick={() => navigate('/login')}>
                Get Started <ArrowRight size={16} />
              </button>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <main className="hero-section">
        {/* Glow Effects */}
        <div className="glow glow-1"></div>
        <div className="glow glow-2"></div>

        <div className="hero-content">
          <div className="hero-badge fade-in-up">
            <span className="badge-dot"></span>
            Nexus Platform v2.0 is now live
          </div>
          
          <h1 className="hero-title fade-in-up" style={{ animationDelay: '0.1s' }}>
            The Multi-Tenant Engine<br />
            for <span className="text-gradient">Modern Architectures</span>.
          </h1>
          
          <p className="hero-subtitle fade-in-up" style={{ animationDelay: '0.2s' }}>
            Ship your B2B SaaS in days, not months. Built-in data isolation, role-based access control, subscription limits, and real-time usage analytics.
          </p>

          <div className="hero-actions fade-in-up" style={{ animationDelay: '0.3s' }}>
            {user ? (
              <button className="btn btn-primary btn-lg" onClick={() => navigate('/dashboard')}>
                Enter Workspace <ArrowRight size={18} />
              </button>
            ) : (
              <button className="btn btn-primary btn-lg" onClick={() => navigate('/login')}>
                Start Building Free <ArrowRight size={18} />
              </button>
            )}
            <a href="https://github.com/your-repo" target="_blank" rel="noreferrer" className="btn btn-lg" style={{ background: 'var(--surface) border: 1px solid var(--border)' }}>
              <TerminalSquare size={18} /> View Documentation
            </a>
          </div>
        </div>

        {/* 3D Dashboard Preview */}
        <div className="hero-preview-wrapper fade-in-up" style={{ animationDelay: '0.5s' }}>
          <div className="hero-preview">
            <div className="preview-topbar">
              <div className="preview-dots">
                <span style={{background: '#ff5f56'}}></span>
                <span style={{background: '#ffbd2e'}}></span>
                <span style={{background: '#27c93f'}}></span>
              </div>
              <div className="preview-url">app.nexus.io/dashboard</div>
            </div>
            <img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=2070&auto=format&fit=crop" alt="Dashboard Preview" className="preview-img" />
            <div className="preview-overlay"></div>
          </div>
        </div>
      </main>

      {/* Feature Grid */}
      <section className="features-section">
        <div className="feature-card fade-in-up" style={{ animationDelay: '0.6s' }}>
          <ShieldCheck size={32} color="var(--primary)" />
          <h3>Row-Level Isolation</h3>
          <p>Complete data separation. Users only ever see the resources belonging to their specific tenant workspace.</p>
        </div>
        <div className="feature-card fade-in-up" style={{ animationDelay: '0.7s' }}>
          <Layers size={32} color="#a78bfa" />
          <h3>Advanced RBAC</h3>
          <p>Granular control with SuperAdmin, TenantAdmin, Manager, and User roles built directly into the core engine.</p>
        </div>
        <div className="feature-card fade-in-up" style={{ animationDelay: '0.8s' }}>
          <ActivitySquare size={32} color="#34d399" />
          <h3>Usage & Quotas</h3>
          <p>Metered API calls and seat limits tied directly to your billing plans with visual usage thresholds.</p>
        </div>
      </section>
    </div>
  );
}
