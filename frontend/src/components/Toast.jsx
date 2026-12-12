import { createContext, useContext, useState, useCallback, useRef } from 'react'

const ToastCtx = createContext(() => {})

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null)
  const timerRef = useRef(null)

  const show = useCallback(m => {
    setMsg(m)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setMsg(null), 2600)
  }, [])

  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className={'toast' + (msg ? ' show' : '')}>{msg}</div>
    </ToastCtx.Provider>
  )
}

export const useToast = () => useContext(ToastCtx)
