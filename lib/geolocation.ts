export interface LocationInfo {
  country?: string
  state?: string
  city?: string
  full?: string
}

export class GeolocationService {
  private static cache = new Map<string, LocationInfo>()
  private static readonly CACHE_TTL = 24 * 60 * 60 * 1000 // 24 hours

  static async getLocationFromIP(ipAddress: string): Promise<LocationInfo> {
    // Skip location lookup for local/private IPs
    if (!ipAddress || ipAddress === "unknown" || this.isPrivateIP(ipAddress)) {
      return {
        country: "Unknown",
        state: "Unknown",
        city: "Unknown",
        full: "Unknown, Unknown",
      }
    }

    // Check cache first
    const cached = this.cache.get(ipAddress)
    if (cached) {
      return cached
    }

    try {
      // Use ip-api.com for free IP geolocation (no API key required)
      const response = await fetch(`http://ip-api.com/json/${ipAddress}?fields=status,country,regionName,city`, {
        signal: AbortSignal.timeout(5000), // 5 second timeout
        headers: {
          "User-Agent": "SSH-Tunnel-Platform/1.0",
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const data = await response.json()

      if (data.status === "success") {
        const location: LocationInfo = {
          country: data.country || "Unknown",
          state: data.regionName || "Unknown",
          city: data.city || "Unknown",
          full: `${data.regionName || "Unknown"}, ${data.country || "Unknown"}`,
        }

        // Cache the result
        this.cache.set(ipAddress, location)

        // Clean up cache periodically
        if (this.cache.size > 1000) {
          const entries = Array.from(this.cache.entries())
          entries.slice(0, 500).forEach(([key]) => this.cache.delete(key))
        }

        return location
      }
    } catch (error) {
      console.warn(`[v0] Failed to get location for IP ${ipAddress}:`, error)
    }

    // Fallback location
    const fallback: LocationInfo = {
      country: "Unknown",
      state: "Unknown",
      city: "Unknown",
      full: "Unknown, Unknown",
    }

    this.cache.set(ipAddress, fallback)
    return fallback
  }

  private static isPrivateIP(ip: string): boolean {
    // Check for localhost, private networks, and reserved ranges
    const privateRanges = [
      /^127\./, // 127.0.0.0/8 (localhost)
      /^10\./, // 10.0.0.0/8 (private)
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./, // 172.16.0.0/12 (private)
      /^192\.168\./, // 192.168.0.0/16 (private)
      /^169\.254\./, // 169.254.0.0/16 (link-local)
      /^::1$/, // IPv6 localhost
      /^fe80:/, // IPv6 link-local
      /^fc00:/, // IPv6 unique local
      /^fd00:/, // IPv6 unique local
    ]

    return privateRanges.some((range) => range.test(ip))
  }
}
