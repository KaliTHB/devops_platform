"use server"

import { getIronSession } from "iron-session"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { sessionOptions, type SessionData, defaultSession } from "./session"

export async function getSession() {
  const session = await getIronSession<SessionData>(cookies(), sessionOptions)

  if (!session.isLoggedIn) {
    session.isLoggedIn = defaultSession.isLoggedIn
  }

  return session
}

export async function logout() {
  const session = await getSession()
  session.destroy()
  redirect("/login")
}

export async function getCurrentUser() {
  const session = await getSession()
  console.log("getCurrentUser - Session data:", {
    isLoggedIn: session.isLoggedIn,
    userId: session.userId,
    email: session.email,
    name: session.name,
    role: session.role,
  })

  if (session.isLoggedIn && session.userId) {
    return {
      id: session.userId,
      email: session.email!,
      name: session.name!,
      role: session.role!,
    }
  }
  return null
}

export async function requireAuth() {
  const user = await getCurrentUser()
  if (!user) {
    console.log("Unauthorized access attempt, redirecting to login")
    redirect("/login")
  }
  return user
}

export async function requireAdmin() {
  const user = await requireAuth()
  if (user.role !== "ADMIN") {
    console.log(`User ${user.email} attempted admin access with role ${user.role}`)
    redirect("/dashboard")
  }
  return user
}
