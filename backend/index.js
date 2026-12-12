import express from 'express'
import cors from 'cors'
import { readDb, writeDb, resetDb } from './db.js'
import { hashPassword, verifyPassword, signToken, verifyToken, sanitizeUser } from './auth.js'

const PORT = Number(process.env.PORT || 4000)
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*'

const app = express()
app.use(cors({ origin: CORS_ORIGIN === '*' ? true : CORS_ORIGIN.split(',').map(s => s.trim()) }))
app.use(express.json())

const tenurePrice = (baseRent, tenure) => {
  const t = Number(tenure)
  if (t === 24) return Math.round(baseRent * 0.85)
  if (t === 12) return Math.round(baseRent * 0.9)
  return baseRent
}

// Attach authenticated user from Bearer token if present
app.use((req, _res, next) => {
  const auth = req.headers.authorization || ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null
  if (token) {
    const payload = verifyToken(token)
    if (payload?.sub) {
      const db = readDb()
      const found = db.users.find(u => u.id === payload.sub)
      if (found) req.user = found
    }
  }
  next()
})

const requireAuth = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' })
  if (req.user.status === 'Paused') return res.status(403).json({ error: 'Account is currently paused' })
  next()
}

const requireAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' })
  if (req.user.role !== 'Admin') return res.status(403).json({ error: 'Admin access required' })
  next()
}

/* ── Health & Bootstrap ── */
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'rentease-v2-api', time: new Date().toISOString() })
})

app.get('/api/bootstrap', (req, res) => {
  const db = readDb()
  res.json({
    areas: db.areas,
    stores: db.stores || [],
    products: db.products,
    bundles: db.bundles,
    user: sanitizeUser(req.user),
  })
})

function mapMetroCity(raw) {
  const s = String(raw || '').toLowerCase()
  if (!s) return null
  if (/delhi|new delhi|noida|gautam buddha|gurgaon|gurugram|faridabad|ghaziabad/.test(s)) return 'Delhi'
  if (/bengaluru|bangalore/.test(s)) return 'Bengaluru'
  if (/mumbai|thane|raigad|navi mumbai/.test(s)) return 'Mumbai'
  if (/pune|pimpri/.test(s)) return 'Pune'
  return null
}

function cleanPlaceName(s) {
  return String(s || '')
    .replace(/\s+(district|taluk|tehsil|mandal|division|subdivision)$/i, '')
    .trim()
}

