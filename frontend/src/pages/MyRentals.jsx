import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore, fmt, tenurePrice, imgFallback } from '../store'
import { api } from '../api'
import { useToast } from '../components/Toast.jsx'

export default function MyRentals({ onRequireAuth }) {
  const { user, orders, products, returns, refreshBootstrap } = useStore()
  const toast = useToast()
  const [tab, setTab] = useState('active')
  const [modal, setModal] = useState(null) // { type: 'return' | 'relocate' | 'swap', order }
  const [pickupDate, setPickupDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() + 4)
    return d.toISOString().slice(0, 10)
  })
  const [relocAddr, setRelocAddr] = useState('')
  const [relocDate, setRelocDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() + 5)
    return d.toISOString().slice(0, 10)
  })
  const [swapFrom, setSwapFrom] = useState('')
  const [swapTo, setSwapTo] = useState('')

  if (!user) {
    return (
      <div className="container page-head">
        <h1>My rentals</h1>
        <div className="empty card">
          <div className="big">🔐</div>
          <p>Sign in to manage active rentals, extensions, relocations, swaps, and rental history.</p>
          <button className="btn primary" style={{ marginTop: 12 }} onClick={() => onRequireAuth?.()}>Sign In / Join</button>
        </div>
      </div>
    )
  }

  const show = tab === 'active'
    ? orders.filter(o => o.status === 'Active' || o.status === 'Return scheduled')
    : orders

  const extendOrder = async o => {
    try {
      await api(`/api/orders/${o.id}/extend`, { method: 'PATCH', body: JSON.stringify({ months: 3 }) })
      await refreshBootstrap()
      toast(`${o.id} extended by +3 months`)
    } catch (err) {
      toast(err.message)
    }
  }

  const openSwap = order => {
    const firstPid = order.items[0]?.pid || ''
    const firstAlt = products.find(p => p.id !== firstPid && p.stock > 0)?.id || ''
    setSwapFrom(firstPid)
    setSwapTo(firstAlt)
    setModal({ type: 'swap', order })
  }

  const submitModal = async () => {
    if (!modal) return
    try {
      if (modal.type === 'return') {
        await api('/api/returns', { method: 'POST', body: JSON.stringify({ orderId: modal.order.id, pickup: pickupDate }) })
        toast(`Return pickup scheduled for ${pickupDate}`)
      } else if (modal.type === 'relocate') {
        if (!relocAddr.trim()) { toast('Enter your new address'); return }
        await api(`/api/orders/${modal.order.id}/relocate`, {
          method: 'PATCH',
          body: JSON.stringify({ address: relocAddr.trim(), moveDate: relocDate }),
        })
        toast(`Relocation scheduled for ${relocDate}`)
        setRelocAddr('')
      } else if (modal.type === 'swap') {
        if (!swapFrom || !swapTo) { toast('Select replacement item'); return }
        await api(`/api/orders/${modal.order.id}/swap`, {
          method: 'PATCH',
          body: JSON.stringify({ fromPid: swapFrom, toPid: swapTo }),
        })
        toast(`Swap scheduled for ${modal.order.id}`)
      }
      setModal(null)
      await refreshBootstrap()
    } catch (err) {
      toast(err.message)
    }
  }

  return (
    <div className="container page-head">
      <h1>My rentals</h1>
      <p className="sub">Active subscriptions, extensions, relocations, item swaps &amp; history for {user.name}</p>

      <div className="tabs">
        <button className={tab === 'active' ? 'on' : ''} onClick={() => setTab('active')}>
          Active ({orders.filter(o => o.status === 'Active' || o.status === 'Return scheduled').length})
        </button>
        <button className={tab === 'hist' ? 'on' : ''} onClick={() => setTab('hist')}>
          History ({orders.length})
        </button>
      </div>

      {show.length === 0 ? (
        <div className="empty card">
          <div className="big">📦</div>
          <p>No rentals found in this view.</p>
          <Link to="/catalog" className="btn primary" style={{ marginTop: 12 }}>Browse Catalog</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14, marginBottom: 40 }}>
          {show.map(o => {
            const retInfo = returns.find(r => r.orderId === o.id)
            return (
              <div key={o.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <b>{o.id}</b>
                    <span className={'pill ' + (o.status === 'Active' ? 'ok' : o.status === 'Return scheduled' ? 'warn' : 'mut')}>{o.status}</span>
                    {o.deliveryStatus && <span className="pill info">{o.deliveryStatus}</span>}
                    {o.damageShield && <span className="pill ok">RentCare Shield</span>}
                    <span style={{ fontSize: '.78rem', color: 'var(--muted)' }}>{o.tenure || o.items[0]?.tenure}-month plan · placed {o.placed}</span>
                  </div>
                  <b style={{ color: 'var(--primary)' }}>{fmt(o.monthly)}/mo</b>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '12px 0' }}>
                  {o.items.map(({ pid, qty }) => {
                    const p = products.find(x => x.id === pid)
                    if (!p) return null
                    return (
                      <Link key={pid} to={`/product/${p.slug}`} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--canvas)', padding: '6px 10px 6px 6px', borderRadius: 10, fontSize: '.82rem', border: '1px solid var(--border)' }}>
                        <img src={p.img} alt={p.name} onError={imgFallback(p.sub, p.category)} style={{ width: 38, height: 38, borderRadius: 6, objectFit: 'cover' }} />
                        <span>{p.name}{qty > 1 ? ` ×${qty}` : ''}</span>
                      </Link>
                    )
                  })}
                </div>

                <div style={{ fontSize: '.78rem', color: 'var(--muted)' }}>
                  Delivery: {o.deliveryDate} ({o.deliverySlot || '9am–1pm'}) · {o.address} · Deposit: {fmt(o.deposit)}
                  {o.nextRentDate !== '—' && <> · Next rent: {o.nextRentDate}</>}
                </div>

                {retInfo && (
                  <div style={{ marginTop: 10, padding: '8px 10px', borderRadius: 10, background: 'var(--canvas)', fontSize: '.78rem' }}>
                    Return <b>{retInfo.id}</b> · Pickup {retInfo.pickup} · Condition: {retInfo.condition} · <b>{retInfo.depositAction}</b>
                  </div>
                )}

                {o.status === 'Active' && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                    <button className="btn sm ghost" onClick={() => extendOrder(o)}>Extend +3 mo</button>
                    <button className="btn sm ghost" onClick={() => openSwap(o)}>Swap / Upgrade</button>
                    <button className="btn sm ghost" onClick={() => setModal({ type: 'relocate', order: o })}>Request Relocation</button>
                    <button className="btn sm ghost" onClick={() => setModal({ type: 'return', order: o })}>Schedule Return</button>
                    <Link to="/support" className="btn sm ghost">Maintenance Support</Link>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {modal && (
        <div className="overlay" onClick={e => { if (e.target === e.currentTarget) setModal(null) }}>
          <div className="drawer" style={{ maxWidth: 440 }}>
            <button className="xbtn" onClick={() => setModal(null)}>✕</button>
            <h3 style={{ marginBottom: 8 }}>
              {modal.type === 'return'
                ? `Schedule Return — ${modal.order.id}`
                : modal.type === 'relocate'
                  ? `Relocate Order — ${modal.order.id}`
                  : `Swap / Upgrade Item — ${modal.order.id}`}
            </h3>
            {modal.type === 'return' && (
              <div>
                <p style={{ fontSize: '.82rem', color: 'var(--muted)', marginBottom: 12 }}>
                  Pickup is free. Your deposit ({fmt(modal.order.deposit)}) is refunded after inspection.
                </p>
                <label className="f" htmlFor="v2-retdate">Pickup date</label>
                <input id="v2-retdate" type="date" value={pickupDate} min={new Date().toISOString().slice(0, 10)} onChange={e => setPickupDate(e.target.value)} />
              </div>
            )}
            {modal.type === 'relocate' && (
              <div style={{ display: 'grid', gap: 10 }}>
                <p style={{ fontSize: '.82rem', color: 'var(--muted)' }}>
                  Moving within Delhi NCR or another service city? ShiftMate Logistics handles packing &amp; re-setup for free.
                </p>
                <div>
                  <label className="f" htmlFor="v2-reladdr">New street address &amp; city</label>
                  <textarea id="v2-reladdr" rows="2" placeholder="New flat, area, city, PIN" value={relocAddr} onChange={e => setRelocAddr(e.target.value)} />
                </div>
                <div>
                  <label className="f" htmlFor="v2-reldate">Move date</label>
                  <input id="v2-reldate" type="date" value={relocDate} min={new Date().toISOString().slice(0, 10)} onChange={e => setRelocDate(e.target.value)} />
                </div>
              </div>
            )}
            {modal.type === 'swap' && (
              <div style={{ display: 'grid', gap: 10 }}>
                <p style={{ fontSize: '.82rem', color: 'var(--muted)' }}>
                  Swap an active item for another SKU in stock. Monthly rent adjusts automatically.
                </p>
                <div>
                  <label className="f" htmlFor="v2-swap-from">Current item</label>
                  <select id="v2-swap-from" value={swapFrom} onChange={e => setSwapFrom(e.target.value)}>
                    {modal.order.items.map(i => {
                      const p = products.find(x => x.id === i.pid)
                      return <option key={i.pid} value={i.pid}>{p?.name || i.pid}</option>
                    })}
                  </select>
                </div>
                <div>
                  <label className="f" htmlFor="v2-swap-to">Replacement item</label>
                  <select id="v2-swap-to" value={swapTo} onChange={e => setSwapTo(e.target.value)}>
                    {products.filter(p => p.stock > 0 && p.id !== swapFrom).map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({fmt(tenurePrice(p.rent, 12))}/mo · {p.city})</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
            <button className="btn primary block" style={{ marginTop: 14 }} onClick={submitModal}>
              {modal.type === 'return' ? 'Confirm Pickup' : modal.type === 'relocate' ? 'Schedule Relocation' : 'Confirm Swap'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
