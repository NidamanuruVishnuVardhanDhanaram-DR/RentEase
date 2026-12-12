import { useMemo, useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useStore, fmt, tenurePrice, imgFallback } from '../store'
import { useToast } from '../components/Toast.jsx'

export default function Catalog() {
  const { products, areas, wishlist, toggleWishlist, addToCart } = useStore()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [cat, setCat] = useState(params.get('cat') || '')
  const [sub, setSub] = useState(params.get('sub') || '')
  const [city, setCity] = useState(params.get('city') || '')
  const [budget, setBudget] = useState('')
  const [ten, setTen] = useState('')
  const [inStockOnly, setInStockOnly] = useState(true)
  const [savedOnly, setSavedOnly] = useState(false)
  const [sort, setSort] = useState('pop')

  useEffect(() => {
    setCat(params.get('cat') || '')
    setSub(params.get('sub') || '')
    setCity(params.get('city') || '')
    setQ(params.get('q') || '')
  }, [params])

  const subs = useMemo(() => {
    const inCat = products.filter(p => !cat || p.category === cat)
    return [...new Set(inCat.map(p => p.sub))]
  }, [products, cat])

  const counts = useMemo(() => ({
    inStock: products.filter(p => p.stock > 0).length,
    lowBudget: products.filter(p => tenurePrice(p.rent, 12) <= 500).length,
    midBudget: products.filter(p => tenurePrice(p.rent, 12) > 500 && tenurePrice(p.rent, 12) <= 1000).length,
    highBudget: products.filter(p => tenurePrice(p.rent, 12) > 1000).length,
  }), [products])

  const list = useMemo(() => {
    const ql = q.toLowerCase()
    let l = products.filter(p => {
      const mPrice = tenurePrice(p.rent, 12)
      const budgetMatch =
        !budget ||
        (budget === 'lo' && mPrice <= 500) ||
        (budget === 'mid' && mPrice > 500 && mPrice <= 1000) ||
        (budget === 'hi' && mPrice > 1000)
      return (
        (!cat || p.category === cat) &&
        (!sub || p.sub === sub) &&
        (!city || p.city === city) &&
        (!ten || p.tenures.includes(Number(ten))) &&
        (!inStockOnly || p.stock > 0) &&
        (!savedOnly || wishlist.includes(p.id)) &&
        budgetMatch &&
        (!ql || `${p.name} ${p.brand} ${p.sub} ${p.category} ${p.city}`.toLowerCase().includes(ql))
      )
    })
    if (sort === 'lo') l = [...l].sort((a, b) => a.rent - b.rent)
    if (sort === 'hi') l = [...l].sort((a, b) => b.rent - a.rent)
    if (sort === 'rt') l = [...l].sort((a, b) => b.rating - a.rating)
    if (sort === 'pop') l = [...l].sort((a, b) => b.reviews - a.reviews)
    return l
  }, [products, cat, sub, city, ten, budget, inStockOnly, savedOnly, wishlist, q, sort])

  const quickAdd = (e, p) => {
    e.preventDefault()
    if (!addToCart(p.id, p.tenures.includes(12) ? 12 : p.tenures[0])) {
      toast('Out of stock')
      return
    }
    toast(`${p.name} added to bag`)
  }

  return (
    <div className="container page-head">
      <h1>Rental catalog</h1>
      <p className="sub">
        {list.length} item{list.length === 1 ? '' : 's'} shown{cat ? ` in ${cat}` : ''}{city ? ` · ${city}` : ''} — live stock &amp; 2–5 day delivery SLA.
      </p>

      <div className="filters">
        <select value={cat} onChange={e => { setCat(e.target.value); setSub(''); setParams(e.target.value ? { cat: e.target.value } : {}) }}>
          <option value="">All categories</option>
          <option value="Furniture">Furniture</option>
          <option value="Appliances">Appliances</option>
        </select>
        <select value={sub} onChange={e => setSub(e.target.value)}>
          <option value="">All subcategories</option>
          {subs.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={city} onChange={e => setCity(e.target.value)}>
          <option value="">All cities</option>
          {areas.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={budget} onChange={e => setBudget(e.target.value)}>
          <option value="">Any budget</option>
          <option value="lo">₹0 – ₹500/mo ({counts.lowBudget})</option>
          <option value="mid">₹501 – ₹1,000/mo ({counts.midBudget})</option>
          <option value="hi">₹1,001+/mo ({counts.highBudget})</option>
        </select>
        <select value={ten} onChange={e => setTen(e.target.value)}>
          <option value="">Any tenure</option>
          <option value="3">3 months</option>
          <option value="6">6 months</option>
          <option value="12">12 months</option>
          <option value="24">24 months</option>
        </select>
        <input className="search" placeholder="Search furniture or appliances…" value={q} onChange={e => setQ(e.target.value)} />
        <select value={sort} onChange={e => setSort(e.target.value)}>
          <option value="pop">Sort: Popular</option>
          <option value="lo">Rent: Low → High</option>
          <option value="hi">Rent: High → Low</option>
          <option value="rt">Top Rated</option>
        </select>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        <button className={'btn sm ' + (inStockOnly ? 'primary' : 'ghost')} onClick={() => setInStockOnly(v => !v)}>
          In Stock ({counts.inStock})
        </button>
        <button className={'btn sm ' + (savedOnly ? 'amber' : 'ghost')} onClick={() => setSavedOnly(v => !v)}>
          ♥ Saved ({wishlist.length})
        </button>
      </div>

      {list.length === 0 ? (
        <div className="empty card">
          <div className="big">🔎</div>
          <p>No items match your current filters.</p>
          <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => { setCat(''); setSub(''); setCity(''); setBudget(''); setTen(''); setQ(''); setSavedOnly(false); setInStockOnly(true); setParams({}) }}>
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid-4" style={{ marginBottom: 40 }}>
          {list.map(p => {
            const saved = wishlist.includes(p.id)
            return (
              <Link to={`/product/${p.slug}`} key={p.id} className="pcard">
                <div className="pcard__img">
                  <img src={p.img} alt={p.name} onError={imgFallback(p.sub, p.category)} />
                  <span className="pcard__cat">{p.badge || p.sub}</span>
                  <button
                    className="wish-btn"
                    aria-label="Save item"
                    onClick={e => {
                      e.preventDefault()
                      toggleWishlist(p.id)
                      toast(saved ? 'Removed from saved' : 'Saved to wishlist')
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
                  <div style={{ fontSize: '.76rem', color: 'var(--amber)', fontWeight: 700 }}>
                    ★ {p.rating} <span style={{ color: 'var(--muted)', fontWeight: 500 }}>({p.reviews})</span>
                  </div>
                  <div className="pcard__foot">
                    <span className="price-tag"><b>{fmt(tenurePrice(p.rent, 12))}</b><small>/mo</small></span>
                    <button className="btn sm ghost" disabled={p.stock <= 0} onClick={e => quickAdd(e, p)}>+ Bag</button>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
