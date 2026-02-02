// models/form.ts - Form-related types and interfaces
import { FeatureConfig } from './agent'

// =============================================================================
// AGENT FORM TYPES
// =============================================================================

export interface AgentFormData {
  agent_name: string
  hostname: string
  ip_address: string
  port: number
  description: string
  client_uuid: string
  environment: string[]
  feature_config: FeatureConfig
}

export interface Client {
  uuid: string
  name: string
  description?: string
  created_at?: string
  updated_at?: string
  is_active?: boolean
}

// =============================================================================
// USER FORM TYPES
// =============================================================================

export interface UserFormData {
  name: string
  full_name?: string
  email: string
  role: 'USER' | 'ADMIN' | 'VIEWER'
  usertype: 'INTERNAL' | 'EXTERNAL'
  password?: string
  clients?: string[]
  is_active: boolean
}

export interface UserUpdateFormData extends Omit<UserFormData, 'password'> {
  id: string
  password?: string // Optional for updates
}

// =============================================================================
// CLIENT FORM TYPES
// =============================================================================

export interface ClientFormData {
  name: string
  description?: string
  contact_email?: string
  contact_phone?: string
  is_active: boolean
}

export interface ClientUpdateFormData extends ClientFormData {
  uuid: string
}

// =============================================================================
// JOB FORM TYPES
// =============================================================================

export interface JobFormData {
  name: string
  description?: string
  agent_id: string
  client_uuid: string
  schedule?: string
  command: string
  parameters?: Record<string, any>
  timeout_minutes?: number
  retry_count?: number
  is_active: boolean
}

export interface JobUpdateFormData extends JobFormData {
  job_id: string
}

// =============================================================================
// SYSTEM CONFIGURATION FORM TYPES
// =============================================================================

export interface EmailConfigFormData {
  provider: 'smtp' | 'sendgrid' | 'ses'
  smtp_host?: string
  smtp_port?: number
  smtp_username?: string
  smtp_password?: string
  smtp_secure?: boolean
  sendgrid_api_key?: string
  ses_region?: string
  ses_access_key?: string
  ses_secret_key?: string
  from_email: string
  from_name: string
}

export interface DatabaseConfigFormData {
  host: string
  port: number
  database: string
  username: string
  password: string
  ssl_enabled: boolean
  connection_timeout: number
  pool_size: number
}

// =============================================================================
// NOTIFICATION FORM TYPES
// =============================================================================

export interface NotificationTemplateFormData {
  name: string
  type: 'email' | 'sms' | 'webhook'
  subject?: string
  content: string
  variables?: string[]
  is_active: boolean
}

// =============================================================================
// SHARED FORM UTILITIES
// =============================================================================

export interface FormValidationError {
  field: string
  message: string
}

export interface FormValidationResult {
  isValid: boolean
  errors: FormValidationError[]
}

export interface FormSelectOption {
  value: string
  label: string
  disabled?: boolean
  description?: string
}

export interface FormFieldProps {
  label: string
  required?: boolean
  disabled?: boolean
  placeholder?: string
  helpText?: string
  error?: string
}

// =============================================================================
// FORM STATE MANAGEMENT
// =============================================================================

export interface FormState<T> {
  data: T
  errors: Record<string, string>
  isLoading: boolean
  isSubmitting: boolean
  isDirty: boolean
  isValid: boolean
}

export type FormAction<T> = 
  | { type: 'SET_FIELD'; field: keyof T; value: any }
  | { type: 'SET_ERROR'; field: keyof T; error: string }
  | { type: 'CLEAR_ERROR'; field: keyof T }
  | { type: 'SET_LOADING'; loading: boolean }
  | { type: 'SET_SUBMITTING'; submitting: boolean }
  | { type: 'RESET'; data: T }
  | { type: 'SET_ERRORS'; errors: Record<string, string> }

// =============================================================================
// FORM HOOKS TYPES
// =============================================================================

export interface UseFormOptions<T> {
  initialData: T
  validationRules?: Partial<Record<keyof T, (value: any) => string | null>>
  onSubmit?: (data: T) => Promise<void>
  onError?: (error: Error) => void
}

export interface UseFormReturn<T> {
  formData: T
  errors: Record<string, string>
  isLoading: boolean
  isSubmitting: boolean
  isDirty: boolean
  isValid: boolean
  setField: (field: keyof T, value: any) => void
  setError: (field: keyof T, error: string) => void
  clearError: (field: keyof T) => void
  reset: (data?: T) => void
  validate: () => boolean
  submit: () => Promise<void>
}

// =============================================================================
// ENVIRONMENT OPTIONS (SHARED ACROSS FORMS)
// =============================================================================

export const ENVIRONMENT_OPTIONS: FormSelectOption[] = [
  { value: 'production', label: 'Production' },
  { value: 'staging', label: 'Staging' },
  { value: 'development', label: 'Development' },
  { value: 'testing', label: 'Testing' }
]

export const ROLE_OPTIONS: FormSelectOption[] = [
  { value: 'USER', label: 'User' },
  { value: 'ADMIN', label: 'Administrator' },
  { value: 'VIEWER', label: 'Viewer' }
]

export const USER_TYPE_OPTIONS: FormSelectOption[] = [
  { value: 'INTERNAL', label: 'Internal' },
  { value: 'EXTERNAL', label: 'External' }
]