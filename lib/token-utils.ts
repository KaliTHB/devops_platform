// lib/token-utils.ts
import crypto from 'crypto'

/**
 * Generate a cryptographically secure random token
 * @param length - The length of the token to generate
 * @returns A secure random token string
 */
export function generateSecureToken(length: number = 64): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = crypto.randomBytes(length)
  let result = ''
  
  for (let i = 0; i < length; i++) {
    result += chars[bytes[i] % chars.length]
  }
  
  return result
}

/**
 * Generate a pair of tokens for agent authentication
 * @returns Object containing auth_token and download_token
 */
export function generateAgentTokens() {
  return {
    auth_token: generateSecureToken(64),
    download_token: generateSecureToken(32),
    token_expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year
  }
}

/**
 * Validate token format and expiration
 * @param token - The token to validate
 * @param expiresAt - The expiration date
 * @returns Validation result
 */
export function validateToken(token: string, expiresAt: Date): boolean {
  if (!token || token.length < 16) return false
  if (new Date() > expiresAt) return false
  return true
}

/**
 * Get token preview (first 8 and last 4 characters)
 * @param token - The token to preview
 * @returns Shortened token preview
 */
export function getTokenPreview(token: string): string {
  if (!token || token.length < 12) return token
  return `${token.slice(0, 8)}...${token.slice(-4)}`
}