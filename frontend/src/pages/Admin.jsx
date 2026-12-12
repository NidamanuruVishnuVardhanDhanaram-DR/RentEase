import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useStore, fmt } from '../store'
import { api, apiUrl, getToken } from '../api'
import { useToast } from '../components/Toast.jsx'

function ProdForm({ prod, areas, onDone, onClose }) {
  const toast = useToast()
  const [name, setName] = useState(prod?.name || '')
  const [brand, setBrand] = useState(prod?.brand || 'RentEase Partner')
  const [category, setCategory] = useState(prod?.category || 'Furniture')
  const [sub, setSub] = useState(prod?.sub || '')
  const [rent, setRent] = useState(prod?.rent || '')
  const [deposit, setDeposit] = useState(prod?.deposit || '')
  const [stock, setStock] = useState(prod?.stock ?? 6)
  const [city, setCity] = useState(prod?.city || areas[0] || 'Bengaluru')
  const [tenures, setTenures] = useState(prod?.tenures || [3, 6, 12])
  const [img, setImg] = useState(prod?.img || '/images/sofa.jpg')

  const save = async () => {
    if (!name.trim()) { toast('Name required'); return }
    if (!rent || Number(rent) <= 0) { toast('Monthly rent must be positive'); return }
    if (!tenures.length) { toast('Pick at least one tenure'); return }
    try {
      const payload = {
        name: name.trim(),
        brand: brand.trim(),
        category,
        sub: sub.trim() || 'General',
        rent: Number(rent),
        deposit: Number(deposit) || 0,
        stock: Math.max(0, Number(stock) || 0),
        city,
        tenures,
        img,
      }
      if (prod?.id) {
        await api(`/api/products/${prod.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
        toast('Product updated')
      } else {
        await api('/api/products', { method: 'POST', body: JSON.stringify(payload) })
        toast('Product added')
      }
      onDone()
      onClose()
    } catch (err) {
      toast(err.message)
    }
  }

  return (
    <div className="overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="drawer">
        <button className="xbtn" onClick={onClose}>✕</button>
        <h3 style={{ marginBottom: 12 }}>{prod ? `Edit ${prod.name}` : 'Add New Product'}</h3>
        <div className="formrow">
          <div><label className="f">Product Name</label><input value={name} onChange={e => setName(e.target.value)} /></div>
          <div><label className="f">Brand</label><input value={brand} onChange={e => setBrand(e.target.value)} /></div>
          <div>
            <label className="f">Category</label>
            <select value={category} onChange={e => setCategory(e.target.value)}>
              <option value="Furniture">Furniture</option>
              <option value="Appliances">Appliances</option>
            </select>
          </div>
          <div><label className="f">Subcategory</label><input value={sub} placeholder="Sofas, Beds, TVs…" onChange={e => setSub(e.target.value)} /></div>
          <div>
            <label className="f">City</label>
            <select value={city} onChange={e => setCity(e.target.value)}>
              {areas.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div><label className="f">Stock Units</label><input type="number" min="0" value={stock} onChange={e => setStock(+e.target.value)} /></div>
          <div><label className="f">Monthly Rent (₹)</label><input type="number" value={rent} onChange={e => setRent(+e.target.value)} /></div>
          <div><label className="f">Security Deposit (₹)</label><input type="number" value={deposit} onChange={e => setDeposit(+e.target.value)} /></div>
          <div className="full">
            <label className="f">Tenure Options</label>
            <div className="ten-pills">
              {[3, 6, 12, 24].map(t => (
                <button key={t} type="button" className={'ten-pill' + (tenures.includes(t) ? ' on' : '')}
                  onClick={() => setTenures(tenures.includes(t) ? tenures.filter(x => x !== t) : [...tenures, t])}>
                  {t} months
                </button>
              ))}
            </div>
          </div>
          <div className="full">
            <label className="f">Image Asset</label>
            <select value={img} onChange={e => setImg(e.target.value)}>
              {['sofa', 'bed', 'studytable', 'dining', 'wardrobe', 'chair', 'fridge', 'washing', 'tv', 'ac', 'microwave', 'purifier'].map(n => (
                <option key={n} value={`/images/${n}.jpg`}>{n}.jpg</option>
              ))}
            </select>
          </div>
        </div>
        <button className="btn primary block" style={{ marginTop: 16 }} onClick={save}>Save to Inventory</button>
      </div>
    </div>
  )
}

function ReturnInspectDrawer({ ret, orders, onDone, onClose }) {
  const toast = useToast()
  const order = orders.find(o => o.id === ret.orderId)
  const [condition, setCondition] = useState('Good')
  const [damage, setDamage] = useState('None')
  const [deduction, setDeduction] = useState(0)
  const [claim, setClaim] = useState('')

  const settle = async () => {
    try {
      await api(`/api/returns/${ret.id}/inspect`, {
        method: 'PATCH',
        body: JSON.stringify({ condition, damage, deduction, claim }),
      })
      toast(`${ret.id} settled & inventory restored`)
      onDone()
      onClose()
    } catch (err) {
      toast(err.message)
    }
  }

  return (
    <div className="overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="drawer" style={{ maxWidth: 460 }}>
        <button className="xbtn" onClick={onClose}>✕</button>
        <h3 style={{ marginBottom: 6 }}>Inspect Return — {ret.id}</h3>
        <p style={{ fontSize: '.82rem', color: 'var(--muted)', marginBottom: 14 }}>
          Order {ret.orderId} · Deposit Held: {fmt(order?.deposit || 0)}
        </p>
        <div style={{ display: 'grid', gap: 10 }}>
          <div>
            <label className="f">Condition</label>
            <select value={condition} onChange={e => setCondition(e.target.value)}>
              <option>Good</option>
              <option>Minor wear</option>
              <option>Damaged</option>
            </select>
          </div>
          <div>
            <label className="f">Damage / Dispute Notes</label>
            <input value={damage} onChange={e => setDamage(e.target.value)} />
          </div>
          <div className="formrow">
            <div>
              <label className="f">Deposit Deduction (₹)</label>
              <input type="number" min="0" max={order?.deposit || 10000} value={deduction} onChange={e => setDeduction(+e.target.value)} />
            </div>
            <div>
              <label className="f">Claim Reference</label>
              <input value={claim} onChange={e => setClaim(e.target.value)} placeholder="e.g. CLM-0092" />
            </div>
          </div>
        </div>
        <button className="btn primary block" style={{ marginTop: 16 }} onClick={settle}>Complete Inspection &amp; Refund</button>
      </div>
    </div>
  )
}

function VendorForm({ vendor, areas, onDone, onClose }) {
  const toast = useToast()
  const [name, setName] = useState(vendor?.name || '')
  const [skillType, setSkillType] = useState(vendor?.skillType || 'Appliance Repair & AMC')
  const [services, setServices] = useState(vendor?.services || '')
  const [productList, setProductList] = useState(vendor?.productList || '')
  const [pricing, setPricing] = useState(vendor?.pricing || '')
  const [city, setCity] = useState(vendor?.city || areas[0] || 'Bengaluru')

  const save = async () => {
    if (!name.trim()) { toast('Vendor name required'); return }
    try {
      const body = { name, skillType, services, productList, pricing, city }
      if (vendor?.id) {
        await api(`/api/vendors/${vendor.id}`, { method: 'PATCH', body: JSON.stringify(body) })
        toast('Vendor updated')
      } else {
        await api('/api/vendors', { method: 'POST', body: JSON.stringify(body) })
        toast('Vendor added')
      }
      onDone()
      onClose()
    } catch (err) {
      toast(err.message)
    }
  }

  return (
    <div className="overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="drawer" style={{ maxWidth: 480 }}>
        <button className="xbtn" onClick={onClose}>✕</button>
        <h3 style={{ marginBottom: 12 }}>{vendor ? 'Edit Service Partner' : 'Add Service Partner'}</h3>
        <div className="formrow">
          <div><label className="f">Name</label><input value={name} onChange={e => setName(e.target.value)} /></div>
          <div><label className="f">Skill Type</label><input value={skillType} onChange={e => setSkillType(e.target.value)} /></div>
          <div className="full"><label className="f">Services Offered</label><input value={services} onChange={e => setServices(e.target.value)} /></div>
          <div><label className="f">Product List</label><input value={productList} onChange={e => setProductList(e.target.value)} /></div>
          <div><label className="f">Pricing</label><input value={pricing} onChange={e => setPricing(e.target.value)} /></div>
          <div className="full">
            <label className="f">City</label>
            <select value={city} onChange={e => setCity(e.target.value)}>
              <option>All cities</option>
              {areas.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <button className="btn primary block" style={{ marginTop: 16 }} onClick={save}>Save Partner</button>
      </div>
    </div>
  )
}

const TABS = [
  ['dash', 'Dashboard'],
  ['inv', 'Inventory'],
  ['orders', 'Orders'],
  ['maint', 'Maintenance'],
  ['returns', 'Returns & Claims'],
  ['users', 'Users'],
  ['vendors', 'Vendors'],
  ['areas', 'Service Areas'],
]

export default function Admin() {
  const { user, login, products, areas, orders, maint, returns, refreshBootstrap } = useStore()
  const toast = useToast()
  const [tab, setTab] = useState('dash')
  const [analytics, setAnalytics] = useState(null)
  const [users, setUsers] = useState([])
  const [vendors, setVendors] = useState([])
  const [prodModal, setProdModal] = useState(null)
  const [inspectModal, setInspectModal] = useState(null)
  const [vendorModal, setVendorModal] = useState(null)
  const [newCity, setNewCity] = useState('')

  const loadAdminData = useCallback(async () => {
    if (!user || user.role !== 'Admin') return
    try {
      const [aRes, uRes, vRes] = await Promise.all([
        api('/api/analytics'),
        api('/api/users'),
        api('/api/vendors'),
      ])
      setAnalytics(aRes)
      setUsers(uRes.users || [])
      setVendors(vRes.vendors || [])
    } catch (err) {
      toast(err.message)
    }
  }, [user, toast])

  useEffect(() => {
    loadAdminData()
  }, [loadAdminData])

  const reloadAll = async () => {
    await refreshBootstrap()
    await loadAdminData()
  }

  if (!user || user.role !== 'Admin') {
    return (
      <div className="container page-head">
        <h1>Admin &amp; Operations Console</h1>
        <div className="empty card">
          <div className="big">🛡️</div>
          <p>Admin role authentication is enforced by the Express REST API.</p>
          <p style={{ fontSize: '.82rem', marginTop: 6 }}>
            Sign in with <code>admin@rentease.demo</code> / <code>demo1234</code> or click below:
          </p>
          <button
            className="btn primary"
            style={{ marginTop: 14 }}
            onClick={async () => {
              try {
                await login('admin@rentease.demo', 'demo1234')
                toast('Signed in as Aarav Mehta (Admin)')
              } catch (err) {
                toast(err.message)
              }
            }}
          >
            Sign In as Admin Demo
          </button>
        </div>
      </div>
    )
  }

  const downloadExport = async (type, format) => {
    try {
      const token = getToken()
      const res = await fetch(apiUrl(`/api/analytics/export?type=${type}&format=${format}`), {
        headers: { Authorization: `Bearer ${token}` },
      })
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `rentease-${type}.${format}`
      a.click()
      URL.revokeObjectURL(url)
      toast(`Downloaded ${type} report (${format.toUpperCase()})`)
    } catch (err) {
      toast(err.message)
    }
  }

  const kpis = analytics?.kpis
  const share = analytics?.categoryShare || { furniture: 58, appliances: 42 }
  const trend = analytics?.trend || []
  const userName = uid => users.find(u => u.id === uid)?.name || uid

  return (
    <div className="container page-head" style={{ paddingBottom: 40 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h1>Admin &amp; Operations Console</h1>
          <p className="sub">Live Express REST API backend · inventory, orders, maintenance SLA, claims &amp; multi-city KPIs</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn sm danger"
            onClick={async () => {
              await api('/api/admin/reset', { method: 'POST' })
              await reloadAll()
              toast('Database reset to seed state')
            }}
          >
            Reset Demo DB
          </button>
          <Link to="/" className="btn sm ghost">← Storefront</Link>
        </div>
      </div>

      <div className="tabs">
        {TABS.map(([k, label]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      {tab === 'dash' && kpis && (
        <>
          <div className="kpis">
            <div className="kpi"><div className="num">{kpis.activeRentals}</div><div className="lbl">Active Rentals (Live)</div><div className="trend">{kpis.platformTotalRentals} platform total</div></div>
            <div className="kpi"><div className="num">{fmt(kpis.liveMrr)}</div><div className="lbl">Live MRR (₹/mo)</div><div className="trend">{fmt(kpis.platformMrr)} total</div></div>
            <div className="kpi"><div className="num">{kpis.utilization}%</div><div className="lbl">Product Utilization</div><div className="trend">{kpis.totalStock} units available</div></div>
            <div className="kpi"><div className="num">{kpis.retention}%</div><div className="lbl">Customer Retention</div><div className="trend">{kpis.activeUsers}/{kpis.totalUsers} active users</div></div>
            <div className="kpi"><div className="num">{kpis.avgSlaHours}h</div><div className="lbl">Avg. Resolution SLA</div><div className="trend">{kpis.resolvedTickets}/{kpis.totalTickets} resolved</div></div>
          </div>

          <div className="grid-2" style={{ marginBottom: 16 }}>
            <div className="card">
              <h3>Active Rentals Trend (H2 2026)</h3>
              <div className="chart">
                {trend.map(d => (
                  <div className="bar" key={d.m} title={`${d.m}: ${d.rentals} rentals · ₹${d.mrr}k MRR`}>
                    <i style={{ height: `${Math.round((d.rentals / 210) * 100)}%` }} />
                    <em>{d.m}</em>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <h3>Revenue Share by Category</h3>
              <div className="donut-wrap">
                <div className="donut" style={{ background: `conic-gradient(var(--primary) 0 ${share.furniture}%, var(--amber) ${share.furniture}% 100%)` }} />
                <ul className="legend">
                  <li><i style={{ background: 'var(--primary)' }} />Furniture — {share.furniture}%</li>
                  <li><i style={{ background: 'var(--amber)' }} />Appliances — {share.appliances}%</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="card">
            <h3>Reports &amp; Analytics Export</h3>
            <div className="tblwrap">
              <table>
                <thead><tr><th>Report</th><th>Coverage</th><th>Frequency</th><th>Export</th></tr></thead>
                <tbody>
                  {[
                    ['utilization', 'City Utilization', areas.join(' / '), 'Daily'],
                    ['claims', 'Returns & Damage Claims', `${returns.length} records`, 'Weekly'],
                    ['mrr', 'MRR & Order Ledger', `${orders.length} orders`, 'Monthly'],
                    ['vendors', 'Vendor SLA Scorecard', `${vendors.length} partners`, 'Monthly'],
                  ].map(([key, name, cov, freq]) => (
                    <tr key={key}>
                      <td><b>{name}</b></td>
                      <td>{cov}</td>
                      <td>{freq}</td>
                      <td>
                        <button className="btn sm ghost" onClick={() => downloadExport(key, 'csv')}>CSV</button>{' '}
                        <button className="btn sm ghost" onClick={() => downloadExport(key, 'json')}>JSON</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'inv' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0 }}>Product Inventory ({products.length})</h3>
            <button className="btn primary sm" onClick={() => setProdModal('new')}>+ Add Product</button>
          </div>
          <div className="tblwrap">
            <table>
              <thead><tr><th>ID</th><th>Product</th><th>Category</th><th>Rent/mo</th><th>Deposit</th><th>Tenures</th><th>Stock</th><th>City</th><th></th></tr></thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <img src={p.img} alt="" onError={imgFallback(p.sub, p.category)} style={{ width: 34, height: 34, borderRadius: 6, objectFit: 'cover' }} />{p.name}
                    </td>
                    <td>{p.category} / {p.sub}</td>
                    <td>{fmt(p.rent)}</td>
                    <td>{fmt(p.deposit)}</td>
                    <td>{p.tenures.join('/')}-mo</td>
                    <td><span className={'pill ' + (p.stock <= 0 ? 'bad' : p.stock <= 4 ? 'warn' : 'ok')}>{p.stock} units</span></td>
                    <td>{p.city}</td>
                    <td>
                      <button className="btn sm ghost" onClick={() => setProdModal(p)}>Edit</button>{' '}
                      <button className="btn sm danger" onClick={async () => {
                        await api(`/api/products/${p.id}`, { method: 'DELETE' })
                        await reloadAll()
                        toast('Product deleted')
                      }}>Del</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="card">
          <h3>Orders &amp; Delivery Schedules ({orders.length})</h3>
          <div className="tblwrap">
            <table>
              <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Plan</th><th>Monthly</th><th>Status</th><th>Delivery</th><th></th></tr></thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id}>
                    <td><b>{o.id}</b></td>
                    <td>{userName(o.userId)}</td>
                    <td style={{ whiteSpace: 'normal' }}>{o.items.map(i => products.find(p => p.id === i.pid)?.name || i.pid).join(', ')}</td>
                    <td>{o.tenure || o.items[0]?.tenure}-mo</td>
                    <td>{fmt(o.monthly)}</td>
                    <td><span className={'pill ' + (o.status === 'Active' ? 'ok' : o.status === 'Return scheduled' ? 'warn' : 'mut')}>{o.status}</span></td>
                    <td>
                      <div>{o.deliveryDate} ({o.deliverySlot})</div>
                      <span className="pill info">{o.deliveryStatus || 'Scheduled'}</span>
                    </td>
                    <td>
                      {o.status === 'Active' && o.deliveryStatus !== 'Delivered' && (
                        <button className="btn sm ghost" onClick={async () => {
                          await api(`/api/orders/${o.id}/delivery`, { method: 'PATCH' })
                          await reloadAll()
                          toast(`${o.id} delivery advanced`)
                        }}>Advance Delivery</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'maint' && (
        <div className="card">
          <h3>Maintenance Tickets ({maint.length})</h3>
          <div className="tblwrap">
            <table>
              <thead><tr><th>ID</th><th>Order</th><th>Customer</th><th>Product</th><th>Issue</th><th>Vendor</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {maint.map(m => (
                  <tr key={m.id}>
                    <td><b>{m.id}</b></td>
                    <td>{m.orderId}</td>
                    <td>{userName(m.userId)}</td>
                    <td>{products.find(p => p.id === m.productId)?.name || m.productId}</td>
                    <td style={{ whiteSpace: 'normal' }}>[{m.category}] {m.issue}</td>
                    <td>
                      <select
                        value={m.vendor}
                        style={{ padding: '4px 8px', width: 'auto', fontSize: '.78rem' }}
                        onChange={async e => {
                          await api(`/api/maintenance/${m.id}`, { method: 'PATCH', body: JSON.stringify({ vendor: e.target.value }) })
                          await reloadAll()
                          toast(`${m.id} assigned to ${e.target.value}`)
                        }}
                      >
                        {vendors.map(v => <option key={v.id} value={v.name}>{v.name}</option>)}
                      </select>
                    </td>
                    <td><span className={'pill ' + (m.status === 'Resolved' ? 'ok' : m.status === 'In Progress' ? 'warn' : 'bad')}>{m.status}</span></td>
                    <td>
                      {m.status !== 'Resolved' && (
                        <button className="btn sm ghost" onClick={async () => {
                          await api(`/api/maintenance/${m.id}`, { method: 'PATCH', body: JSON.stringify({ advance: true }) })
                          await reloadAll()
                          toast(`${m.id} status advanced`)
                        }}>Advance</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'returns' && (
        <div className="card">
          <h3>Returns, Disputes &amp; Damage Claims ({returns.length})</h3>
          <div className="tblwrap">
            <table>
              <thead><tr><th>ID</th><th>Order</th><th>Products</th><th>Pickup</th><th>Condition</th><th>Damage</th><th>Deposit Action</th><th>Claim</th><th></th></tr></thead>
              <tbody>
                {returns.map(r => (
                  <tr key={r.id}>
                    <td><b>{r.id}</b></td>
                    <td>{r.orderId}</td>
                    <td style={{ whiteSpace: 'normal' }}>{r.productIds.map(pid => products.find(p => p.id === pid)?.name || pid).join(', ')}</td>
                    <td>{r.pickup}</td>
                    <td><span className={'pill ' + (r.status === 'Completed' ? 'ok' : 'warn')}>{r.condition}</span></td>
                    <td style={{ whiteSpace: 'normal' }}>{r.damage}</td>
                    <td style={{ whiteSpace: 'normal' }}>{r.depositAction}</td>
                    <td>{r.claim}</td>
                    <td>
                      {r.status !== 'Completed' && (
                        <button className="btn sm primary" onClick={() => setInspectModal(r)}>Inspect &amp; Settle</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="card">
          <h3>Registered Users ({users.length})</h3>
          <div className="tblwrap">
            <table>
              <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>City</th><th>Status</th><th>Orders</th><th>MRR</th><th></th></tr></thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td><b>{u.name}</b></td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                    <td>{u.city}</td>
                    <td><span className={'pill ' + (u.status === 'Active' ? 'ok' : 'warn')}>{u.status}</span></td>
                    <td>{u.orders}</td>
                    <td>{fmt(u.mrr)}</td>
                    <td>
                      {u.role !== 'Admin' && (
                        <button className="btn sm ghost" onClick={async () => {
                          await api(`/api/users/${u.id}/status`, { method: 'PATCH' })
                          await reloadAll()
                          toast(`Toggled ${u.name} status`)
                        }}>{u.status === 'Active' ? 'Pause' : 'Activate'}</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'vendors' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0 }}>Service Partners &amp; Vendors ({vendors.length})</h3>
            <button className="btn primary sm" onClick={() => setVendorModal('new')}>+ Add Partner</button>
          </div>
          <div className="tblwrap">
            <table>
              <thead><tr><th>Name</th><th>Skill Type</th><th>Services Offered</th><th>Product List</th><th>Pricing</th><th>City</th><th>Rating</th><th></th></tr></thead>
              <tbody>
                {vendors.map(v => (
                  <tr key={v.id}>
                    <td><b>{v.name}</b></td>
                    <td>{v.skillType}</td>
                    <td style={{ whiteSpace: 'normal' }}>{v.services}</td>
                    <td style={{ whiteSpace: 'normal' }}>{v.productList}</td>
                    <td>{v.pricing}</td>
                    <td>{v.city}</td>
                    <td>★ {v.rating}</td>
                    <td><button className="btn sm ghost" onClick={() => setVendorModal(v)}>Edit</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'areas' && (
        <div className="card">
          <h3>Service Areas ({areas.length} Cities)</h3>
          <div className="tblwrap">
            <table>
              <thead><tr><th>City</th><th>Status</th><th>Active SKUs</th><th></th></tr></thead>
              <tbody>
                {areas.map(c => (
                  <tr key={c}>
                    <td><b>{c}</b></td>
                    <td><span className="pill ok">Live</span></td>
                    <td>{products.filter(p => p.city === c).length}</td>
                    <td>
                      <button
                        className="btn sm danger"
                        onClick={async () => {
                          try {
                            await api(`/api/areas/${encodeURIComponent(c)}`, { method: 'DELETE' })
                            await reloadAll()
                            toast(`${c} removed`)
                          } catch (err) {
                            toast(err.message)
                          }
                        }}
                      >Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form
            onSubmit={async e => {
              e.preventDefault()
              if (!newCity.trim()) return
              await api('/api/areas', { method: 'POST', body: JSON.stringify({ city: newCity.trim() }) })
              setNewCity('')
              await reloadAll()
              toast('Service city added')
            }}
            style={{ display: 'flex', gap: 8, marginTop: 14, maxWidth: 380 }}
          >
            <input placeholder="Add city (e.g. Hyderabad)…" value={newCity} onChange={e => setNewCity(e.target.value)} />
            <button type="submit" className="btn primary sm" style={{ whiteSpace: 'nowrap' }}>+ Add City</button>
          </form>
        </div>
      )}

      {prodModal && <ProdForm prod={prodModal === 'new' ? null : prodModal} areas={areas} onDone={reloadAll} onClose={() => setProdModal(null)} />}
      {inspectModal && <ReturnInspectDrawer ret={inspectModal} orders={orders} onDone={reloadAll} onClose={() => setInspectModal(null)} />}
      {vendorModal && <VendorForm vendor={vendorModal === 'new' ? null : vendorModal} areas={areas} onDone={reloadAll} onClose={() => setVendorModal(null)} />}
    </div>
  )
}
