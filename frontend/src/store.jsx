import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { api, getToken, setToken } from './api'

const CART_KEY = 're2_cart'
const CITY_KEY = 're2_city'
const WISH_KEY = 're2_wish'
const LOCALITY_KEY = 're2_locality'

const readJson = (k, fallback) => {
  try {
    const v = localStorage.getItem(k)
    return v ? JSON.parse(v) : fallback
  } catch { return fallback }
}

const StoreCtx = createContext(null)

export const fmt = n => '₹' + Number(n ?? 0).toLocaleString('en-IN')
export const imgFallback = (label = 'RentEase', category = 'Furniture') => e => {
  const el = e.currentTarget
  if (el.dataset.fb) return
  el.dataset.fb = '1'
  const bg = category === 'Appliances' ? '#ecfeff' : '#f0fdfa'
  const fg = category === 'Appliances' ? '#0e7490' : '#0f766e'
  const ico = category === 'Appliances' ? '⚡' : '🛋️'
  const safe = String(label).slice(0, 22).replace(/[<>&"]/g, '')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="${bg}"/><circle cx="200" cy="120" r="44" fill="#ffffff" stroke="${fg}" stroke-width="3"/><text x="200" y="134" font-size="36" text-anchor="middle">${ico}</text><text x="200" y="206" font-family="system-ui,sans-serif" font-size="18" font-weight="700" fill="${fg}" text-anchor="middle">${safe}</text><text x="200" y="232" font-family="system-ui,sans-serif" font-size="13" fill="#64748b" text-anchor="middle">RentEase Rental</text></svg>`
  el.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}
export const tenurePrice = (baseRent, tenure) => {
  const t = Number(tenure)
  if (t === 24) return Math.round(baseRent * 0.85)
  if (t === 12) return Math.round(baseRent * 0.9)
  return baseRent
}

const LOCALITIES_BY_CITY = {
  Delhi: ['Saket & Hauz Khas', 'Dwarka & Janakpuri', 'Lajpat Nagar & GK', 'Rajender Nagar & Karol Bagh', 'Rohini & Pitampura', 'Noida Sector 18', 'Gurugram CyberHub'],
  Bengaluru: ['Indiranagar', 'Koramangala', 'HSR Layout', 'Whitefield'],
  Mumbai: ['Andheri West', 'Bandra', 'Powai', 'Lower Parel'],
  Pune: ['Kothrud', 'Baner', 'Viman Nagar', 'Wakad'],
}

export function defaultLocalityFor(city) {
  return LOCALITIES_BY_CITY[city]?.[0] || `${city} Central`
}

export function StoreProvider({ children }) {
  const [loading, setLoading] = useState(true)
  const [areas, setAreas] = useState(['Delhi', 'Bengaluru', 'Mumbai', 'Pune'])
  const [stores, setStores] = useState([])
  const [products, setProducts] = useState([])
  const [bundles, setBundles] = useState([])
  const [user, setUser] = useState(null)
  const [city, setCityState] = useState(() => readJson(CITY_KEY, 'Delhi'))
  const [locality, setLocalityState] = useState(() => readJson(LOCALITY_KEY, 'Saket & Hauz Khas'))
  const cityRef = useRef(city)
  cityRef.current = city
  const [cart, setCart] = useState(() => readJson(CART_KEY, {}))
  const [wishlist, setWishlist] = useState(() => readJson(WISH_KEY, []))
  const [orders, setOrders] = useState([])
  const [maint, setMaint] = useState([])
  const [returns, setReturns] = useState([])

  useEffect(() => {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)) } catch {}
  }, [cart])

  useEffect(() => {
    try { localStorage.setItem(WISH_KEY, JSON.stringify(wishlist)) } catch {}
  }, [wishlist])

  const setLocality = useCallback(nextLoc => {
    setLocalityState(nextLoc)
    try { localStorage.setItem(LOCALITY_KEY, JSON.stringify(nextLoc)) } catch {}
  }, [])

  const setLocation = useCallback((nextCity, nextLocality) => {
    cityRef.current = nextCity
    setCityState(nextCity)
    setLocalityState(nextLocality)
    try {
      localStorage.setItem(CITY_KEY, JSON.stringify(nextCity))
      localStorage.setItem(LOCALITY_KEY, JSON.stringify(nextLocality))
    } catch {}
  }, [])

  const setCity = useCallback(nextCity => {
    if (cityRef.current === nextCity) return
    cityRef.current = nextCity
    setCityState(nextCity)
    try { localStorage.setItem(CITY_KEY, JSON.stringify(nextCity)) } catch {}
    setLocalityState(prevLoc => {
      const validList = LOCALITIES_BY_CITY[nextCity]
      if (validList && validList.includes(prevLoc)) return prevLoc
      const nextLoc = defaultLocalityFor(nextCity)
      try { localStorage.setItem(LOCALITY_KEY, JSON.stringify(nextLoc)) } catch {}
      return nextLoc
    })
  }, [])

  const toggleWishlist = useCallback(pid => {
    setWishlist(prev => (prev.includes(pid) ? prev.filter(id => id !== pid) : [...prev, pid]))
  }, [])

  const refreshUserData = useCallback(async activeUser => {
    if (!activeUser || !getToken()) {
      setOrders([]); setMaint([]); setReturns([])
      return
    }
    try {
      const [oRes, mRes, rRes] = await Promise.all([
        api('/api/orders'),
        api('/api/maintenance'),
        api('/api/returns'),
      ])
      setOrders(oRes.orders || [])
      setMaint(mRes.maintenance || [])
      setReturns(rRes.returns || [])
    } catch {
      setOrders([]); setMaint([]); setReturns([])
    }
  }, [])

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await api('/api/bootstrap')
      setAreas(data.areas || ['Delhi', 'Bengaluru', 'Mumbai', 'Pune'])
      setStores(data.stores || [])
      setProducts(data.products || [])
      setBundles(data.bundles || [])
      setUser(data.user || null)
      await refreshUserData(data.user)
    } finally {
      setLoading(false)
    }
  }, [refreshUserData])

  useEffect(() => {
    refreshBootstrap()
  }, [refreshBootstrap])

  const login = async (email, password) => {
    const res = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    setToken(res.token)
    setUser(res.user)
    await refreshUserData(res.user)
    return res.user
  }

  const register = async payload => {
    const res = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setToken(res.token)
    setUser(res.user)
    await refreshUserData(res.user)
    return res.user
  }

  const submitKyc = async payload => {
    const res = await api('/api/kyc', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setUser(res.user)
    return res.user
  }

  const logout = () => {
    setToken(null)
    setUser(null)
    setOrders([])
    setMaint([])
    setReturns([])
  }

  const addToCart = (pid, tenure = 12) => {
    const prod = products.find(p => p.id === pid)
    if (!prod || prod.stock <= 0) return false
    setCart(prev => {
      const cur = prev[pid] || { tenure, qty: 0 }
      if (cur.qty >= prod.stock) return prev
      return { ...prev, [pid]: { tenure, qty: cur.qty + 1 } }
    })
    return true
  }

  const addBundleToCart = (itemIds, tenure = 12) => {
    setCart(prev => {
      const next = { ...prev }
      itemIds.forEach(pid => {
        const prod = products.find(p => p.id === pid)
        if (!prod || prod.stock <= 0) return
        const cur = next[pid] || { tenure, qty: 0 }
        if (cur.qty < prod.stock) next[pid] = { tenure, qty: cur.qty + 1 }
      })
      return next
    })
  }

  const updateCartQty = (pid, delta) => {
    const prod = products.find(p => p.id === pid)
    const maxStock = prod?.stock ?? 99
    setCart(prev => {
      const cur = prev[pid]
      if (!cur) return prev
      const qty = Math.min(cur.qty + delta, maxStock)
      const next = { ...prev }
      if (qty <= 0) delete next[pid]
      else next[pid] = { ...cur, qty }
      return next
    })
  }

  const setCartTenure = tenure => {
    setCart(prev => {
      const next = {}
      Object.entries(prev).forEach(([pid, item]) => {
        next[pid] = { ...item, tenure }
      })
      return next
    })
  }

  const clearCart = () => setCart({})

  const value = {
    loading,
    areas,
    stores,
    products,
    bundles,
    user,
    city,
    setCity,
    locality,
    setLocality,
    setLocation,
    cart,
    wishlist,
    toggleWishlist,
    orders,
    maint,
    returns,
    login,
    register,
    submitKyc,
    logout,
    addToCart,
    addBundleToCart,
    updateCartQty,
    setCartTenure,
    clearCart,
    refreshBootstrap,
    refreshUserData,
  }

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export const useStore = () => useContext(StoreCtx)