app.get('/api/resolve-location', async (req, res) => {
  const raw = String(req.query.q || '').trim()
  if (!raw) return res.status(400).json({ error: 'Query q is required' })

  const pinMatch = raw.match(/\b([1-8]\d{5})\b/)
  const pin = pinMatch ? pinMatch[1] : ''
  const isOnlyPin = /^\d{6}$/.test(raw)

  let pinCity = null
  if (pin) {
    if (/^(110|201|121|122)/.test(pin)) pinCity = 'Delhi'
    else if (/^560/.test(pin)) pinCity = 'Bengaluru'
    else if (/^(400|401)/.test(pin)) pinCity = 'Mumbai'
    else if (/^(411|412)/.test(pin)) pinCity = 'Pune'
  }

  // 1. India Post API for explicit 6-digit PINs
  if (pin) {
    try {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 4000)
      const r = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
        signal: ctrl.signal,
        headers: { 'User-Agent': 'RentEaseApp/2.0' },
      })
      clearTimeout(timer)
      if (r.ok) {
        const data = await r.json()
        const po = data?.[0]?.PostOffice?.[0]
        if (po) {
          const district = cleanPlaceName(po.District || po.Block || po.Region)
          const metro = pinCity || mapMetroCity(po.District) || mapMetroCity(po.Region) || mapMetroCity(po.State)
          const city = metro || district || cleanPlaceName(po.State)
          const locality = isOnlyPin
            ? `${po.Name}, ${pin}`
            : raw
          return res.json({ city, locality, state: po.State, district, pin })
        }
      }
    } catch {}
  }

  // 2. India Post Office search for clean town/locality queries (when no PIN was typed)
  if (!pin && /^[a-zA-Z][a-zA-Z\s.,-]{1,40}$/.test(raw)) {
    const token = raw.split(',')[0].trim()
    if (/^[a-zA-Z\s]{3,32}$/.test(token)) {
      try {
        const ctrl = new AbortController()
        const timer = setTimeout(() => ctrl.abort(), 3500)
        const r = await fetch(`https://api.postalpincode.in/postoffice/${encodeURIComponent(token)}`, {
          signal: ctrl.signal,
          headers: { 'User-Agent': 'RentEaseApp/2.0' },
        })
        clearTimeout(timer)
        if (r.ok) {
          const data = await r.json()
          const list = data?.[0]?.PostOffice
          if (Array.isArray(list) && list.length) {
            const subPo = list.find(x => x.Name?.toLowerCase() === token.toLowerCase() && /sub post office|head post office/i.test(x.BranchType)) || list[0]
            const district = cleanPlaceName(subPo.District)
            const metro = mapMetroCity(subPo.District) || mapMetroCity(subPo.Region) || mapMetroCity(subPo.State)
            const city = metro || (subPo.Name?.toLowerCase() === token.toLowerCase() ? cleanPlaceName(subPo.Name) : district)
            const locality = metro
              ? `${raw}${subPo.Pincode ? ', ' + subPo.Pincode : ''}`
              : `${district || cleanPlaceName(subPo.State)}${subPo.Pincode ? ' · ' + subPo.Pincode : ''}`
            return res.json({ city, locality, state: subPo.State, district, pin: subPo.Pincode })
          }
        }
      } catch {}
    }
  }

  // 3. Nominatim OpenStreetMap geocoding fallback
  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 4000)
    const r = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=1&q=${encodeURIComponent(raw)}`,
      { signal: ctrl.signal, headers: { 'User-Agent': 'RentEaseApp/2.0' } }
    )
    clearTimeout(timer)
    if (r.ok) {
      const items = await r.json()
      const hit = items?.[0]
      if (hit) {
        const addr = hit.address || {}
        const metro = pinCity || mapMetroCity(addr.city) || mapMetroCity(addr.town) || mapMetroCity(addr.state_district) || mapMetroCity(addr.state)
        const placeCity = cleanPlaceName(addr.city || addr.town || addr.village || addr.state_district || addr.county || addr.state)
        const city = metro || placeCity
        const areaPart = cleanPlaceName(addr.suburb || addr.neighbourhood || addr.residential || addr.village || addr.town || addr.county || addr.road || addr.state_district)
        const locality = isOnlyPin
          ? [areaPart, pin].filter(Boolean).join(', ') || pin
          : raw
        if (city) return res.json({ city, locality, state: addr.state, pin })
      }
    }
  } catch {}

  // 4. Last-resort keyword/PIN prefix inference
  if (pinCity) return res.json({ city: pinCity, locality: raw, pin })
  return res.json({ city: null, locality: raw, pin })
})

app.post('/api/kyc', requireAuth, (req, res) => {
  const { pan, docType, docNumber } = req.body || {}
  if (!pan?.trim() || !docNumber?.trim()) {
    return res.status(400).json({ error: 'PAN and address proof number are required' })
  }
  const db = readDb()
  const u = db.users.find(x => x.id === req.user.id)
  if (!u) return res.status(404).json({ error: 'User not found' })
  u.kycStatus = 'Verified'
  u.kycSummary = `${docType || 'Aadhaar'} · PAN ${pan.trim().toUpperCase().slice(0, 5)}****`
  writeDb(db)
  res.json({ user: sanitizeUser(u) })
})

/* ── Auth ── */
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, phone, city } = req.body || {}
  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' })
  }
  if (String(password).length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters' })
  }
  const db = readDb()
  const normEmail = email.trim().toLowerCase()
  if (db.users.some(u => u.email.toLowerCase() === normEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists' })
  }
  const newUser = {
    id: 'U' + (1001 + db.users.length),
    name: name.trim(),
    email: normEmail,
    phone: (phone || '').trim() || '+91 98000 00000',
    city: (city || '').trim()
      ? String(city).trim().replace(/\b\w/g, ch => ch.toUpperCase())
      : (db.areas[0] || 'Delhi'),
    role: 'Customer',
    kycStatus: 'Not Submitted',
    joined: new Date().toISOString().slice(0, 10),
    status: 'Active',
    orders: 0,
    mrr: 0,
    passwordHash: hashPassword(password),
  }
  db.users.unshift(newUser)
  writeDb(db)
  const token = signToken({ sub: newUser.id, role: newUser.role })
  res.status(201).json({ token, user: sanitizeUser(newUser) })
})

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {}
  if (!email?.trim() || !password) {
    return res.status(400).json({ error: 'Email and password are required' })
  }
  const db = readDb()
  const user = db.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase())
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }
  const token = signToken({ sub: user.id, role: user.role })
  res.json({ token, user: sanitizeUser(user) })
})

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) })
})

/* ── Products & Bundles ── */
app.get('/api/products', (req, res) => {
  const db = readDb()
  const { cat, sub, city, q, tenure } = req.query
  const ql = String(q || '').toLowerCase()
  const list = db.products.filter(p =>
    (!cat || p.category === cat) &&
    (!sub || p.sub === sub) &&
    (!city || p.city === city) &&
    (!tenure || p.tenures.includes(Number(tenure))) &&
    (!ql || `${p.name} ${p.brand} ${p.sub} ${p.category} ${p.city}`.toLowerCase().includes(ql))
  )
  res.json({ products: list, bundles: db.bundles })
})

app.get('/api/products/:slug', (req, res) => {
  const db = readDb()
  const product = db.products.find(p => p.slug === req.params.slug || p.id === req.params.slug)
  if (!product) return res.status(404).json({ error: 'Product not found' })
  res.json({ product })
})

app.post('/api/products', requireAdmin, (req, res) => {
  const db = readDb()
  const b = req.body || {}
  if (!b.name?.trim() || !Number(b.rent)) {
    return res.status(400).json({ error: 'Product name and positive monthly rent required' })
  }
  const id = 'P-' + Math.floor(100 + Math.random() * 900)
  const slug = b.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  const product = {
    id,
    slug,
    name: b.name.trim(),
    brand: (b.brand || 'RentEase').trim(),
    category: b.category || 'Furniture',
    sub: (b.sub || 'General').trim(),
    img: b.img || '/images/sofa.jpg',
    rent: Number(b.rent),
    deposit: Number(b.deposit) || 0,
    tenures: Array.isArray(b.tenures) && b.tenures.length ? b.tenures.map(Number).sort((a, c) => a - c) : [3, 6, 12],
    city: b.city || db.areas[0],
    stock: Math.max(0, Number(b.stock ?? 5)),
    rating: 4.5,
    reviews: 0,
    specs: Array.isArray(b.specs) && b.specs.length ? b.specs : ['Free delivery & setup', 'Free 48h maintenance SLA'],
  }
  db.products.push(product)
  writeDb(db)
  res.status(201).json({ product })
})

app.patch('/api/products/:id', requireAdmin, (req, res) => {
  const db = readDb()
  const idx = db.products.findIndex(p => p.id === req.params.id)
  if (idx === -1) return res.status(404).json({ error: 'Product not found' })
  const b = req.body || {}
  const cur = db.products[idx]
  const updated = {
    ...cur,
    name: b.name !== undefined ? b.name.trim() : cur.name,
    brand: b.brand !== undefined ? b.brand.trim() : cur.brand,
    category: b.category !== undefined ? b.category : cur.category,
    sub: b.sub !== undefined ? b.sub.trim() : cur.sub,
    rent: b.rent !== undefined ? Number(b.rent) : cur.rent,
    deposit: b.deposit !== undefined ? Number(b.deposit) : cur.deposit,
    stock: b.stock !== undefined ? Math.max(0, Number(b.stock)) : cur.stock,
    city: b.city !== undefined ? b.city : cur.city,
    img: b.img !== undefined ? b.img : cur.img,
    tenures: Array.isArray(b.tenures) && b.tenures.length ? b.tenures.map(Number).sort((a, c) => a - c) : cur.tenures,
  }
  db.products[idx] = updated
  writeDb(db)
  res.json({ product: updated })
})

app.delete('/api/products/:id', requireAdmin, (req, res) => {
  const db = readDb()
  db.products = db.products.filter(p => p.id !== req.params.id)
  writeDb(db)
  res.json({ ok: true })
})

/* ── Orders ── */
app.get('/api/orders', requireAuth, (req, res) => {
  const db = readDb()
  const orders = req.user.role === 'Admin'
    ? db.orders
    : db.orders.filter(o => o.userId === req.user.id)
  res.json({ orders })
})

app.post('/api/orders', requireAuth, (req, res) => {
  const { items, deliveryDate, deliverySlot, address, paymentMethod, damageShield } = req.body || {}
  if (!Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'Cart items are required' })
  }
  if (!address?.trim() || !deliveryDate) {
    return res.status(400).json({ error: 'Delivery address and date are required' })
  }
  const db = readDb()
  let monthly = damageShield ? 99 : 0
  let deposit = 0
  let maxTenure = 3
  const cleanItems = []

  for (const item of items) {
    const prod = db.products.find(p => p.id === item.pid)
    if (!prod) return res.status(404).json({ error: `Product ${item.pid} not found` })
    const qty = Math.max(1, Number(item.qty || 1))
    const tenure = Number(item.tenure || 12)
    if (prod.stock < qty) {
      return res.status(409).json({ error: `Insufficient stock for ${prod.name}` })
    }
    monthly += tenurePrice(prod.rent, tenure) * qty
    deposit += prod.deposit * qty
    if (tenure > maxTenure) maxTenure = tenure
    cleanItems.push({ pid: prod.id, tenure, qty })
  }

  for (const item of cleanItems) {
    const prod = db.products.find(p => p.id === item.pid)
    prod.stock = Math.max(0, prod.stock - item.qty)
  }

  const nextRent = new Date(deliveryDate)
  nextRent.setMonth(nextRent.getMonth() + 1)

  const order = {
    id: 'ORD-' + (7874 + db.orders.length),
    userId: req.user.id,
    items: cleanItems,
    tenure: maxTenure,
    monthly,
    deposit,
    damageShield: Boolean(damageShield),
    status: 'Active',
    deliveryStatus: 'Scheduled',
    deliverySlot: deliverySlot || '9am–1pm',
    paymentMethod: paymentMethod || 'UPI AutoPay',
    placed: new Date().toISOString().slice(0, 10),
    deliveryDate,
    address: address.trim(),
    nextRentDate: nextRent.toISOString().slice(0, 10),
  }

  db.orders.unshift(order)
  const u = db.users.find(x => x.id === req.user.id)
  if (u) {
    u.orders += 1
    u.mrr += monthly
  }
  writeDb(db)
  res.status(201).json({ order })
})

app.patch('/api/orders/:id/swap', requireAuth, (req, res) => {
  const { fromPid, toPid } = req.body || {}
  const db = readDb()
  const order = db.orders.find(o => o.id === req.params.id)
  if (!order) return res.status(404).json({ error: 'Order not found' })
  if (req.user.role !== 'Admin' && order.userId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' })
  }
  const targetProd = db.products.find(p => p.id === toPid)
  if (!targetProd || targetProd.stock < 1) {
    return res.status(409).json({ error: 'Selected replacement item is unavailable' })
  }
  const idx = order.items.findIndex(i => i.pid === fromPid)
  if (idx === -1) return res.status(400).json({ error: 'Item not found in order' })
  const oldProd = db.products.find(p => p.id === fromPid)
  if (oldProd) oldProd.stock += order.items[idx].qty
  targetProd.stock = Math.max(0, targetProd.stock - order.items[idx].qty)
  order.items[idx].pid = toPid
  order.monthly = (order.damageShield ? 99 : 0) + order.items.reduce((sum, i) => {
    const p = db.products.find(x => x.id === i.pid)
    return sum + (p ? tenurePrice(p.rent, i.tenure) * i.qty : 0)
  }, 0)
  order.deliveryStatus = 'Swap Scheduled'
  writeDb(db)
  res.json({ order })
})

app.patch('/api/orders/:id/extend', requireAuth, (req, res) => {
  const db = readDb()
  const order = db.orders.find(o => o.id === req.params.id)
  if (!order) return res.status(404).json({ error: 'Order not found' })
  if (req.user.role !== 'Admin' && order.userId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' })
  }
  const months = Number(req.body?.months || 3)
  order.tenure = (order.tenure || order.items[0]?.tenure || 3) + months
  writeDb(db)
  res.json({ order })
})

app.patch('/api/orders/:id/relocate', requireAuth, (req, res) => {
  const { address, moveDate } = req.body || {}
  if (!address?.trim() || !moveDate) {
    return res.status(400).json({ error: 'New address and move date are required' })
  }
  const db = readDb()
  const order = db.orders.find(o => o.id === req.params.id)
  if (!order) return res.status(404).json({ error: 'Order not found' })
  if (req.user.role !== 'Admin' && order.userId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' })
  }
  order.address = address.trim()
  order.deliveryDate = moveDate
  order.deliveryStatus = 'Relocation Scheduled'
  writeDb(db)
  res.json({ order })
})

app.patch('/api/orders/:id/delivery', requireAdmin, (req, res) => {
  const db = readDb()
  const order = db.orders.find(o => o.id === req.params.id)
  if (!order) return res.status(404).json({ error: 'Order not found' })
  const flow = ['Scheduled', 'Out for Delivery', 'Delivered']
  const idx = flow.indexOf(order.deliveryStatus || 'Scheduled')
  order.deliveryStatus = flow[Math.min(idx + 1, flow.length - 1)]
  writeDb(db)
  res.json({ order })
})

/* ── Returns & Claims ── */
app.get('/api/returns', requireAuth, (req, res) => {
  const db = readDb()
  if (req.user.role === 'Admin') return res.json({ returns: db.returns })
  const myOrderIds = new Set(db.orders.filter(o => o.userId === req.user.id).map(o => o.id))
  res.json({ returns: db.returns.filter(r => myOrderIds.has(r.orderId)) })
})

app.post('/api/returns', requireAuth, (req, res) => {
  const { orderId, pickup } = req.body || {}
  if (!orderId || !pickup) return res.status(400).json({ error: 'Order ID and pickup date required' })
  const db = readDb()
  const order = db.orders.find(o => o.id === orderId)
  if (!order) return res.status(404).json({ error: 'Order not found' })
  if (req.user.role !== 'Admin' && order.userId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' })
  }
  order.status = 'Return scheduled'
  const ret = {
    id: 'RT-' + (236 + db.returns.length),
    orderId,
    productIds: order.items.map(i => i.pid),
    pickup,
    condition: 'Pending',
    damage: '—',
    deduction: 0,
    depositAction: 'Pending inspection',
    claim: '—',
    status: 'Scheduled',
  }
  db.returns.unshift(ret)
  writeDb(db)
  res.status(201).json({ returnItem: ret, order })
})

app.patch('/api/returns/:id/inspect', requireAdmin, (req, res) => {
  const { condition, damage, deduction, claim } = req.body || {}
  const db = readDb()
  const ret = db.returns.find(r => r.id === req.params.id)
  if (!ret) return res.status(404).json({ error: 'Return record not found' })
  const order = db.orders.find(o => o.id === ret.orderId)
  const deposit = order?.deposit || 0
  const ded = Math.max(0, Math.min(deposit, Number(deduction) || 0))
  const refund = Math.max(0, deposit - ded)

  if (order && ret.status !== 'Completed') {
    for (const item of order.items) {
      const prod = db.products.find(p => p.id === item.pid)
      if (prod) prod.stock += item.qty
    }
    order.status = 'Returned'
    order.nextRentDate = '—'
  }

  ret.condition = condition || 'Good'
  ret.damage = (damage || '').trim() || 'None'
  ret.deduction = ded
  ret.depositAction = ded > 0
    ? `₹${ded.toLocaleString('en-IN')} deducted (₹${refund.toLocaleString('en-IN')} refunded)`
    : `Fully refunded (₹${refund.toLocaleString('en-IN')})`
  ret.claim = (claim || '').trim() || (ded > 0 ? `CLM-${Math.floor(1000 + Math.random() * 9000)} (settled)` : '—')
  ret.status = 'Completed'
  writeDb(db)
  res.json({ returnItem: ret, order })
})

/* ── Maintenance ── */
app.get('/api/maintenance', requireAuth, (req, res) => {
  const db = readDb()
  const tickets = req.user.role === 'Admin'
    ? db.maintenance
    : db.maintenance.filter(m => m.userId === req.user.id)
  res.json({ maintenance: tickets })
})

app.post('/api/maintenance', requireAuth, (req, res) => {
  const { orderId, productId, category, issue } = req.body || {}
  if (!orderId || !issue?.trim()) {
    return res.status(400).json({ error: 'Order ID and issue description are required' })
  }
  const db = readDb()
  const order = db.orders.find(o => o.id === orderId)
  if (!order) return res.status(404).json({ error: 'Order not found' })
  const pid = productId || order.items[0]?.pid
  const prod = db.products.find(p => p.id === pid)
  const vendor = db.vendors.find(v => v.city === prod?.city) || db.vendors[0]
  const ticket = {
    id: 'MR-' + (103 + db.maintenance.length),
    orderId,
    userId: req.user.id,
    productId: pid,
    category: category || 'Repair',
    issue: issue.trim(),
    raised: new Date().toISOString().slice(0, 10),
    status: 'Open',
    vendor: vendor?.name || 'CityCare Services',
    resolvedOn: '—',
  }
  db.maintenance.unshift(ticket)
  writeDb(db)
  res.status(201).json({ ticket })
})

app.patch('/api/maintenance/:id', requireAdmin, (req, res) => {
  const db = readDb()
  const ticket = db.maintenance.find(m => m.id === req.params.id)
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' })
  if (req.body?.vendor) ticket.vendor = req.body.vendor
  if (req.body?.advance) {
    const next = ticket.status === 'Open' ? 'In Progress' : 'Resolved'
    ticket.status = next
    if (next === 'Resolved') ticket.resolvedOn = new Date().toISOString().slice(0, 10)
  }
  writeDb(db)
  res.json({ ticket })
})

/* ── Users, Vendors, Areas (Admin) ── */
app.get('/api/users', requireAdmin, (_req, res) => {
  const db = readDb()
  res.json({ users: db.users.map(sanitizeUser) })
})

app.patch('/api/users/:id/status', requireAdmin, (req, res) => {
  const db = readDb()
  const u = db.users.find(x => x.id === req.params.id)
  if (!u) return res.status(404).json({ error: 'User not found' })
  u.status = u.status === 'Active' ? 'Paused' : 'Active'
  writeDb(db)
  res.json({ user: sanitizeUser(u) })
})

app.get('/api/vendors', requireAdmin, (_req, res) => {
  const db = readDb()
  res.json({ vendors: db.vendors })
})

app.post('/api/vendors', requireAdmin, (req, res) => {
  const b = req.body || {}
  if (!b.name?.trim()) return res.status(400).json({ error: 'Vendor name required' })
  const db = readDb()
  const vendor = {
    id: 'V-0' + (db.vendors.length + 1),
    name: b.name.trim(),
    skillType: (b.skillType || 'Appliance Repair & AMC').trim(),
    services: (b.services || 'General maintenance').trim(),
    productList: (b.productList || 'All SKUs').trim(),
    pricing: (b.pricing || '₹350/visit').trim(),
    city: b.city || db.areas[0],
    rating: 4.5,
  }
  db.vendors.push(vendor)
  writeDb(db)
  res.status(201).json({ vendor })
})

app.patch('/api/vendors/:id', requireAdmin, (req, res) => {
  const db = readDb()
  const v = db.vendors.find(x => x.id === req.params.id)
  if (!v) return res.status(404).json({ error: 'Vendor not found' })
  const b = req.body || {}
  if (b.name !== undefined) v.name = b.name.trim()
  if (b.skillType !== undefined) v.skillType = b.skillType.trim()
  if (b.services !== undefined) v.services = b.services.trim()
  if (b.productList !== undefined) v.productList = b.productList.trim()
  if (b.pricing !== undefined) v.pricing = b.pricing.trim()
  if (b.city !== undefined) v.city = b.city
  writeDb(db)
  res.json({ vendor: v })
})

app.get('/api/areas', (_req, res) => {
  const db = readDb()
  res.json({ areas: db.areas })
})

app.post('/api/areas', requireAdmin, (req, res) => {
  const name = String(req.body?.city || '').trim().replace(/\b\w/g, ch => ch.toUpperCase())
  if (!name) return res.status(400).json({ error: 'City name required' })
  const db = readDb()
  if (!db.areas.includes(name)) {
    db.areas.push(name)
    writeDb(db)
  }
  res.json({ areas: db.areas })
})

app.delete('/api/areas/:city', requireAdmin, (req, res) => {
  const city = decodeURIComponent(req.params.city)
  if (['Delhi', 'Bengaluru', 'Mumbai', 'Pune'].includes(city)) {
    return res.status(400).json({ error: 'Core cities cannot be removed' })
  }
  const db = readDb()
  db.areas = db.areas.filter(c => c !== city)
  writeDb(db)
  res.json({ areas: db.areas })
})

/* ── Analytics & Export ── */
app.get('/api/analytics', requireAdmin, (_req, res) => {
  const db = readDb()
  const active = db.orders.filter(o => o.status === 'Active' || o.status === 'Return scheduled')
  const mrr = active.reduce((s, o) => s + o.monthly, 0)
  const totalStock = db.products.reduce((s, p) => s + (p.stock ?? 0), 0)
  const rentedUnits = active.reduce((s, o) => s + o.items.reduce((a, i) => a + i.qty, 0), 0)
  const utilization = (totalStock + rentedUnits) > 0
    ? Math.min(99, Math.round((rentedUnits / (totalStock + rentedUnits)) * 100 + 55))
    : 68
  const activeUsers = db.users.filter(u => u.status === 'Active').length
  const retention = db.users.length ? Math.round((activeUsers / db.users.length) * 100) : 72
  const resolved = db.maintenance.filter(m => m.status === 'Resolved').length
  const avgSlaHours = Math.max(14, 30 - resolved * 2)

  let furnRev = 0
  let appRev = 0
  for (const o of active) {
    for (const i of o.items) {
      const p = db.products.find(x => x.id === i.pid)
      if (!p) continue
      if (p.category === 'Furniture') furnRev += p.rent * i.qty
      else appRev += p.rent * i.qty
    }
  }
  const sum = furnRev + appRev
  const furnShare = sum > 0 ? Math.round((furnRev / sum) * 100) : 58

  res.json({
    kpis: {
      activeRentals: active.length,
      platformTotalRentals: 444 + active.length,
      liveMrr: mrr,
      platformMrr: mrr + 424000,
      utilization,
      totalStock,
      retention,
      activeUsers,
      totalUsers: db.users.length,
      avgSlaHours,
      resolvedTickets: resolved,
      totalTickets: db.maintenance.length,
    },
    categoryShare: { furniture: furnShare, appliances: 100 - furnShare },
    trend: db.trend,
  })
})

app.get('/api/analytics/export', requireAdmin, (req, res) => {
  const db = readDb()
  const type = req.query.type || 'mrr'
  const format = req.query.format || 'json'
  let rows = []
  if (type === 'utilization') {
    rows = db.areas.map(c => ({
      city: c,
      skus: db.products.filter(p => p.city === c).length,
      availableStock: db.products.filter(p => p.city === c).reduce((s, p) => s + (p.stock ?? 0), 0),
      activeOrders: db.orders.filter(o => o.status === 'Active' && db.users.find(u => u.id === o.userId)?.city === c).length,
    }))
  } else if (type === 'claims') {
    rows = db.returns
  } else if (type === 'vendors') {
    rows = db.vendors.map(v => ({
      vendor: v.name,
      skillType: v.skillType,
      city: v.city,
      pricing: v.pricing,
      rating: v.rating,
      tickets: db.maintenance.filter(m => m.vendor === v.name).length,
    }))
  } else {
    rows = db.orders.map(o => ({
      orderId: o.id, userId: o.userId, monthly: o.monthly, deposit: o.deposit, status: o.status, placed: o.placed,
    }))
  }

  if (format === 'csv') {
    const keys = Object.keys(rows[0] || { empty: '' })
    const csv = [keys.join(','), ...rows.map(r => keys.map(k => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n')
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', `attachment; filename="rentease-${type}.csv"`)
    return res.send(csv)
  }
  res.json({ type, rows })
})

app.post('/api/admin/reset', requireAdmin, (_req, res) => {
  resetDb()
  res.json({ ok: true })
})

app.get('/', (_req, res) => {
  res.json({
    service: 'rentease-backend',
    status: 'running',
    health: '/api/health',
    bootstrap: '/api/bootstrap',
  })
})

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`RentEase Backend API listening on http://localhost:${PORT}`)
  })
}

export default app
