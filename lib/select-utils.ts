// lib/select-utils.ts
// Universal utility for validating Select component data

import React from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

/**
 * Validates and filters data for use in Select components
 * Ensures no empty strings are passed to SelectItem value props
 */
export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
  metadata?: Record<string, any>
}

/**
 * Validates a single item for use as SelectOption
 */
export const validateSelectOption = (
  item: any, 
  valueField: string, 
  labelField: string
): SelectOption | null => {
  // Check if item exists
  if (!item || typeof item !== 'object') {
    return null
  }

  // Extract and validate value
  const value = item[valueField]
  if (!value || typeof value !== 'string' || value.trim() === '') {
    console.warn(`Invalid value for SelectOption:`, { item, valueField, value })
    return null
  }

  // Extract and validate label
  const label = item[labelField]
  if (!label || typeof label !== 'string' || label.trim() === '') {
    console.warn(`Invalid label for SelectOption:`, { item, labelField, label })
    return null
  }

  return {
    value: value.trim(),
    label: label.trim(),
    disabled: item.disabled || false,
    metadata: item
  }
}

/**
 * Validates an array of items for use in Select components
 */
export const validateSelectOptions = (
  items: any[], 
  valueField: string, 
  labelField: string,
  options?: {
    allowEmpty?: boolean
    emptyLabel?: string
    emptyValue?: string
  }
): SelectOption[] => {
  if (!Array.isArray(items)) {
    console.warn('validateSelectOptions: items is not an array', items)
    return []
  }

  // Filter and validate all items
  const validOptions = items
    .map(item => validateSelectOption(item, valueField, labelField))
    .filter((option): option is SelectOption => option !== null)

  // Add empty option if no valid options and allowEmpty is true
  if (validOptions.length === 0 && options?.allowEmpty) {
    validOptions.push({
      value: options.emptyValue || "no-options",
      label: options.emptyLabel || "No options available",
      disabled: true
    })
  }

  return validOptions
}

/**
 * Validates clients data specifically
 */
export const validateClientOptions = (clients: any[]): SelectOption[] => {
  const primaryOptions = validateSelectOptions(clients, 'client_id', 'name', {
    allowEmpty: true,
    emptyLabel: 'No clients available',
    emptyValue: 'no-clients'
  })

  // Also try alternative field names
  const alternativeOptions = validateSelectOptions(clients, 'uuid', 'clientname', {
    allowEmpty: false
  })

  // Combine and remove duplicates
  const allOptions = [...primaryOptions, ...alternativeOptions]
  return allOptions.filter((option, index, self) => 
    // Remove duplicates by value
    self.findIndex(o => o.value === option.value) === index
  )
}

/**
 * Validates agents data specifically
 */
export const validateAgentOptions = (agents: any[]): SelectOption[] => {
  const primaryOptions = validateSelectOptions(agents, 'agent_id', 'agent_name', {
    allowEmpty: true,
    emptyLabel: 'No agents available', 
    emptyValue: 'no-agents'
  })

  // Also try alternative field names
  const alternativeOptions = validateSelectOptions(agents, 'id', 'name', {
    allowEmpty: false
  })

  // Combine and remove duplicates
  const allOptions = [...primaryOptions, ...alternativeOptions]
  return allOptions.filter((option, index, self) => 
    // Remove duplicates by value
    self.findIndex(o => o.value === option.value) === index
  )
}

/**
 * Validates jobs data specifically
 */
export const validateJobOptions = (jobs: any[]): SelectOption[] => {
  const primaryOptions = validateSelectOptions(jobs, 'id', 'job_name', {
    allowEmpty: true,
    emptyLabel: 'No jobs available',
    emptyValue: 'no-jobs'
  })

  // Also try alternative field names
  const alternativeOptions = validateSelectOptions(jobs, 'job_id', 'name', {
    allowEmpty: false
  })

  // Combine and remove duplicates
  const allOptions = [...primaryOptions, ...alternativeOptions]
  return allOptions.filter((option, index, self) => 
    // Remove duplicates by value
    self.findIndex(o => o.value === option.value) === index
  )
}

/**
 * Validates users data specifically
 */
export const validateUserOptions = (users: any[]): SelectOption[] => {
  const options = validateSelectOptions(users, 'id', 'name', {
    allowEmpty: true,
    emptyLabel: 'No users available',
    emptyValue: 'no-users'
  })

  return options.map(option => ({
    ...option,
    // Convert numeric IDs to strings for user data
    value: option.value.toString()
  }))
}

/**
 * Safe Select component wrapper that automatically validates data
 */
interface SafeSelectProps {
  data: any[]
  valueField: string
  labelField: string
  value?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  renderItem?: (option: SelectOption) => React.ReactNode
}


/**
 * Debug function to identify problematic data
 */
export const debugSelectData = (data: any[], valueField: string, labelField: string): void => {
  console.group(' Select Data Debug')
  console.log('Total items:', data.length)
  
  const issues: string[] = []
  
  data.forEach((item, index) => {
    if (!item) {
      issues.push(`Item ${index}: null/undefined`)
      return
    }
    
    const value = item[valueField]
    const label = item[labelField]
    
    if (!value || value === '' || (typeof value === 'string' && value.trim() === '')) {
      issues.push(`Item ${index}: Invalid value "${value}" (field: ${valueField})`)
    }
    
    if (!label || label === '' || (typeof label === 'string' && label.trim() === '')) {
      issues.push(`Item ${index}: Invalid label "${label}" (field: ${labelField})`)
    }
  })
  
  if (issues.length > 0) {
    console.warn(' Issues found:', issues)
  } else {
    console.log(' All data is valid')
  }
  
  console.groupEnd()
}