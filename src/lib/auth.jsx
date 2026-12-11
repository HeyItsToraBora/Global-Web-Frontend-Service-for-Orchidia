import { createContext, useContext, useEffect, useState } from 'react'
import { getSession, onSessionChange } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getSession())
  useEffect(() => {
    const off = onSessionChange(setSession)
    return () => {
      off()
    }
  }, [])
  return <AuthContext.Provider value={session}>{children}</AuthContext.Provider>
}

export function useSession() {
  return useContext(AuthContext)
}
