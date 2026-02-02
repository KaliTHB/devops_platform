import type { AppConfig } from "@/app.config"

let cachedConfig: AppConfig | null = null
let cacheExpiry = 0

export async function getAppConfig(): Promise<AppConfig> {
  // Return cached config if still valid (5 minutes cache)
  if (cachedConfig && Date.now() < cacheExpiry) {
    return cachedConfig
  }

  try {
    const response = await fetch("/api/config/app-metadata", {
      cache: "no-store",
    })

    if (!response.ok) {
      throw new Error("Failed to fetch app config")
    }

    const config = await response.json()
    cachedConfig = config
    cacheExpiry = Date.now() + 5 * 60 * 1000 // 5 minutes

    return config
  } catch (error) {
    console.error("Failed to fetch app config:", error)

    // Fallback to default values
    return {
      name: "DevOps Orchestration Platform",
      shortName: "DevOps Platform",
      description: "Comprehensive DevOps management and automation platform",
      iconUrl: "/favicon.ico",
      logoUrl: "/logo.png",
      version: "1.0.0",
      author: "DevOps Team",
      supportEmail: "support@devops-platform.com",
    }
  }
}
