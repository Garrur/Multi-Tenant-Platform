import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { Building2, User, Mail, Lock, ArrowRight } from 'lucide-react';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { registerUser, user } = useAuth();
  
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    tenantName: '',
    tenantSlug: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to="/app/dashboard" replace />;

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSlugGen = (e) => {
    const name = e.target.value;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    setForm((prev) => ({ ...prev, tenantName: name, tenantSlug: slug }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await registerUser(form);
      navigate('/app/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-card" style={{ maxWidth: 500, padding: 40 }}>
        
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: 'white' }}>⬡ NexusSaaS</h1>
          <p className="text-muted" style={{ marginTop: 8 }}>Create your Free Workspace</p>
        </div>

        {error && <div className="login-error">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">First Name</label>
              <div className="input-icon-wrap" style={{ position: 'relative' }}>
                <User size={16} className="input-icon" style={{ position: 'absolute', left: 12, top: 12, color: 'var(--color-text-muted)' }} />
                <input type="text" name="firstName" className="input" style={{ paddingLeft: 40 }} required value={form.firstName} onChange={handleChange} placeholder="Jane" />
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <div className="input-icon-wrap" style={{ position: 'relative' }}>
                <User size={16} className="input-icon" style={{ position: 'absolute', left: 12, top: 12, color: 'var(--color-text-muted)' }} />
                <input type="text" name="lastName" className="input" style={{ paddingLeft: 40 }} required value={form.lastName} onChange={handleChange} placeholder="Doe" />
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Work Email</label>
            <div className="input-icon-wrap" style={{ position: 'relative' }}>
              <Mail size={16} className="input-icon" style={{ position: 'absolute', left: 12, top: 12, color: 'var(--color-text-muted)' }} />
              <input type="email" name="email" className="input" style={{ paddingLeft: 40 }} required value={form.email} onChange={handleChange} placeholder="jane@company.com" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-icon-wrap" style={{ position: 'relative' }}>
              <Lock size={16} className="input-icon" style={{ position: 'absolute', left: 12, top: 12, color: 'var(--color-text-muted)' }} />
              <input type="password" name="password" className="input" style={{ paddingLeft: 40 }} required minLength={8} value={form.password} onChange={handleChange} placeholder="Min 8 chars, 1 uppercase, 1 number" />
            </div>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', margin: '4px 0' }} />

          <div className="form-group">
            <label className="form-label">Workspace Name</label>
            <div className="input-icon-wrap" style={{ position: 'relative' }}>
              <Building2 size={16} className="input-icon" style={{ position: 'absolute', left: 12, top: 12, color: 'var(--color-text-muted)' }} />
              <input type="text" name="tenantName" className="input" style={{ paddingLeft: 40 }} required value={form.tenantName} onChange={handleSlugGen} placeholder="Acme Corp" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Workspace URL Slug</label>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ padding: '0 12px', background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRight: 'none', borderRadius: 'var(--radius-md) 0 0 var(--radius-md)', height: 40, display: 'flex', alignItems: 'center', color: 'var(--color-text-muted)', fontSize: 14 }}>app.nexus.io/</span>
              <input type="text" name="tenantSlug" className="input" style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }} required value={form.tenantSlug} onChange={handleChange} placeholder="acme-corp" />
            </div>
            <p className="text-muted text-sm mt-1" style={{ fontSize: 12, marginTop: 4 }}>This will be your unique company ID.</p>
          </div>

          <button type="submit" className="btn btn-primary login-btn mt-2" disabled={loading}>
            {loading ? <span className="spinner" /> : <>Create Workspace <ArrowRight size={16} /></>}
          </button>
          
        </form>

        <div style={{ textAlign: 'center', marginTop: 24, fontSize: 14, color: 'var(--color-text-muted)' }}>
          Already have an account? <span className="pointer" style={{ color: 'var(--color-primary)', fontWeight: 600 }} onClick={() => navigate('/login')}>Sign in here</span>
        </div>
      </div>
    </div>
  );
}
