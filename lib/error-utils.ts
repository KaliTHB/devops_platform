/**
 * Error handling utilities for TypeScript strict mode
 * Handles the common case where catch blocks return 'unknown' instead of 'Error'
 */

/**
 * Converts unknown error to Error instance
 * @param error - The error from a catch block (unknown type)
 * @returns Error instance
 */
export function toError(error: unknown): Error {
  if (error instanceof Error) {
    return error
  }
  
  if (typeof error === 'string') {
    return new Error(error)
  }
  
  if (error && typeof error === 'object') {
    // Handle objects with message property
    if ('message' in error && typeof error.message === 'string') {
      const newError = new Error(error.message)
      // Preserve stack trace if available
      if ('stack' in error && typeof error.stack === 'string') {
        newError.stack = error.stack
      }
      return newError
    }
    
    // Handle generic objects
    try {
      return new Error(JSON.stringify(error))
    } catch {
      return new Error('[Object object - could not stringify]')
    }
  }
  
  // Fallback for other types (number, boolean, etc.)
  return new Error(String(error))
}

/**
 * Safely extracts error message from unknown error
 * @param error - The error from a catch block
 * @returns String error message
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  
  if (typeof error === 'string') {
    return error
  }
  
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message)
  }
  
  return String(error)
}

/**
 * Creates a standardized error response for API routes
 * @param error - The original error
 * @param context - Additional context information
 * @returns Formatted error object
 */
export function createErrorResponse(error: unknown, context?: Record<string, any>) {
  const errorInstance = toError(error)
  
  return {
    success: false,
    error: {
      message: errorInstance.message,
      type: errorInstance.constructor.name,
      timestamp: new Date().toISOString(),
      context: context || {}
    }
  }
}

/**
 * Type guard to check if error has a specific property
 */
export function hasErrorProperty<T extends string>(
  error: unknown, 
  prop: T
): error is Record<T, unknown> {
  return error !== null && 
         typeof error === 'object' && 
         prop in error
}

/**
 * Wraps async functions to handle errors consistently
 */
export function withErrorHandling<T extends unknown[], R>(
  fn: (...args: T) => Promise<R>
) {
  return async (...args: T): Promise<R> => {
    try {
      return await fn(...args)
    } catch (error) {
      // Re-throw as properly typed Error
      throw toError(error)
    }
  }
}

/**
 * Database error specific handler
 */
export function handleDatabaseError(error: unknown) {
  const dbError = toError(error)
  
  // Check for common database error patterns
  if (hasErrorProperty(error, 'code')) {
    const code = String(error.code)
    
    switch (code) {
      case '23505': // Unique violation
        return new Error('Duplicate entry found')
      case '23503': // Foreign key violation
        return new Error('Related record not found')
      case '42P01': // Table does not exist
        return new Error('Database table not found')
      default:
        return new Error(`Database error (${code}): ${dbError.message}`)
    }
  }
  
  return dbError
}

/**
 * Network error specific handler
 */
export function handleNetworkError(error: unknown) {
  const netError = toError(error)
  
  if (hasErrorProperty(error, 'code')) {
    const code = String(error.code)
    
    switch (code) {
      case 'ECONNREFUSED':
        return new Error('Connection refused - service may be down')
      case 'ETIMEDOUT':
        return new Error('Connection timeout')
      case 'ENOTFOUND':
        return new Error('Host not found')
      default:
        return new Error(`Network error (${code}): ${netError.message}`)
    }
  }
  
  return netError
}

// Template-specific error classes for JAR builder
export class TemplateNotFoundError extends Error {
  constructor(templatePath: string) {
    super(`Template not found: ${templatePath}`)
    this.name = 'TemplateNotFoundError'
  }
}

export class TemplateStructureError extends Error {
  constructor(message: string) {
    super(`Template structure error: ${message}`)
    this.name = 'TemplateStructureError'
  }
}

export class JavaCompilationError extends Error {
  constructor(
    message: string,
    public errors: string[] = [],
    public sourceFiles: string[] = []
  ) {
    super(message)
    this.name = 'JavaCompilationError'
  }
}

export class JarBuildError extends Error {
  constructor(
    message: string,
    public step: 'verification' | 'generation' | 'compilation' | 'packaging',
    public originalError?: Error
  ) {
    super(message)
    this.name = 'JarBuildError'
  }
}

/**
 * Handle template-specific errors with detailed context
 */
export function handleTemplateError(error: unknown, context?: { templatePath?: string, step?: string }) {
  const templateError = toError(error)
  
  if (error instanceof TemplateNotFoundError || 
      error instanceof TemplateStructureError ||
      error instanceof JavaCompilationError ||
      error instanceof JarBuildError) {
    return error // Return as-is for template errors
  }
  
  // Check if it's a file system error
  if (hasErrorProperty(error, 'code')) {
    const code = String(error.code)
    
    switch (code) {
      case 'ENOENT':
        return new TemplateNotFoundError(context?.templatePath || 'Unknown template path')
      case 'EACCES':
        return new Error('Permission denied accessing template files')
      case 'EISDIR':
        return new TemplateStructureError('Expected file but found directory')
      default:
        return new Error(`File system error (${code}): ${templateError.message}`)
    }
  }
  
  return templateError
}

// Export commonly used patterns
export default {
  toError,
  getErrorMessage,
  createErrorResponse,
  hasErrorProperty,
  withErrorHandling,
  handleDatabaseError,
  handleNetworkError,
  handleTemplateError,
  TemplateNotFoundError,
  TemplateStructureError,
  JavaCompilationError,
  JarBuildError
}