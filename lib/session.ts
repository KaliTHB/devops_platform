import type { SessionOptions } from "iron-session"
import { getIronSession } from "iron-session"
import { cookies } from "next/headers"

export interface SessionData {
  userId?: string
  email?: string
  name?: string
  role?: string
  usertype?: string // Changed userType to usertype to match database column
  clients?: string // Added clients property for role-based access control
  isLoggedIn: boolean
  isAdminDemo?: boolean // Added flag to identify admin demo users
  user?: {
    id: string
    email: string
    name: string
    role: string
  }
}

export const defaultSession: SessionData = {
  isLoggedIn: false,
}

export const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET || "complex_password_at_least_32_characters_long_for_security",
  cookieName: process.env.SESSION_NAME || "devops-session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    maxAge: Number.parseInt(process.env.SESSION_TTL || "86400"), // 24 hours default
    sameSite: "lax",
  },
}

export async function getSession() {
  const session = await getIronSession<SessionData>(cookies(), sessionOptions)

  if (!session.isLoggedIn) {
    session.isLoggedIn = defaultSession.isLoggedIn
  }

  if (session.user && !session.userId) {
    session.userId = session.user.id
  }

  if (session.userId && session.email && !session.user) {
    session.user = {
      id: session.userId,
      email: session.email,
      name: session.name || "",
      role: session.role || "USER",
    }
  }

  return session
}

// Authentication now only supports Microsoft AD and demo credentials