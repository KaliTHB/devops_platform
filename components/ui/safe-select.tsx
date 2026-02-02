// components/ui/safe-select.tsx
"use client"

import * as React from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
  metadata?: Record<string, any>
}

interface SafeSelectProps {
  data: any[]
  valueField: string
  labelField: string
  value?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  allowEmpty?: boolean
  emptyLabel?: string
  emptyValue?: string
  renderItem?: (option: SelectOption) => React.ReactNode
  // Error handling props
  noDataMessage?: string
  noDataAction?: {
    label: string
    onClick: () => void
  }
  // Alternative field names to try
  alternativeValueField?: string
  alternativeLabelField?: string
}

/**
 * Validates a single item for use as SelectOption
 */
const validateSelectOption = (
  item: any,
  valueField: string,
  labelField: string,
  alternativeValueField?: string,
  alternativeLabelField?: string
): SelectOption | null => {
  if (!item || typeof item !== "object") {
    return null
  }

  // Try primary fields first, then alternatives
  let value = item[valueField]
  if ((!value || typeof value !== "string" || value.trim() === "") && alternativeValueField) {
    value = item[alternativeValueField]
  }

  let label = item[labelField]
  if ((!label || typeof label !== "string" || label.trim() === "") && alternativeLabelField) {
    label = item[alternativeLabelField]
  }

  // Final validation
  if (!value || typeof value !== "string" || value.trim() === "") {
    console.warn(`Invalid value for SelectOption:`, { item, valueField, alternativeValueField, value })
    return null
  }

  if (!label || typeof label !== "string" || label.trim() === "") {
    console.warn(`Invalid label for SelectOption:`, { item, labelField, alternativeLabelField, label })
    return null
  }

  return {
    value: value.toString().trim(),
    label: label.toString().trim(),
    disabled: item.disabled || false,
    metadata: item,
  }
}

/**
 * Validates an array of items for use in Select components
 */
const validateSelectOptions = (
  items: any[],
  valueField: string,
  labelField: string,
  alternativeValueField?: string,
  alternativeLabelField?: string,
  options?: {
    allowEmpty?: boolean
    emptyLabel?: string
    emptyValue?: string
  }
): SelectOption[] => {
  if (!Array.isArray(items)) {
    console.warn("validateSelectOptions: items is not an array", items)
    return []
  }

  // Filter and validate all items
  const validOptions = items
    .map((item) => validateSelectOption(item, valueField, labelField, alternativeValueField, alternativeLabelField))
    .filter((option): option is SelectOption => option !== null)

  // Remove duplicates by value
  const uniqueOptions = validOptions.filter(
    (option, index, self) => self.findIndex((o) => o.value === option.value) === index
  )

  // Add empty option if no valid options and allowEmpty is true
  if (uniqueOptions.length === 0 && options?.allowEmpty) {
    uniqueOptions.push({
      value: options.emptyValue || "no-options",
      label: options.emptyLabel || "No options available",
      disabled: true,
    })
  }

  return uniqueOptions
}

