import { useNavigate } from 'react-router-dom'
import { useStore, fmt, tenurePrice, imgFallback } from '../store'
import { useToast } from './Toast.jsx'

export default function CartDrawer({ open, onClose }) {
  const { cart, products, updateCartQty, setCartTenure, clearCart } = useStore()
  const toast = useToast()
  const nav = useNavigate()

  if (!open) return null

  const ids = Object.keys(cart).filter(pid => products.some(p => p.id === pid))
  const monthly = ids.reduce((s, pid) => {
    const p = products.find(x => x.id === pid)
    return s + (p ? tenurePrice(p.rent, cart[pid].tenure) * cart[pid].qty : 0)
  }, 0)
  const deposit = ids.reduce((s, pid) => {
    const p = products.find(x => x.id === pid)
    return s + (p ? p.deposit * cart[pid].qty : 0)
  }, 0)

  return (
    <div className="overlay side" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="side-drawer">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0 }}>Rental Bag ({ids.length})</h3>
          <button className="xbtn static" onClick={onClose}>✕</button>
        </div>

        {ids.length === 0 ? (
          <div className="empty">
            <div className="big">🛍️</div>
            <p>Your rental bag is empty.</p>
            <button className="btn primary sm" style={{ marginTop: 10 }} onClick={() => { onClose(); nav('/catalog') }}>
              Explore Catalog
            </button>
          </div>
        ) : (
          <>
            <div style={{ flex: 1, overflowY: 'auto', display: 'grid', gap: 10, alignContent: 'start' }}>
              {ids.map(pid => {
                const p = products.find(x => x.id === pid)
                const item = cart[pid]
                if (!p) return null
                return (
                  <div key={pid} className="bag-item">
                    <img src={p.img} alt={p.name} onError={imgFallback(p.sub, p.category)} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '.86rem' }}>{p.name}</div>
                      <div style={{ fontSize: '.74rem', color: 'var(--muted)' }}>
                        {item.tenure}-mo plan · {fmt(tenurePrice(p.rent, item.tenure))}/mo
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <button className="btn sm ghost" onClick={() => updateCartQty(pid, -1)}>−</button>
                      <b style={{ minWidth: 18, textAlign: 'center', fontSize: '.85rem' }}>{item.qty}</b>
                      <button className="btn sm ghost" onClick={() => updateCartQty(pid, 1)}>+</button>
                    </div>
                  </div>
                )
              })}
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, marginTop: 14 }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                <button className="btn sm ghost" style={{ flex: 1 }} onClick={() => { setCartTenure(12); toast('Switched all items to 12-mo (−10%)') }}>
                  12-mo plan (−10%)
                </button>
                <button className="btn sm danger" onClick={() => { clearCart(); toast('Bag cleared') }}>
                  Clear
                </button>
              </div>
              <div className="sumline"><span>Monthly rent</span><b>{fmt(monthly)}/mo</b></div>
              <div className="sumline"><span>Refundable deposit</span><b>{fmt(deposit)}</b></div>
              <div className="sumline total"><span>First payment</span><span>{fmt(monthly + deposit)}</span></div>
              <button className="btn primary block" style={{ marginTop: 12 }} onClick={() => { onClose(); nav('/checkout') }}>
                Proceed to Checkout →
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
