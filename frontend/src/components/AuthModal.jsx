import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { useToast } from './Toast.jsx'

export default function AuthModal({ open, onClose }) {
  const { user, city, login, register, submitKyc, logout } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const [mode, setMode] = useState('login')
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [userCity, setUserCity] = useState('')
  const [pass, setPass] = useState('')

  // Digital KYC state
  const [showKyc, setShowKyc] = useState(false)
  const [pan, setPan] = useState('')
  const [docType, setDocType] = useState('Aadhaar / Rent Agreement')
  const [docNumber, setDocNumber] = useState('')

  if (!open) return null

  const doLogin = async e => {
    e.preventDefault()
    setBusy(true)
    try {
      const u = await login(email, pass)
      toast(`Welcome back, ${u.name}`)
      onClose()
    } catch (err) {
      toast(err.message)
    } finally {
      setBusy(false)
    }
  }

  const doRegister = async e => {
    e.preventDefault()
    setBusy(true)
    try {
      const u = await register({ name, email, phone, city: userCity.trim() || city || 'Delhi', password: pass })
      toast(`Account created for ${u.name}`)
      onClose()
    } catch (err) {
      toast(err.message)
    } finally {
      setBusy(false)
    }
  }

  const doKyc = async e => {
    e.preventDefault()
    setBusy(true)
    try {
      await submitKyc({ pan, docType, docNumber })
      toast('Digital KYC verified! Ready for instant delivery')
      setShowKyc(false)
    } catch (err) {
      toast(err.message)
    } finally {
      setBusy(false)
    }
  }

  const demoLogin = async (demoEmail, label) => {
    setBusy(true)
    try {
      await login(demoEmail, 'demo1234')
      toast(`Signed in as ${label}`)
      onClose()
    } catch (err) {
      toast(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="drawer" style={{ maxWidth: 450 }}>
        <button className="xbtn" onClick={onClose} aria-label="Close">✕</button>

        {user ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div className="avatar-circle">{user.name.slice(0, 1).toUpperCase()}</div>
              <div>
                <h3 style={{ margin: 0 }}>{user.name}</h3>
                <div style={{ fontSize: '.82rem', color: 'var(--muted)', display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span>{user.email} · {user.city}</span>
                  <span className="pill ok">{user.role}</span>
                  <span className={'pill ' + (user.kycStatus === 'Verified' ? 'ok' : 'warn')}>
                    KYC: {user.kycStatus || 'Not Submitted'}
                  </span>
                </div>
              </div>
            </div>

            {user.kycStatus !== 'Verified' && !showKyc && (
              <div style={{ background: 'var(--amber-soft)', padding: '10px 12px', borderRadius: 10, marginBottom: 14, fontSize: '.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span>Complete 1-minute Digital KYC (PAN + Address Proof) for faster dispatch.</span>
                <button className="btn sm amber" onClick={() => setShowKyc(true)}>Verify KYC</button>
              </div>
            )}

            {showKyc ? (
              <form onSubmit={doKyc} style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
                <h4 style={{ margin: 0 }}>Digital KYC Verification</h4>
                <div>
                  <label className="f" htmlFor="kyc-pan">PAN Number</label>
                  <input id="kyc-pan" placeholder="ABCDE1234F" value={pan} onChange={e => setPan(e.target.value)} />
                </div>
                <div>
                  <label className="f" htmlFor="kyc-type">Address Proof Type</label>
                  <select id="kyc-type" value={docType} onChange={e => setDocType(e.target.value)}>
                    <option>Aadhaar / Rent Agreement</option>
                    <option>Passport</option>
                    <option>Driving License</option>
                  </select>
                </div>
                <div>
                  <label className="f" htmlFor="kyc-num">Document ID / Last 4 Digits</label>
                  <input id="kyc-num" placeholder="e.g. XXXX-8821" value={docNumber} onChange={e => setDocNumber(e.target.value)} />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="submit" disabled={busy} className="btn primary sm" style={{ flex: 1 }}>Submit &amp; Verify</button>
                  <button type="button" className="btn ghost sm" onClick={() => setShowKyc(false)}>Cancel</button>
                </div>
              </form>
            ) : (
              <div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
                <button className="btn ghost block" onClick={() => { onClose(); nav('/rentals') }}>My Rentals &amp; Swaps</button>
                <button className="btn ghost block" onClick={() => { onClose(); nav('/support') }}>48h Maintenance Support</button>
                {user.kycStatus !== 'Verified' && (
                  <button className="btn ghost block" onClick={() => setShowKyc(true)}>Digital KYC Status</button>
                )}
                {user.role === 'Admin' && (
                  <button className="btn primary block" onClick={() => { onClose(); nav('/admin') }}>Open Admin Console</button>
                )}
              </div>
            )}

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
              <div className="lbl-sm">Switch demo persona</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                <button disabled={busy} className="btn sm ghost" onClick={() => demoLogin('ananya@rentease.demo', 'Ananya (Customer)')}>
                  Customer Demo
                </button>
                <button disabled={busy} className="btn sm ghost" onClick={() => demoLogin('admin@rentease.demo', 'Aarav (Admin)')}>
                  Admin Demo
                </button>
              </div>
              <button className="btn sm danger block" onClick={() => { logout(); toast('Signed out'); onClose() }}>
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div>
            <h2 style={{ fontSize: '1.25rem', marginBottom: 4 }}>
              {mode === 'login' ? 'Sign in to RentEase' : 'Create your RentEase account'}
            </h2>
            <p style={{ fontSize: '.84rem', color: 'var(--muted)', marginBottom: 14 }}>
              Access Digital KYC, saved items, active rentals, and 48h maintenance support.
            </p>

            <div className="tabs" style={{ marginBottom: 14 }}>
              <button className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Sign In</button>
              <button className={mode === 'register' ? 'on' : ''} onClick={() => setMode('register')}>Create Account</button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={doLogin} style={{ display: 'grid', gap: 10 }}>
                <div>
                  <label className="f" htmlFor="v2-email">Email</label>
                  <input id="v2-email" type="email" placeholder="ananya@rentease.demo" value={email} onChange={e => setEmail(e.target.value)} />
                </div>
                <div>
                  <label className="f" htmlFor="v2-pass">Password</label>
                  <input id="v2-pass" type="password" placeholder="demo1234" value={pass} onChange={e => setPass(e.target.value)} />
                </div>
                <button type="submit" disabled={busy} className="btn primary block" style={{ marginTop: 4 }}>
                  {busy ? 'Signing in…' : 'Sign In'}
                </button>
              </form>
            ) : (
              <form onSubmit={doRegister} style={{ display: 'grid', gap: 10 }}>
                <div>
                  <label className="f" htmlFor="v2-rname">Full Name</label>
                  <input id="v2-rname" placeholder="Priya Nair" value={name} onChange={e => setName(e.target.value)} />
                </div>
                <div>
                  <label className="f" htmlFor="v2-remail">Email</label>
                  <input id="v2-remail" type="email" placeholder="priya@example.com" value={email} onChange={e => setEmail(e.target.value)} />
                </div>
                <div className="formrow">
                  <div>
                    <label className="f" htmlFor="v2-rphone">Phone</label>
                    <input id="v2-rphone" placeholder="+91 98765 43210" value={phone} onChange={e => setPhone(e.target.value)} />
                  </div>
                  <div>
                    <label className="f" htmlFor="v2-rcity">City</label>
                    <input
                      id="v2-rcity"
                      type="text"
                      placeholder={`Enter your city (e.g. ${city})`}
                      value={userCity}
                      onChange={e => setUserCity(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="f" htmlFor="v2-rpass">Password</label>
                  <input id="v2-rpass" type="password" placeholder="At least 4 characters" value={pass} onChange={e => setPass(e.target.value)} />
                </div>
                <button type="submit" disabled={busy} className="btn primary block" style={{ marginTop: 4 }}>
                  {busy ? 'Creating account…' : 'Create Account'}
                </button>
              </form>
            )}

            <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
              <div className="lbl-sm">One-click demo sign-in (password: demo1234)</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" disabled={busy} className="btn sm ghost" onClick={() => demoLogin('ananya@rentease.demo', 'Ananya (Customer)')}>
                  Customer Demo
                </button>
                <button type="button" disabled={busy} className="btn sm ghost" onClick={() => demoLogin('admin@rentease.demo', 'Aarav (Admin)')}>
                  Admin Demo
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
