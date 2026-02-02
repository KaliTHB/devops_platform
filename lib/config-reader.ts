export interface AgentFeatures {
  scrape_logs: boolean
  scrape_dockerlogs: boolean
  scrape_metrics: boolean
  scrape_dockermetrics: boolean
}

export async function getDefaultFeatures(): Promise<AgentFeatures> {
  try {
    const response = await fetch("/api/config/features")
    const data = await response.json()

    if (data.success && data.features) {
      const features: AgentFeatures = {
        scrape_logs: data.features.scrape_logs || false,
        scrape_dockerlogs: data.features.scrape_dockerlogs || false,
        scrape_metrics: data.features.scrape_metrics || false,
        scrape_dockermetrics: data.features.scrape_dockermetrics || false,
      }

      console.log("[v0] Loaded default features from database:", features)
      return features
    }
  } catch (error) {
    console.error("[v0] Error reading features from database, using defaults:", error)
  }

  // Return all features disabled as default fallback
  return {
    scrape_logs: false,
    scrape_dockerlogs: false,
    scrape_metrics: false,
    scrape_dockermetrics: false,
  }
}

export async function getAvailableFeatures(): Promise<string[]> {
  try {
    const response = await fetch("/api/config/features")
    const data = await response.json()

    if (data.success && data.availableFeatures) {
      return data.availableFeatures
    }
  } catch (error) {
    console.error("[v0] Error reading available features from database:", error)
  }

  // Return default feature list as fallback
  return ["scrape_logs", "scrape_dockerlogs", "scrape_metrics", "scrape_dockermetrics"]
}
