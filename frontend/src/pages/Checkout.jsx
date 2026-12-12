import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore, fmt, tenurePrice, imgFallback } from '../store'
import { api } from '../api'
import { useToast } from '../components/Toast.jsx'

export default function Checkout({ onRequireAuth }) {
  const { cart, products, city, locality, user, updateCartQty, setCartTenure, clearCart, refreshBootstrap } = useStore()
  const toast = useToast()
  const nav = useNavigate()

  const minDate = new Date(); minDate.setDate(minDate.getDate() + 3)
  const [date, setDate] = useState(minDate.toISOString().slice(0, 10))
  const [slot, setSlot] = useState('9am–1pm')
  const [addr, setAddr] = useState('')
  const [phone, setPhone] = useState(user?.phone || '')
  const [payment, setPayment] = useState('UPI AutoPay')
  const [damageShield, setDamageShield] = useState(true)
  const [busy, setBusy] = useState(false)

  const ids = Object.keys(cart).filter(pid => products.some(p => p.id === pid))

  if (ids.length === 0) {
    return (
      <div className="container page-head">
        <h1>Checkout</h1>
        <div className="empty card">
          <div className="big">🛍️</div>
          <p>Your rental bag is empty.</p>
          <Link to="/catalog" className="btn primary" style={{ marginTop: 12 }}>Browse Catalog</Link>
        </div>
      </div>
    )
  }

  const baseMonthly = ids.reduce((s, pid) => {
    const p = products.find(x => x.id === pid)
    return s + (p ? tenurePrice(p.rent, cart[pid].tenure) * cart[pid].qty : 0)
  }, 0)
  const monthly = baseMonthly + (damageShield ? 99 : 0)
  const deposit = ids.reduce((s, pid) => {
    const p = products.find(x => x.id === pid)
    return s + (p ? p.deposit * cart[pid].qty : 0)
  }, 0)

  const placeOrder = async () => {
    if (!user) {
      toast('Please sign in or create an account to place your rental order')
      onRequireAuth?.()
      return
    }
    if (!addr.trim()) { toast('Enter a delivery address'); return }
    if (!date) { toast('Select a delivery date'); return }
    setBusy(true)
    try {
      const items = ids.map(pid => ({ pid, tenure: cart[pid].tenure, qty: cart[pid].qty }))
      const fullAddress = `${addr.trim()}${city && !addr.toLowerCase().includes(city.toLowerCase()) ? ', ' + city : ''}`
      await api('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          items,
          deliveryDate: date,
          deliverySlot: slot,
          address: fullAddress,
          paymentMethod: payment,
          damageShield,
        }),
      })
      clearCart()
      await refreshBootstrap()
      toast('Rental order placed & stock reserved!')
      nav('/rentals')
    } catch (err) {
      toast(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container page-head">
      <h1>Checkout</h1>
      <p className="sub">Delivery to {locality}, {city} · 100% refundable deposit &amp; Digital KYC ready.</p>

      <div className="steps">
        <div className="step on">1 · Rental Bag</div>
        <div className="step on">2 · RentCare &amp; Slot</div>
        <div className="step on">3 · Confirm Order</div>
      </div>

      <div className="grid-2" style={{ marginBottom: 40, alignItems: 'start' }}>
        <div style={{ display: 'grid', gap: 14 }}>
          <div className="card">
            <h3>Selected items ({ids.length})</h3>
            {ids.map(pid => {
              const p = products.find(x => x.id === pid)
              const c = cart[pid]
              if (!p) return null
              return (
                <div key={pid} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px dashed var(--border)' }}>
                  <img src={p.img} alt={p.name} onError={imgFallback(p.sub, p.category)} style={{ width: 52, height: 52, borderRadius: 8, objectFit: 'cover' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '.88rem' }}>{p.name}</div>
                    <div style={{ fontSize: '.75rem', color: 'var(--muted)' }}>
                      {c.tenure}-mo plan · {fmt(tenurePrice(p.rent, c.tenure))}/mo each
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button className="btn sm ghost" onClick={() => updateCartQty(pid, -1)}>−</button>
                    <b>{c.qty}</b>
                    <button className="btn sm ghost" onClick={() => updateCartQty(pid, 1)}>+</button>
                  </div>
                  <b style={{ minWidth: 68, textAlign: 'right' }}>{fmt(tenurePrice(p.rent, c.tenure) * c.qty)}</b>
                </div>
              )
            })}
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <button className="btn sm ghost" onClick={() => { setCartTenure(12); toast('Switched all items to 12-mo (−10%)') }}>
                12-mo plan (−10%)
              </button>
              <button className="btn sm ghost" onClick={() => { setCartTenure(24); toast('Switched all items to 24-mo (−15%)') }}>
                24-mo plan (−15%)
              </button>
              <button className="btn sm danger" onClick={() => { clearCart(); nav('/catalog') }}>Clear bag</button>
            </div>
          </div>

          <div className="card" style={{ borderColor: damageShield ? 'var(--primary)' : 'var(--border)', background: damageShield ? 'var(--primary-soft)' : '#fff' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '.92rem' }}>RentCare Damage Shield (+₹99/mo)</div>
                <div style={{ fontSize: '.78rem', color: 'var(--muted)' }}>
                  Covers accidental scratches, spills, and wear-and-tear up to ₹10,000 so your deposit stays protected.
                </div>
              </div>
              <input
                type="checkbox"
                checked={damageShield}
                onChange={e => setDamageShield(e.target.checked)}
                style={{ width: 20, height: 20, flex: 'none' }}
              />
            </label>
          </div>

          <div className="card">
            <h3>Delivery &amp; payment readiness</h3>
            {user && (
              <div style={{ marginBottom: 10, fontSize: '.8rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>Digital KYC:</span>
                <span className={'pill ' + (user.kycStatus === 'Verified' ? 'ok' : 'warn')}>{user.kycStatus || 'Not Submitted'}</span>
              </div>
            )}
            <label className="f" htmlFor="v2-addr">Delivery address ({locality}, {city})</label>
            <textarea id="v2-addr" rows="2" placeholder="Apartment, street, landmark, PIN" value={addr} onChange={e => setAddr(e.target.value)} />
            <div className="formrow" style={{ marginTop: 12 }}>
              <div>
                <label className="f" htmlFor="v2-date">Delivery date</label>
                <input id="v2-date" type="date" min={minDate.toISOString().slice(0, 10)} value={date} onChange={e => setDate(e.target.value)} />
              </div>
              <div>
                <label className="f" htmlFor="v2-slot">Time slot</label>
                <select id="v2-slot" value={slot} onChange={e => setSlot(e.target.value)}>
                  <option>9am–1pm</option>
                  <option>1pm–5pm</option>
                  <option>5pm–8pm</option>
                </select>
              </div>
              <div>
                <label className="f" htmlFor="v2-phone">Contact phone</label>
                <input id="v2-phone" placeholder="+91 98765 43210" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
              <div>
                <label className="f" htmlFor="v2-pay">Payment mode</label>
                <select id="v2-pay" value={payment} onChange={e => setPayment(e.target.value)}>
                  <option>UPI AutoPay</option>
                  <option>Card Auto-pay</option>
                  <option>Pay on Delivery</option>
                </select>
              </div>
            </div>
          </div>

          <button className="btn primary block" disabled={busy} onClick={placeOrder}>
            {busy ? 'Reserving inventory…' : user ? 'Confirm & Place Rental Order' : 'Sign In to Place Order'}
          </button>
        </div>

        <div className="card" style={{ position: 'sticky', top: 82 }}>
          <h3>Order summary</h3>
          <div className="sumline"><span>Items</span><b>{ids.reduce((s, pid) => s + cart[pid].qty, 0)}</b></div>
          <div className="sumline"><span>Items rent</span><b>{fmt(baseMonthly)}/mo</b></div>
          {damageShield && <div className="sumline"><span>RentCare Damage Shield</span><b>₹99/mo</b></div>}
          <div className="sumline"><span>100% Refundable deposit</span><b>{fmt(deposit)}</b></div>
          <div className="sumline"><span>Delivery &amp; setup</span><b style={{ color: 'var(--ok)' }}>FREE</b></div>
          <div className="sumline"><span>Payment mode</span><b>{payment}</b></div>
          <div className="sumline total"><span>First payment</span><span>{fmt(monthly + deposit)}</span></div>
          <div className="sumline" style={{ fontSize: '.78rem', color: 'var(--muted)' }}><span>Monthly after month 1</span><span>{fmt(monthly)}/mo</span></div>
        </div>
      </div>
    </div>
  )
}
