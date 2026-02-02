export interface User {
  id: string
  email: string
  name: string
  role: "ADMIN" | "USER"
}

export async function signIn(email: string, password: string): Promise<User | null> {
  // Authentication now handled by API routes only
  return null
}

export function signOut(): void {
  if (typeof window !== "undefined") {
    sessionStorage.removeItem("user")
    sessionStorage.removeItem("isAuthenticated")
  }
}

export function getCurrentUser(): User | null {
  if (typeof window === "undefined") return null

  try {
    const userStr = sessionStorage.getItem("user")
    const isAuth = sessionStorage.getItem("isAuthenticated")
    return userStr && isAuth === "true" ? JSON.parse(userStr) : null
  } catch (error) {
    console.error("Error parsing user from sessionStorage:", error)
    // Clear corrupted data
    sessionStorage.removeItem("user")
    sessionStorage.removeItem("isAuthenticated")
    return null
  }
}

export function isAuthenticated(): boolean {
  if (typeof window === "undefined") return false
  return sessionStorage.getItem("isAuthenticated") === "true"
}

export function hasRole(role: string): boolean {
  const user = getCurrentUser()
  return user?.role === role
}
