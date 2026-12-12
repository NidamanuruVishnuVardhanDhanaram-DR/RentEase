import { useState, useEffect, useRef } from 'react'
import { Routes, Route, NavLink, Link, useNavigate, useParams, useLocation } from 'react-router-dom'
import { StoreProvider, useStore, defaultLocalityFor } from './store'
import { api } from './api'
import { ToastProvider, useToast } from './components/Toast.jsx'
import AuthModal from './components/AuthModal.jsx'
import CartDrawer from './components/CartDrawer.jsx'
import Home from './pages/Home.jsx'
import Catalog from './pages/Catalog.jsx'
import ProductPage from './pages/ProductPage.jsx'
import Checkout from './pages/Checkout.jsx'
import MyRentals from './pages/MyRentals.jsx'
import Support from './pages/Support.jsx'
import Admin from './pages/Admin.jsx'

const LOCALITIES = {
  Delhi: ['Saket & Hauz Khas', 'Dwarka & Janakpuri', 'Lajpat Nagar & GK', 'Rajender Nagar & Karol Bagh', 'Rohini & Pitampura', 'Noida Sector 18', 'Gurugram CyberHub'],
  Bengaluru: ['Indiranagar', 'Koramangala', 'HSR Layout', 'Whitefield'],
  Mumbai: ['Andheri West', 'Bandra', 'Powai', 'Lower Parel'],
  Pune: ['Kothrud', 'Baner', 'Viman Nagar', 'Wakad'],
}

function mapDetectedCity(rawCity, areas) {
  const s = String(rawCity || '').toLowerCase()
  if (!s) return null
  if (/delhi|noida|gurgaon|gurugram|faridabad|ghaziabad/.test(s)) return 'Delhi'
  if (/bengaluru|bangalore/.test(s)) return 'Bengaluru'
  if (/mumbai|thane|navi mumbai/.test(s)) return 'Mumbai'
  if (/pune|pimpri/.test(s)) return 'Pune'
  const match = areas.find(a => a.toLowerCase() === s)
  return match || rawCity
}

function inferCityFromTextOrPin(raw) {
  const s = String(raw || '').toLowerCase()
  const pinMatch = s.match(/\b([1-8]\d{5})\b/)
  const pin = pinMatch ? pinMatch[1] : ''
  let pinCity = null
  if (pin) {
    if (/^(110|201|121|122)/.test(pin)) pinCity = 'Delhi'
    else if (/^560/.test(pin)) pinCity = 'Bengaluru'
    else if (/^(400|401)/.test(pin)) pinCity = 'Mumbai'
    else if (/^(411|412)/.test(pin)) pinCity = 'Pune'
  }
  let kwCity = null
  if (/(^|[^a-z])(delhi|new delhi|saket|hauz khas|dwarka|janakpuri|lajpat|karol bagh|rohini|pitampura|noida|gurugram|gurgaon|faridabad|ghaziabad|connaught|vasant|malviya|nehru place|gk|okhla)([^a-z]|$)/i.test(s)) kwCity = 'Delhi'
  else if (/(^|[^a-z])(bengaluru|bangalore|indiranagar|koramangala|hsr|whitefield|jayanagar|marathahalli|electronic city|btm|yelahanka|malleshwaram)([^a-z]|$)/i.test(s)) kwCity = 'Bengaluru'
  else if (/(^|[^a-z])(mumbai|andheri|bandra|powai|lower parel|juhu|dadar|thane|borivali|colaba|navi mumbai|goregaon|malad|worli)([^a-z]|$)/i.test(s)) kwCity = 'Mumbai'
  else if (/(^|[^a-z])(pune|kothrud|baner|viman nagar|wakad|hinjewadi|hadapsar|koregaon|aundh|shivajinagar)([^a-z]|$)/i.test(s)) kwCity = 'Pune'
  else if (/(^|[^a-z])(hyderabad|secunderabad|gachibowli|hitech|madhapur|banjara)([^a-z]|$)/i.test(s)) kwCity = 'Hyderabad'
  else if (/(^|[^a-z])(chennai|adyar|velachery|anna nagar|t nagar)([^a-z]|$)/i.test(s)) kwCity = 'Chennai'
  else if (/(^|[^a-z])(kolkata|salt lake|new town)([^a-z]|$)/i.test(s)) kwCity = 'Kolkata'
  return { pin, isOnlyPin: /^\d{6}$/.test(raw.trim()), pinCity, kwCity }
}

function titleCase(str) {
  return String(str || '').trim().replace(/\b\w/g, c => c.toUpperCase())
}