export function SafeSelect({
  data,
  valueField,
  labelField,
  value,
  onValueChange,
  placeholder,
  disabled,
  className,
  allowEmpty = true,
  emptyLabel,
  emptyValue,
  renderItem,
  noDataMessage,
  noDataAction,
  alternativeValueField,
  alternativeLabelField,
}: SafeSelectProps) {
  const options = React.useMemo(
    () =>
      validateSelectOptions(data, valueField, labelField, alternativeValueField, alternativeLabelField, {
        allowEmpty,
        emptyLabel,
        emptyValue,
      }),
    [data, valueField, labelField, alternativeValueField, alternativeLabelField, allowEmpty, emptyLabel, emptyValue]
  )

  const hasValidOptions = options.length > 0 && !options.every(opt => opt.disabled)

  // If no valid options, show error state
  if (!hasValidOptions && noDataMessage) {
    return (
      <div className="space-y-2">
        <Select disabled>
          <SelectTrigger className={className}>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
        </Select>
        <Alert className="border-orange-200 bg-orange-50">
          <AlertCircle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-800">
            {noDataMessage}
            {noDataAction && (
              <Button
                variant="outline"
                size="sm"
                className="ml-2 h-6 text-xs"
                onClick={noDataAction.onClick}
              >
                <Plus className="mr-1 h-3 w-3" />
                {noDataAction.label}
              </Button>
            )}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <Select value={value || ""} onValueChange={onValueChange} disabled={disabled || !hasValidOptions}>
      <SelectTrigger className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
            {renderItem ? renderItem(option) : option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// Pre-configured components for common use cases
export function ClientSelect(props: Omit<SafeSelectProps, 'valueField' | 'labelField' | 'alternativeValueField' | 'alternativeLabelField'>) {
  return (
    <SafeSelect
      {...props}
      valueField="client_id"
      labelField="name"
      alternativeValueField="uuid"
      alternativeLabelField="clientname"
      noDataMessage="No clients available. Please create a client first."
      noDataAction={{
        label: "Add Client",
        onClick: () => window.location.href = "/clients/create"
      }}
    />
  )
}

export function AgentSelect(props: Omit<SafeSelectProps, 'valueField' | 'labelField' | 'alternativeValueField' | 'alternativeLabelField'>) {
  return (
    <SafeSelect
      {...props}
      valueField="agent_id"
      labelField="agent_name"
      alternativeValueField="id"
      alternativeLabelField="name"
      noDataMessage="No agents available. Please create an agent first."
      noDataAction={{
        label: "Add Agent",
        onClick: () => window.location.href = "/agents/create"
      }}
    />
  )
}

export function JobSelect(props: Omit<SafeSelectProps, 'valueField' | 'labelField' | 'alternativeValueField' | 'alternativeLabelField'>) {
  return (
    <SafeSelect
      {...props}
      valueField="id"
      labelField="job_name"
      alternativeValueField="job_id"
      alternativeLabelField="name"
      noDataMessage="No jobs available. Please create a job first."
      noDataAction={{
        label: "Add Job",
        onClick: () => window.location.href = "/jobs/create"
      }}
    />
  )
}

export function UserSelect(props: Omit<SafeSelectProps, 'valueField' | 'labelField' | 'alternativeValueField' | 'alternativeLabelField'>) {
  return (
    <SafeSelect
      {...props}
      valueField="id"
      labelField="name"
      alternativeValueField="user_id"
      alternativeLabelField="username"
      noDataMessage="No users available. Please create a user first."
      noDataAction={{
        label: "Add User",
        onClick: () => window.location.href = "/admin/users/create"
      }}
    />
  )
}

// Migration utility to help identify problematic selects
export const validateExistingSelectData = (componentName: string, data: any[], valueField: string, labelField: string) => {
  console.group(` Select Data Validation: ${componentName}`)
  console.log("Total items:", data?.length || 0)
  
  if (!Array.isArray(data)) {
    console.warn(" Data is not an array:", data)
    console.groupEnd()
    return
  }

  const issues: string[] = []
  
  data.forEach((item, index) => {
    if (!item) {
      issues.push(`Item ${index}: null/undefined`)
      return
    }
    
    const value = item[valueField]
    const label = item[labelField]
    
    if (!value || value === "" || (typeof value === "string" && value.trim() === "")) {
      issues.push(`Item ${index}: Invalid value "${value}" (field: ${valueField})`)
    }
    
    if (!label || label === "" || (typeof label === "string" && label.trim() === "")) {
      issues.push(`Item ${index}: Invalid label "${label}" (field: ${labelField})`)
    }
  })
  
  if (issues.length > 0) {
    console.warn(" Issues found:", issues)
    console.log(" Recommend using SafeSelect component")
  } else {
    console.log(" All data is valid")
  }
  
  console.groupEnd()
}

// HOC to wrap existing Select components during migration
export function withSelectValidation<T extends object>(
  Component: React.ComponentType<T>,
  displayName?: string
) {
  const WrappedComponent = (props: T) => {
    return <Component {...props} />
  }
  
  WrappedComponent.displayName = `withSelectValidation(${displayName || Component.displayName || Component.name})`
  return WrappedComponent
}