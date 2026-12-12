import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore, fmt, tenurePrice, imgFallback } from '../store'
import { useToast } from '../components/Toast.jsx'

const BHK_BENCHMARKS = {
  '1 BHK': { furnishedRent: 22000, unfurnishedRent: 13500, rentEasePack: 1890 },
  '2 BHK': { furnishedRent: 34000, unfurnishedRent: 22000, rentEasePack: 3290 },
  Studio: { furnishedRent: 15500, unfurnishedRent: 9500, rentEasePack: 1190 },
}

export default function Home({ onOpenLocation }) {
  const { products, bundles, stores, areas, city, locality, wishlist, toggleWishlist, addToCart, addBundleToCart } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const [selectedPersona, setSelectedPersona] = useState('All')
  const [bhkType, setBhkType] = useState('1 BHK')
  const [customBundle, setCustomBundle] = useState(null) // { bundle, itemIds }

  const personas = ['All', ...new Set(bundles.map(b => b.persona))]
  const shownBundles = selectedPersona === 'All' ? bundles : bundles.filter(b => b.persona === selectedPersona)
  const cityProducts = products.filter(p => p.city === city)
  const popular = [...(cityProducts.length >= 4 ? cityProducts : products)].sort((a, b) => b.reviews - a.reviews).slice(0, 8)
  const localStores = stores.filter(s => s.city === city)
  const calc = BHK_BENCHMARKS[bhkType]
  const monthlySavings = calc.furnishedRent - (calc.unfurnishedRent + calc.rentEasePack)

  const handleQuickAdd = (e, p) => {
    e.preventDefault()
    if (!addToCart(p.id, 12)) {
      toast('Out of stock')
      return
    }
    toast(`${p.name} added to bag`)
  }

  return (
    <>
      {/* City-Scoped Hero */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="hero-kicker">{city} · {locality} · Delivery in 48–72 hrs</span>
            <h1>Furnish your {city} home — <em>without buying a single piece.</em></h1>
            <p>
              Built for students and working professionals in {city}. Rent furniture, appliances, ACs &amp;
              purifiers on flexible 3–24 month plans with Digital KYC, free relocation, and 48-hour maintenance.
            </p>
            <div className="hero-metrics">
              <div className="hero-metric"><b>₹249/mo</b><span>Starter plans</span></div>
              <div className="hero-metric"><b>Up to 15%</b><span>Long-tenure off</span></div>
              <div className="hero-metric"><b>48 hrs</b><span>Maintenance SLA</span></div>
              <div className="hero-metric"><b>{areas.length} Cities</b><span>Free relocation</span></div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to={`/catalog?city=${encodeURIComponent(city)}`} className="btn amber">Shop {city} Catalog</Link>
              <Link to="/catalog?cat=Appliances" className="btn outline-light">Browse Appliances</Link>
              <button className="btn outline-light" onClick={onOpenLocation}>Change Locality</button>
            </div>
          </div>

          <div className="hero-card">
            <img key={city} src="/images/sofa.jpg" alt={`${city} living room furniture`} onError={imgFallback(`${city} Living Room`, 'Furniture')} />
            <div className="hero-card__foot">
              <div>
                <div style={{ fontWeight: 700 }}>{city} 1 BHK &amp; Studio Packages</div>
                <div style={{ fontSize: '.78rem', color: '#cbd5e1' }}>100% refundable deposit · Digital KYC ready</div>
              </div>
              <button
                className="btn sm primary"
                onClick={() => {
                  const first = bundles[0]
                  if (!first) return
                  addBundleToCart(first.items, first.tenure)
                  toast(`${first.name} added to bag`)
                  nav('/checkout')
                }}
              >
                Rent Starter Kit
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Furnished vs Unfurnished Savings Calculator */}
      <section className="sec" style={{ paddingBottom: 10 }}>
        <div className="container">
          <div className="card" style={{ background: 'linear-gradient(135deg, #f0fdfa 0%, #ffffff 70%)', borderColor: 'var(--primary-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 320px' }}>
                <span className="pill ok" style={{ marginBottom: 8 }}>Monthly Savings Calculator · {city}</span>
                <h2 style={{ fontSize: '1.3rem', marginBottom: 6 }}>
                  Rent an unfurnished flat + RentEase and save {fmt(monthlySavings)}/mo
                </h2>
                <p style={{ fontSize: '.85rem', color: 'var(--muted)', marginBottom: 12 }}>
                  Avoid landlord furnished-flat markups ({fmt(monthlySavings * 12)}/year saved) with brand-new appliances and free maintenance.
                </p>
                <div className="tabs" style={{ marginBottom: 0 }}>
                  {Object.keys(BHK_BENCHMARKS).map(k => (
                    <button key={k} className={bhkType === k ? 'on' : ''} onClick={() => setBhkType(k)}>{k}</button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, flex: '1 1 320px' }}>
                <div className="kpi">
                  <div className="lbl">Furnished Flat</div>
                  <div className="num" style={{ color: 'var(--muted)', textDecoration: 'line-through', fontSize: '1.2rem' }}>{fmt(calc.furnishedRent)}</div>
                  <div style={{ fontSize: '.74rem', color: 'var(--muted)' }}>Higher landlord rent</div>
                </div>
                <div className="kpi" style={{ borderColor: 'var(--primary)' }}>
                  <div className="lbl">Unfurnished + RentEase</div>
                  <div className="num" style={{ color: 'var(--primary)', fontSize: '1.25rem' }}>{fmt(calc.unfurnishedRent + calc.rentEasePack)}</div>
                  <div className="trend">Save {fmt(monthlySavings)}/mo</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modular Room Bundles */}
      <section className="sec">
        <div className="container">
          <div className="sec-head">
            <div>
              <h2>Modular packages in {city}</h2>
              <span className="sub">Customize items inside any pack — swap or remove items before checkout</span>
            </div>
          </div>

          <div className="tabs">
            {personas.map(p => (
              <button key={p} className={selectedPersona === p ? 'on' : ''} onClick={() => setSelectedPersona(p)}>
                {p}
              </button>
            ))}
          </div>

          <div className="grid-4">
            {shownBundles.map(b => {
              const items = b.items.map(pid => products.find(p => p.id === pid)).filter(Boolean)
              const discounted = tenurePrice(b.baseRent, b.tenure)
              return (
                <div key={b.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="pill info">{b.persona}</span>
                    <span className="pill ok">{items.length} Items · −10%</span>
                  </div>
                  <div>
                    <h3 style={{ marginBottom: 4 }}>{b.name.replace(/^Delhi\b/i, city)}</h3>
                    <p style={{ fontSize: '.8rem', color: 'var(--muted)' }}>{b.desc}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {items.map(it => (
                      <Link key={it.id} to={`/product/${it.slug}`} title={it.name}>
                        <img src={it.img} alt={it.name} onError={imgFallback(it.sub, it.category)} style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border)' }} />
                      </Link>
                    ))}
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: 8, borderTop: '1px dashed var(--border)', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                    <span className="price-tag"><b>{fmt(discounted)}</b><small>/mo</small></span>
                    <small style={{ color: 'var(--muted)' }}>Deposit {fmt(b.deposit)}</small>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn primary sm"
                      style={{ flex: 1 }}
                      onClick={() => {
                        addBundleToCart(b.items, b.tenure)
                        toast(`${b.name} added to bag`)
                        nav('/checkout')
                      }}
                    >
                      Rent Pack
                    </button>
                    <button
                      className="btn ghost sm"
                      onClick={() => setCustomBundle({ bundle: b, itemIds: [...b.items] })}
                    >
                      Customize
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Popular Products in Selected City */}
      <section className="sec" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="sec-head">
            <div>
              <h2>Trending in {city}</h2>
              <span className="sub">Delivery in 2–5 days · transparent deposit &amp; stock tracking</span>
            </div>
            <Link to="/catalog" className="more">View all ({products.length}) →</Link>
          </div>

          <div className="grid-4">
            {popular.map(p => {
              const saved = wishlist.includes(p.id)
              return (
                <Link to={`/product/${p.slug}`} key={p.id} className="pcard">
                  <div className="pcard__img">
                    <img src={p.img} alt={p.name} onError={imgFallback(p.sub, p.category)} />
                    <span className="pcard__cat">{p.badge || p.category}</span>
                    <button
                      className="wish-btn"
                      aria-label="Save item"
                      onClick={e => {
                        e.preventDefault()
                        toggleWishlist(p.id)
                        toast(saved ? 'Removed from saved items' : 'Saved to wishlist')
                      }}
                    >
                      {saved ? '♥' : '♡'}
                    </button>
                    <span className={'pcard__stock' + (p.stock <= 0 ? ' out' : p.stock <= 4 ? ' low' : '')}>
                      {p.stock <= 0 ? 'Out of stock' : `${p.stock} left · ${p.deliveryDays || '2–4d'}`}
                    </span>
                  </div>
                  <div className="pcard__body">
                    <div className="pcard__title">{p.name}</div>
                    <div className="pcard__meta">{p.brand} · {p.city} · Deposit {fmt(p.deposit)}</div>
                    <div className="pcard__foot">
                      <span className="price-tag"><b>{fmt(tenurePrice(p.rent, 12))}</b><small>/mo</small></span>
                      <button className="btn sm ghost" disabled={p.stock <= 0} onClick={e => handleQuickAdd(e, p)}>
                        + Bag
                      </button>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Neighbourhood Experience Centers & Hubs */}
      {localStores.length > 0 && (
        <section className="sec" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="sec-head">
              <div>
                <h2>Neighbourhood hubs in {city}</h2>
                <span className="sub">Local dispatch centers for rapid 48–72h setup &amp; servicing</span>
              </div>
              <button className="more" onClick={onOpenLocation}>Check my locality →</button>
            </div>
            <div className="grid-3">
              {localStores.map(st => (
                <div key={st.id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <b>{st.area}</b>
                    <span className="pill ok">{st.eta}</span>
                  </div>
                  <div style={{ fontSize: '.82rem', color: 'var(--muted)' }}>{st.address}</div>
                  <div style={{ fontSize: '.74rem', color: 'var(--primary)', fontWeight: 700, marginTop: 8 }}>Open {st.timing}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* RentEase vs Purchase vs EMI Comparison Table */}
      <section className="sec" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="card">
            <h3>Why RentEase beats buying or EMI</h3>
            <div className="tblwrap">
              <table style={{ minWidth: 520 }}>
                <thead>
                  <tr><th>Feature</th><th>RentEase</th><th>Buying Outright</th><th>EMI</th></tr>
                </thead>
                <tbody>
                  <tr><td><b>No lump-sum payment</b></td><td><span className="pill ok">✓ Low refundable deposit</span></td><td>✕ Full cost upfront</td><td>✕ Down payment + interest</td></tr>
                  <tr><td><b>Free relocation</b></td><td><span className="pill ok">✓ Free across {areas.length} cities</span></td><td>✕ Expensive movers</td><td>✕ Paid by owner</td></tr>
                  <tr><td><b>48h free maintenance</b></td><td><span className="pill ok">✓ Covered</span></td><td>✕ Out-of-pocket repairs</td><td>✕ Out-of-pocket repairs</td></tr>
                  <tr><td><b>Swap / upgrade anytime</b></td><td><span className="pill ok">✓ Flexible tenure</span></td><td>✕ Locked in</td><td>✕ Locked in</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Bundle Customizer Drawer */}
      {customBundle && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget) setCustomBundle(null) }}>
          <div className="drawer">
            <button className="xbtn" onClick={() => setCustomBundle(null)}>✕</button>
            <h3 style={{ marginBottom: 4 }}>Customize {customBundle.bundle.name}</h3>
            <p style={{ fontSize: '.82rem', color: 'var(--muted)', marginBottom: 14 }}>
              Remove or swap any item in this package before adding to your bag.
            </p>
            <div style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
              {customBundle.itemIds.map((pid, idx) => {
                const p = products.find(x => x.id === pid)
                if (!p) return null
                const alternatives = products.filter(x => x.id !== pid && x.stock > 0 && x.category === p.category)
                return (
                  <div key={`${pid}-${idx}`} className="bag-item" style={{ justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img src={p.img} alt={p.name} onError={imgFallback(p.sub, p.category)} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '.85rem' }}>{p.name}</div>
                        <div style={{ fontSize: '.74rem', color: 'var(--muted)' }}>{fmt(tenurePrice(p.rent, 12))}/mo · {p.city}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {alternatives.length > 0 && (
                        <select
                          aria-label="Swap item"
                          value={pid}
                          style={{ width: 'auto', padding: '5px 8px', fontSize: '.76rem' }}
                          onChange={e => {
                            const next = [...customBundle.itemIds]
                            next[idx] = e.target.value
                            setCustomBundle({ ...customBundle, itemIds: next })
                          }}
                        >
                          <option value={pid}>Keep {p.sub}</option>
                          {alternatives.map(alt => (
                            <option key={alt.id} value={alt.id}>Swap → {alt.name}</option>
                          ))}
                        </select>
                      )}
                      {customBundle.itemIds.length > 1 && (
                        <button
                          className="btn sm danger"
                          onClick={() => {
                            const next = customBundle.itemIds.filter((_, i) => i !== idx)
                            setCustomBundle({ ...customBundle, itemIds: next })
                          }}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
            <button
              className="btn primary block"
              onClick={() => {
                addBundleToCart(customBundle.itemIds, customBundle.bundle.tenure)
                toast(`Customized ${customBundle.bundle.name} added to bag`)
                setCustomBundle(null)
                nav('/checkout')
              }}
            >
              Add {customBundle.itemIds.length} Item{customBundle.itemIds.length > 1 ? 's' : ''} to Bag
            </button>
          </div>
        </div>
      )}
    </>
  )
}
