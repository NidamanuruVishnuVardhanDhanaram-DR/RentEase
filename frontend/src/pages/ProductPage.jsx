import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useStore, fmt, tenurePrice, imgFallback } from '../store'
import { useToast } from '../components/Toast.jsx'

export default function ProductPage() {
  const { slug } = useParams()
  const { products, wishlist, toggleWishlist, addToCart } = useStore()
  const nav = useNavigate()
  const toast = useToast()

  const p = products.find(x => x.slug === slug)
  const [tenure, setTenure] = useState(12)

  useEffect(() => {
    if (p) {
      setTenure(p.tenures.includes(12) ? 12 : p.tenures[p.tenures.length - 1])
    }
  }, [p?.id])

  if (!p) {
    return (
      <div className="container page-head">
        <h1>Product not found</h1>
        <p className="sub">It may have been removed. <Link to="/catalog" style={{ color: 'var(--primary)', fontWeight: 700 }}>Return to catalog →</Link></p>
      </div>
    )
  }

  const rent = tenurePrice(p.rent, tenure)
  const out = (p.stock ?? 0) <= 0
  const saved = wishlist.includes(p.id)

  const rentItem = goCheckout => {
    if (out) { toast('Out of stock'); return }
    addToCart(p.id, tenure)
    toast(`${p.name} added (${tenure}-mo plan)`)
    if (goCheckout) nav('/checkout')
  }

  const related = products.filter(x => x.category === p.category && x.id !== p.id).slice(0, 4)

  return (
    <div className="container page-head">
      <p style={{ fontSize: '.8rem', color: 'var(--muted)', marginBottom: 14 }}>
        <Link to="/">Home</Link> / <Link to={`/catalog?cat=${p.category}`}>{p.category}</Link> / <b style={{ color: 'var(--ink)' }}>{p.name}</b>
      </p>

      <div className="grid-2" style={{ marginBottom: 40, alignItems: 'start' }}>
        <div className="pcard">
          <div className="pcard__img" style={{ aspectRatio: '4/3' }}>
            <img src={p.img} alt={p.name} onError={imgFallback(p.sub, p.category)} />
            <span className="pcard__cat">{p.badge || p.sub}</span>
            <button
              className="wish-btn"
              aria-label="Save item"
              onClick={() => { toggleWishlist(p.id); toast(saved ? 'Removed from saved' : 'Saved to wishlist') }}
            >
              {saved ? '♥' : '♡'}
            </button>
            <span className={'pcard__stock' + (out ? ' out' : p.stock <= 4 ? ' low' : '')}>
              {out ? 'Out of stock' : `${p.stock} available in ${p.city} · ${p.deliveryDays || '2–4 days'}`}
            </span>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span className="pill info">{p.brand} · {p.city}</span>
            <span style={{ fontSize: '.82rem', fontWeight: 700, color: 'var(--amber)' }}>★ {p.rating} ({p.reviews} reviews)</span>
          </div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: 8 }}>{p.name}</h1>

          <div className="lbl-sm">Select rental tenure (longer plans drop monthly rent)</div>
          <div className="ten-pills" style={{ marginBottom: 16 }}>
            {p.tenures.map(t => {
              const r = tenurePrice(p.rent, t)
              return (
                <button key={t} className={'ten-pill' + (tenure === t ? ' on' : '')} onClick={() => setTenure(t)}>
                  {t} months
                  <span style={{ display: 'block', fontSize: '.82rem' }}>{fmt(r)}/mo</span>
                  {t === 12 && p.tenures.includes(3) && <span className="save">Save 10%</span>}
                  {t === 24 && <span className="save">Save 15%</span>}
                </button>
              )
            })}
          </div>

          <div style={{ background: 'var(--canvas)', borderRadius: 12, padding: 14, marginBottom: 16 }}>
            <div className="sumline"><span>Monthly rent ({tenure}-mo plan)</span><b>{fmt(rent)}/mo</b></div>
            <div className="sumline"><span>100% Refundable security deposit</span><b>{fmt(p.deposit)}</b></div>
            <div className="sumline"><span>Delivery ({p.deliveryDays || '2–4 days'}) &amp; setup</span><b style={{ color: 'var(--ok)' }}>FREE</b></div>
            <div className="sumline"><span>48h Maintenance &amp; free relocation</span><b style={{ color: 'var(--ok)' }}>Included</b></div>
            <div className="sumline total"><span>Due at checkout (1st mo + deposit)</span><span>{fmt(rent + p.deposit)}</span></div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <button className="btn primary" style={{ flex: 1 }} disabled={out} onClick={() => rentItem(true)}>
              {fmt(p.deposit)} Deposit · Rent Now
            </button>
            <button className="btn ghost" style={{ flex: 1 }} disabled={out} onClick={() => rentItem(false)}>Add to Bag</button>
          </div>

          <ul style={{ fontSize: '.84rem', color: 'var(--muted)', display: 'grid', gap: 6, marginBottom: 14 }}>
            {(p.specs || []).map((s, i) => <li key={i}>✓ {s}</li>)}
          </ul>

          <div style={{ background: 'var(--primary-soft)', border: '1px solid var(--primary-border)', borderRadius: 10, padding: '10px 12px', fontSize: '.78rem' }}>
            <b>RentEase Promise:</b> Digital KYC in minutes · Free cancellation before dispatch · Upgrade or swap items during active tenure.
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <>
          <div className="sec-head">
            <h2>Similar in {p.category}</h2>
            <Link to={`/catalog?cat=${p.category}`} className="more">View all →</Link>
          </div>
          <div className="grid-4" style={{ marginBottom: 40 }}>
            {related.map(x => (
              <Link to={`/product/${x.slug}`} key={x.id} className="pcard">
                <div className="pcard__img"><img src={x.img} alt={x.name} onError={imgFallback(x.sub, x.category)} /></div>
                <div className="pcard__body">
                  <div className="pcard__title">{x.name}</div>
                  <div className="pcard__foot">
                    <span className="price-tag"><b>{fmt(tenurePrice(x.rent, 12))}</b><small>/mo</small></span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
