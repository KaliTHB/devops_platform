/**
 * Base URL utility for consistent server URL resolution across JAR generation and API routes
 * Ensures Java agents connect to the correct heartbeat endpoints
 */

/**
 * Get the server base URL using environment variables with fallbacks
 * @param request - Optional NextRequest object for header extraction
 * @returns Properly formatted base URL
 */
export function getServerBaseUrl(request?: Request | { headers: { get: (key: string) => string | null } }): string {
  // 1. Environment variable - HIGHEST PRIORITY
  if (process.env.NEXT_PUBLIC_API_URL) {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '') // Remove trailing slash
    
    // Handle domain or IP formats like 'testing-alerts.azurewebsites.net' or '192.168.1.100'
    if (!apiUrl.startsWith('http://') && !apiUrl.startsWith('https://')) {
      // Auto-detect protocol: use https for domains, http for IPs and localhost
      const isIP = /^(\d{1,3}\.){3}\d{1,3}(:\d+)?$/.test(apiUrl)
      const isLocalhost = apiUrl.includes('localhost') || apiUrl.includes('127.0.0.1')
      
      const protocol = (isIP || isLocalhost) ? 'http' : 'https'
      return `${protocol}://${apiUrl}`
    }
    
    return apiUrl
  }
  
  // 2. Development environment auto-detection
  if (process.env.NODE_ENV === 'development') {
    return 'http://localhost:3000'
  }
  
  // 3. Extract from request headers (when available)
  if (request && request.headers && typeof request.headers.get === 'function') {
    // Try origin header first (most reliable)
    const origin = request.headers.get('origin')
    if (origin) {
      return origin.replace(/\/$/, '')
    }
    
    // Try host header with protocol detection
    const host = request.headers.get('host')
    if (host) {
      const protocol = request.headers.get('x-forwarded-proto') || 
                      request.headers.get('x-forwarded-protocol') || 
                      (host.includes('localhost') ? 'http' : 'https')
      return `${protocol}://${host}`
    }
    
    // Try referer as last resort
    const referer = request.headers.get('referer')
    if (referer) {
      try {
        const url = new URL(referer)
        return `${url.protocol}//${url.host}`
      } catch {
        // Invalid referer, continue to fallback
      }
    }
  }

  // 4. Fallback for production
  return 'https://your-domain.com' // Replace with your actual production domain
}



/**
 * Get the metrics endpoint URL (legacy heartbeat endpoint)
 * @param request - Optional request object for base URL extraction  
 * @returns Full metrics URL
 */
export function getMetricsUrl(request?: Request | { headers: { get: (key: string) => string | null } }): string {
  const baseUrl = getServerBaseUrl(request)
  return `${baseUrl}/api/metrics`
}

/**
 * Get the health check endpoint URL
 * @param request - Optional request object for base URL extraction
 * @returns Full health check URL
 */
export function getHealthCheckUrl(request?: Request | { headers: { get: (key: string) => string | null } }): string {
  const baseUrl = getServerBaseUrl(request)
  return `${baseUrl}/api/health`
}

/**
 * Get the log scraps endpoint URL
 * @param request - Optional request object for base URL extraction
 * @returns Log scraps URL
 */
export function getLogUrl(request?: Request | { headers: { get: (key: string) => string | null } }): string {
  const baseUrl = getServerBaseUrl(request)
  return `${baseUrl}/api/logs`
}


/**
 * Get the heartbeat endpoint URL for a specific agent
 * @param agentUuid - The agent UUID
 * @param request - Optional request object for base URL extraction
 * @returns Full heartbeat URL
 */
export function getHeartbeatUrl(request?: Request | { headers: { get: (key: string) => string | null } }): string {
  const baseUrl = getServerBaseUrl(request)
  return `${baseUrl}/api/heartbeats`
}

/**
 * Validate that a URL is properly formatted and reachable
 * @param url - URL to validate
 * @returns Promise that resolves to validation result
 */
export async function validateServerUrl(url: string): Promise<{
  valid: boolean
  reachable?: boolean
  error?: string
}> {
  try {
    // Basic URL format validation
    const parsedUrl = new URL(url)
    
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return {
        valid: false,
        error: 'Invalid protocol. Must be http or https'
      }
    }
    
    // Attempt to reach the health endpoint
    try {
      const response = await fetch(`${url}/api/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000) // 5 second timeout
      })
      
      return {
        valid: true,
        reachable: response.ok
      }
    } catch {
      return {
        valid: true,
        reachable: false,
        error: 'Server unreachable'
      }
    }
    
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'Invalid URL format'
    }
  }
}

/**
 * Get environment information for debugging
 * @returns Environment configuration details
 */
export function getEnvironmentInfo() {
  return {
    nodeEnv: process.env.NODE_ENV,
    hasApiUrl: !!process.env.NEXT_PUBLIC_API_URL,
    rawApiUrl: process.env.NEXT_PUBLIC_API_URL,
    computedBaseUrl: getServerBaseUrl(),
    isProduction: process.env.NODE_ENV === 'production',
    isDevelopment: process.env.NODE_ENV === 'development'
  }
}

/**
 * Debug function to log URL configuration (development only)
 * @param context - Context string for debugging
 * @param request - Optional request object
 */
export function debugUrlConfiguration(context: string, request?: Request) {
  if (process.env.NODE_ENV === 'development') {
    console.log(` URL Debug [${context}]:`, {
      baseUrl: getServerBaseUrl(request),
      environment: getEnvironmentInfo(),
      requestOrigin: request?.headers?.get?.('origin'),
      requestHost: request?.headers?.get?.('host')
    })
  }
}

// Export commonly used patterns
export const urlUtils = {
  getServerBaseUrl,
  getHeartbeatUrl, // deprecated
  getMetricsUrl,
  getHealthCheckUrl,
  validateServerUrl,
  getEnvironmentInfo,
  debugUrlConfiguration
}

export default urlUtils