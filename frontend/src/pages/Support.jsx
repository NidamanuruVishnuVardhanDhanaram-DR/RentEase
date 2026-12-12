import { useState } from 'react'
import { useStore } from '../store'
import { api } from '../api'
import { useToast } from '../components/Toast.jsx'

export default function Support({ onRequireAuth }) {
  const { user, orders, products, maint, refreshBootstrap } = useStore()
  const toast = useToast()
  const [orderId, setOrderId] = useState('')
  const [productId, setProductId] = useState('')
  const [category, setCategory] = useState('Repair')
  const [issue, setIssue] = useState('')
  const [busy, setBusy] = useState(false)

  if (!user) {
    return (
      <div className="container page-head">
        <h1>Maintenance &amp; support</h1>
        <div className="empty card">
          <div className="big">🛠️</div>
          <p>Sign in to raise and track 48-hour SLA maintenance requests.</p>
          <button className="btn primary" style={{ marginTop: 12 }} onClick={() => onRequireAuth?.()}>Sign In / Join</button>
        </div>
      </div>
    )
  }

  const activeOrders = orders.filter(o => o.status === 'Active')
  const selectedOrder = activeOrders.find(o => o.id === orderId)

  const selectOrder = id => {
    setOrderId(id)
    const ord = activeOrders.find(o => o.id === id)
    setProductId(ord?.items[0]?.pid || '')
  }

  const submitTicket = async e => {
    e.preventDefault()
    if (!orderId) { toast('Select an active order'); return }
    if (!issue.trim()) { toast('Describe the issue'); return }
    setBusy(true)
    try {
      await api('/api/maintenance', {
        method: 'POST',
        body: JSON.stringify({ orderId, productId, category, issue: issue.trim() }),
      })
      setIssue('')
      await refreshBootstrap()
      toast('Maintenance ticket created (48h SLA)')
    } catch (err) {
      toast(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container page-head">
      <h1>Maintenance &amp; support</h1>
      <p className="sub">Every active rental includes free servicing and replacement support within a 48-hour SLA.</p>

      <div style={{ display: 'grid', gap: 18, gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', marginBottom: 40, alignItems: 'start' }}>
        <form className="card" onSubmit={submitTicket}>
          <h3>Raise a service ticket</h3>
          <label className="f" htmlFor="v2-ms-ord">Active rental order</label>
          <select id="v2-ms-ord" value={orderId} onChange={e => selectOrder(e.target.value)}>
            <option value="">— Select order —</option>
            {activeOrders.map(o => (
              <option key={o.id} value={o.id}>
                {o.id} · {o.items.map(i => products.find(p => p.id === i.pid)?.name || i.pid).join(', ')}
              </option>
            ))}
          </select>

          {selectedOrder && (
            <>
              <label className="f" style={{ marginTop: 12 }} htmlFor="v2-ms-prod">Affected product</label>
              <select id="v2-ms-prod" value={productId} onChange={e => setProductId(e.target.value)}>
                {selectedOrder.items.map(i => {
                  const p = products.find(x => x.id === i.pid)
                  return <option key={i.pid} value={i.pid}>{p?.name || i.pid}</option>
                })}
              </select>
            </>
          )}

          <label className="f" style={{ marginTop: 12 }} htmlFor="v2-ms-cat">Category</label>
          <select id="v2-ms-cat" value={category} onChange={e => setCategory(e.target.value)}>
            <option>Repair</option>
            <option>Replacement</option>
            <option>Relocation Help</option>
            <option>Deposit / Billing Query</option>
          </select>

          <label className="f" style={{ marginTop: 12 }} htmlFor="v2-ms-issue">Describe the issue</label>
          <textarea id="v2-ms-issue" rows="3" placeholder="e.g. Washer spin cycle vibration, HDMI port issue…" value={issue} onChange={e => setIssue(e.target.value)} />

          <button type="submit" disabled={busy} className="btn primary block" style={{ marginTop: 14 }}>
            {busy ? 'Submitting…' : 'Submit Ticket'}
          </button>
        </form>

        <div className="card">
          <h3>Your tickets ({maint.length})</h3>
          <div className="tblwrap">
            <table style={{ minWidth: 0 }}>
              <thead>
                <tr><th>ID</th><th>Item</th><th>Issue</th><th>Vendor</th><th>Status</th></tr>
              </thead>
              <tbody>
                {maint.length === 0 ? (
                  <tr><td colSpan={5} style={{ color: 'var(--muted)' }}>No service requests raised yet.</td></tr>
                ) : maint.map(m => (
                  <tr key={m.id}>
                    <td><b>{m.id}</b></td>
                    <td style={{ whiteSpace: 'normal' }}>
                      <div style={{ fontWeight: 600 }}>{products.find(p => p.id === m.productId)?.name || m.productId}</div>
                      <div style={{ fontSize: '.72rem', color: 'var(--muted)' }}>{m.orderId}</div>
                    </td>
                    <td style={{ whiteSpace: 'normal' }}>[{m.category}] {m.issue}</td>
                    <td>{m.vendor}</td>
                    <td>
                      <span className={'pill ' + (m.status === 'Resolved' ? 'ok' : m.status === 'In Progress' ? 'warn' : 'bad')}>
                        {m.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