async function resolveAddressOrPin(rawInput, areas, currentCity) {
  const raw = rawInput.trim()
  const { pin, isOnlyPin, pinCity, kwCity } = inferCityFromTextOrPin(raw)
  const hintCity = kwCity || pinCity

  try {
    const serverRes = await api(`/api/resolve-location?q=${encodeURIComponent(raw)}`)
    const serverCity = hintCity || mapDetectedCity(serverRes?.city, areas)
    if (serverCity) {
      return {
        city: serverCity,
        locality: serverRes?.locality || raw,
      }
    }
  } catch {}

  try {
    const query = hintCity && !isOnlyPin && !raw.toLowerCase().includes(hintCity.toLowerCase())
      ? `${raw}, ${hintCity}, India`
      : raw
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 3500)
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=1&q=${encodeURIComponent(query)}`,
      { signal: ctrl.signal }
    )
    clearTimeout(timer)
    if (res.ok) {
      const items = await res.json()
      const hit = items?.[0]
      if (hit) {
        const addr = hit.address || {}
        const rawCity = addr.city || addr.town || addr.village || addr.state_district || addr.county || addr.state || ''
        const cleanedRawCity = rawCity.replace(/\s+(district|taluk|tehsil|mandal)$/i, '').trim()
        const resolvedCity = hintCity || mapDetectedCity(cleanedRawCity, areas) || currentCity
        const areaPart = addr.suburb || addr.neighbourhood || addr.residential || addr.village || addr.town || addr.city_district || addr.county || addr.road || ''
        const label = isOnlyPin
          ? [areaPart, pin].filter(Boolean).join(', ') || pin
          : raw
        return { city: resolvedCity, locality: label }
      }
    }
  } catch {}

  if (hintCity) return { city: hintCity, locality: raw }
  const looksLikeSectorOrStreet = /\d|sector|block|phase|street|road|rd|lane|nagar|colony|market|flat|apt|floor/i.test(raw)
  if (!looksLikeSectorOrStreet && /^[a-zA-Z\s]{3,32}$/.test(raw)) {
    return { city: titleCase(raw), locality: 'Central' }
  }
  return { city: currentCity, locality: raw }
}

function LocalityModal({ open, onClose }) {
  const { areas, city, setCity, locality, setLocation } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const location = useLocation()
  const [customArea, setCustomArea] = useState('')
  const [detecting, setDetecting] = useState(false)
  const [applying, setApplying] = useState(false)
  if (!open) return null

  const zones = LOCALITIES[city] || [defaultLocalityFor(city)]

  const choose = (nextCity, nextLocality) => {
    setLocation(nextCity, nextLocality)
    const isKnownArea = areas.some(a => a.toLowerCase() === nextCity.toLowerCase())
    if (isKnownArea) {
      const slug = `/${nextCity.toLowerCase()}`
      if (location.pathname !== slug && (location.pathname === '/' || areas.some(a => location.pathname.toLowerCase() === `/${a.toLowerCase()}`))) {
        nav(slug)
      }
    } else if (areas.some(a => location.pathname.toLowerCase() === `/${a.toLowerCase()}`)) {
      nav('/')
    }
    toast(`Location set to ${nextLocality}, ${nextCity}`)
    onClose()
  }

  const detectLocation = () => {
    if (!navigator.geolocation) {
      toast('Geolocation is not supported in this browser')
      return
    }
    setDetecting(true)
    navigator.geolocation.getCurrentPosition(
      async pos => {
        try {
          const { latitude, longitude } = pos.coords
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          )
          const data = await res.json()
          const addr = data?.address || {}
          const rawCity = addr.city || addr.town || addr.state_district || addr.county || addr.state || ''
          const areaPart = addr.suburb || addr.neighbourhood || addr.city_district || addr.road || addr.postcode || ''
          const detectedCity = mapDetectedCity(rawCity, areas) || city
          const detectedLocality = [areaPart, rawCity && rawCity !== detectedCity ? rawCity : '']
            .filter(Boolean)
            .join(', ') || defaultLocalityFor(detectedCity)
          choose(detectedCity, detectedLocality)
        } catch {
          toast('Could not resolve street name — please pick a city or enter your area')
        } finally {
          setDetecting(false)
        }
      },
      err => {
        setDetecting(false)
        toast(err.code === 1 ? 'Location permission denied — pick a city or enter area below' : 'Unable to fetch GPS location')
      },
      { enableHighAccuracy: false, timeout: 10000 }
    )
  }

  return (
    <div className="overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="drawer" style={{ maxWidth: 480 }}>
        <button className="xbtn" onClick={onClose} aria-label="Close">✕</button>
        <h3 style={{ marginBottom: 4 }}>Choose city &amp; delivery locality</h3>
        <p style={{ fontSize: '.82rem', color: 'var(--muted)', marginBottom: 14 }}>
          Detect your GPS location or pick your city &amp; neighbourhood for 48–72h delivery.
        </p>

        <button
          type="button"
          className="btn primary sm block"
          style={{ marginBottom: 14 }}
          disabled={detecting}
          onClick={detectLocation}
        >
          {detecting ? 'Detecting your current location…' : '📍 Detect my current location (GPS)'}
        </button>

        <div className="lbl-sm">Select city</div>
        <div className="tabs" style={{ marginBottom: 14 }}>
          {areas.map(c => (
            <button key={c} className={city === c ? 'on' : ''} onClick={() => setCity(c)}>
              {c}
            </button>
          ))}
        </div>

        <div className="lbl-sm">Popular localities in {city}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          {zones.map(z => (
            <button
              key={z}
              className={'btn sm ' + (locality === z ? 'primary' : 'ghost')}
              onClick={() => choose(city, z)}
            >
              {z}
            </button>
          ))}
        </div>

        <form
          onSubmit={async e => {
            e.preventDefault()
            if (!customArea.trim() || applying) return
            setApplying(true)
            try {
              const resolved = await resolveAddressOrPin(customArea, areas, city)
              setCustomArea('')
              choose(resolved.city, resolved.locality)
            } finally {
              setApplying(false)
            }
          }}
          style={{ display: 'flex', gap: 8 }}
        >
          <input
            aria-label="Enter area, street or PIN code"
            placeholder="Enter area, street or PIN code (e.g. 110017, Indiranagar)…"
            value={customArea}
            onChange={e => setCustomArea(e.target.value)}
          />
          <button type="submit" className="btn primary sm" disabled={applying} style={{ whiteSpace: 'nowrap' }}>
            {applying ? 'Checking…' : 'Apply'}
          </button>
        </form>
      </div>
    </div>
  )
}

function CityRoute({ forcedCity, onOpenLocation }) {
  const { citySlug } = useParams()
  const { areas, city, setCity } = useStore()
  const target = forcedCity || citySlug
  const cityRef = useRef(city)
  cityRef.current = city

  useEffect(() => {
    if (!target) return
    const match = areas.find(c => c.toLowerCase() === target.toLowerCase())
    if (match && match !== cityRef.current) setCity(match)
  }, [target, areas, setCity])

  return <Home onOpenLocation={onOpenLocation} />
}

function Header({ onOpenAuth, onOpenBag, onOpenLocation }) {
  const { city, locality, cart, user } = useStore()
  const [q, setQ] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const nav = useNavigate()
  const bagCount = Object.values(cart).reduce((s, c) => s + c.qty, 0)

  const submit = e => {
    e.preventDefault()
    nav(`/catalog?q=${encodeURIComponent(q)}`)
    setMenuOpen(false)
  }

  return (
    <>
      <div className="top-strip">
        <div className="container top-strip__row">
          <span>Serving {city} ({locality}) · Digital KYC in minutes · 48h Maintenance SLA</span>
          <span className="top-strip__secondary">Free intra &amp; inter-city relocation · 100% refundable deposit</span>
        </div>
      </div>

      <header className="site-header">
        <div className="container header-row">
          <NavLink to="/" className="brand">
            <span className="brand-mark">R</span>
            <span>Rent<b>Ease</b></span>
          </NavLink>

          <button className="city-select-pill" onClick={onOpenLocation} title={`${city} (${locality}) — Change city & locality`}>
            <span>📍</span>
            <span className="city-select-pill__text">{city} · {locality}</span>
            <span style={{ opacity: .65 }}>▾</span>
          </button>

          <form className="header-search" onSubmit={submit}>
            <span className="ico">🔍</span>
            <input placeholder={`Search sofas, beds, ACs, purifiers in ${city}…`} value={q} onChange={e => setQ(e.target.value)} />
          </form>

          <nav className="main-nav">
            <NavLink to="/catalog">Catalog</NavLink>
            <NavLink to="/rentals">My Rentals</NavLink>
            <NavLink to="/support">Support</NavLink>
            <NavLink to="/admin">Admin</NavLink>
          </nav>

          <div className="header-actions">
            <button className="bag-btn" onClick={onOpenBag} aria-label="Open rental bag">
              🛍️
              {bagCount > 0 && <span className="badge-num">{bagCount}</span>}
            </button>
            <button className="auth-pill" onClick={onOpenAuth}>
              {user ? `${user.name.split(' ')[0]} (${user.role})` : 'Sign In / Join'}
            </button>
            <button className="menu-btn" onClick={() => setMenuOpen(v => !v)} aria-label="Toggle menu">
              {menuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="mobile-drawer">
            <div style={{ display: 'grid', gap: 6 }}>
              <button className="btn sm ghost" style={{ justifyContent: 'flex-start' }} onClick={() => { setMenuOpen(false); onOpenLocation() }}>
                📍 {city} · {locality}
              </button>
              <NavLink to="/catalog" onClick={() => setMenuOpen(false)}>Catalog</NavLink>
              <NavLink to="/rentals" onClick={() => setMenuOpen(false)}>My Rentals</NavLink>
              <NavLink to="/support" onClick={() => setMenuOpen(false)}>Support</NavLink>
              <NavLink to="/admin" onClick={() => setMenuOpen(false)}>Admin Console</NavLink>
              <button className="btn primary sm" onClick={() => { setMenuOpen(false); onOpenAuth() }}>
                {user ? `Account: ${user.name}` : 'Sign In / Join'}
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  )
}

function Footer() {
  const { areas } = useStore()
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <h4>RentEase Platform</h4>
            <p style={{ fontSize: '.8rem', color: '#94a3b8' }}>
              Monthly furniture &amp; appliance rentals across Delhi NCR, Bengaluru, Mumbai &amp; Pune.
            </p>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              <li><Link to="/catalog?cat=Furniture">Furniture on Rent</Link></li>
              <li><Link to="/catalog?cat=Appliances">Appliances &amp; ACs</Link></li>
              <li><Link to="/delhi">Delhi NCR Storefront</Link></li>
            </ul>
          </div>
          <div>
            <h4>Customer Care</h4>
            <ul>
              <li><Link to="/rentals">Active Rentals &amp; Swaps</Link></li>
              <li><Link to="/support">48h Maintenance Support</Link></li>
              <li><Link to="/admin">Operations Console</Link></li>
            </ul>
          </div>
          <div>
            <h4>Serving Cities ({areas.length})</h4>
            <ul>
              {areas.map(c => <li key={c}><Link to={`/${c.toLowerCase()}`}>{c}</Link></li>)}
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 RentEase Platform · Separated Express + React Architecture</span>
          <span>Digital KYC · RentCare Shield · Free Relocation · 48h SLA</span>
        </div>
      </div>
    </footer>
  )
}

function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Mobile navigation">
      <NavLink to="/" end><span>🏠</span><small>Home</small></NavLink>
      <NavLink to="/catalog"><span>🛋️</span><small>Catalog</small></NavLink>
      <NavLink to="/rentals"><span>📦</span><small>Rentals</small></NavLink>
      <NavLink to="/support"><span>🛠️</span><small>Support</small></NavLink>
      <NavLink to="/admin"><span>📊</span><small>Admin</small></NavLink>
    </nav>
  )
}

function Shell() {
  const [authOpen, setAuthOpen] = useState(false)
  const [bagOpen, setBagOpen] = useState(false)
  const [locOpen, setLocOpen] = useState(false)

  return (
    <>
      <Header
        onOpenAuth={() => setAuthOpen(true)}
        onOpenBag={() => setBagOpen(true)}
        onOpenLocation={() => setLocOpen(true)}
      />
      <main className="main-wrap">
        <Routes>
          <Route path="/" element={<Home onOpenLocation={() => setLocOpen(true)} />} />
          <Route path="/delhi" element={<CityRoute forcedCity="Delhi" onOpenLocation={() => setLocOpen(true)} />} />
          <Route path="/city/:citySlug" element={<CityRoute onOpenLocation={() => setLocOpen(true)} />} />
          <Route path="/:citySlug" element={<CityRoute onOpenLocation={() => setLocOpen(true)} />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/product/:slug" element={<ProductPage />} />
          <Route path="/checkout" element={<Checkout onRequireAuth={() => setAuthOpen(true)} />} />
          <Route path="/rentals" element={<MyRentals onRequireAuth={() => setAuthOpen(true)} />} />
          <Route path="/support" element={<Support onRequireAuth={() => setAuthOpen(true)} />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>
      <Footer />
      <BottomNav />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <CartDrawer open={bagOpen} onClose={() => setBagOpen(false)} />
      <LocalityModal open={locOpen} onClose={() => setLocOpen(false)} />
    </>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </StoreProvider>
  )
}
