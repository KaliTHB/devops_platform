"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Checkbox } from "@/components/ui/checkbox"
import { Filter, Plus, X, Search, Check } from "lucide-react"

export interface FilterColumn {
  key: string
  label: string
  type: 'text' | 'select' | 'multiselect' | 'number'
  options?: Array<{ value: string; label: string; count?: number }>
  placeholder?: string
}

export interface FilterValue {
  column: string
  operator: string
  value: any
  label?: string
}

interface DynamicFilterProps {
  columns: FilterColumn[]
  filters: FilterValue[]
  onFiltersChange: (filters: FilterValue[]) => void
  data?: any[] // Optional: for auto-generating filter options
  className?: string
}

const textOperators = [
  { value: 'contains', label: 'Contains' },
  { value: 'equals', label: 'Equals' },
  { value: 'startsWith', label: 'Starts with' },
  { value: 'endsWith', label: 'Ends with' },
  { value: 'notEquals', label: 'Does not equal' }
]

const numberOperators = [
  { value: 'equals', label: 'Equals' },
  { value: 'greaterThan', label: 'Greater than' },
  { value: 'lessThan', label: 'Less than' },
  { value: 'greaterThanOrEqual', label: 'Greater than or equal' },
  { value: 'lessThanOrEqual', label: 'Less than or equal' },
  { value: 'notEquals', label: 'Does not equal' }
]

const selectOperators = [
  { value: 'equals', label: 'Is' },
  { value: 'notEquals', label: 'Is not' }
]

const multiselectOperators = [
  { value: 'contains', label: 'Contains any' },
  { value: 'containsAll', label: 'Contains all' },
  { value: 'notContains', label: 'Does not contain' }
]

export function DynamicFilter({ 
  columns, 
  filters, 
  onFiltersChange, 
  data,
  className = ""
}: DynamicFilterProps) {
  const [isAddingFilter, setIsAddingFilter] = useState(false)
  const [newFilter, setNewFilter] = useState<Partial<FilterValue>>({})

  const getOperators = (type: string) => {
    switch (type) {
      case 'text':
        return textOperators
      case 'number':
        return numberOperators
      case 'select':
        return selectOperators
      case 'multiselect':
        return multiselectOperators
      default:
        return textOperators
    }
  }

  const addFilter = () => {
    if (newFilter.column && newFilter.operator && newFilter.value !== undefined) {
      const column = columns.find(c => c.key === newFilter.column)
      const operator = getOperators(column?.type || 'text').find(o => o.value === newFilter.operator)
      
      const filterLabel = `${column?.label} ${operator?.label} ${
        Array.isArray(newFilter.value) ? newFilter.value.join(', ') : newFilter.value
      }`

      const filter: FilterValue = {
        column: newFilter.column,
        operator: newFilter.operator,
        value: newFilter.value,
        label: filterLabel
      }

      onFiltersChange([...filters, filter])
      setNewFilter({})
      setIsAddingFilter(false)
    }
  }

  const removeFilter = (index: number) => {
    const updatedFilters = filters.filter((_, i) => i !== index)
    onFiltersChange(updatedFilters)
  }

  const clearAllFilters = () => {
    onFiltersChange([])
  }

  const renderValueInput = () => {
    if (!newFilter.column) return null

    const column = columns.find(c => c.key === newFilter.column)
    if (!column) return null

    switch (column.type) {
      case 'text':
        return (
          <Input
            placeholder={column.placeholder || 'Enter value...'}
            value={newFilter.value || ''}
            onChange={(e) => setNewFilter({ ...newFilter, value: e.target.value })}
            className="w-48"
          />
        )

      case 'number':
        return (
          <Input
            type="number"
            placeholder={column.placeholder || 'Enter number...'}
            value={newFilter.value || ''}
            onChange={(e) => setNewFilter({ ...newFilter, value: parseFloat(e.target.value) || '' })}
            className="w-32"
          />
        )

      case 'select':
        return (
          <Select
            value={newFilter.value || ''}
            onValueChange={(value) => setNewFilter({ ...newFilter, value })}
          >
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Select option..." />
            </SelectTrigger>
            <SelectContent>
              {column.options?.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                  {option.count && (
                    <span className="text-muted-foreground ml-2">({option.count})</span>
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )

      case 'multiselect':
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-48 justify-start">
                {Array.isArray(newFilter.value) && newFilter.value.length > 0
                  ? `${newFilter.value.length} selected`
                  : 'Select options...'
                }
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-48 p-2">
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {column.options?.map((option) => (
                  <div key={option.value} className="flex items-center space-x-2">
                    <Checkbox
                      id={option.value}
                      checked={(newFilter.value || []).includes(option.value)}
                      onCheckedChange={(checked) => {
                        const currentValues = Array.isArray(newFilter.value) ? newFilter.value : []
                        if (checked) {
                          setNewFilter({ 
                            ...newFilter, 
                            value: [...currentValues, option.value] 
                          })
                        } else {
                          setNewFilter({ 
                            ...newFilter, 
                            value: currentValues.filter(v => v !== option.value) 
                          })
                        }
                      }}
                    />
                    <label
                      htmlFor={option.value}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer flex-1"
                    >
                      {option.label}
                      {option.count && (
                        <span className="text-muted-foreground ml-2">({option.count})</span>
                      )}
                    </label>
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )

      default:
        return null
    }
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Active Filters */}
      {filters.length > 0 && (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-sm font-medium text-muted-foreground">Filters:</span>
          {filters.map((filter, index) => (
            <Badge key={index} variant="secondary" className="pr-1">
              {filter.label}
              <Button
                variant="ghost"
                size="sm"
                className="h-4 w-4 p-0 ml-2 hover:bg-destructive hover:text-destructive-foreground"
                onClick={() => removeFilter(index)}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
            className="text-muted-foreground hover:text-foreground"
          >
            Clear all
          </Button>
        </div>
      )}

      {/* Add Filter Section */}
      {isAddingFilter ? (
        <div className="flex flex-wrap gap-3 items-end p-4 border rounded-lg bg-muted/50">
          <div className="space-y-2">
            <label className="text-sm font-medium">Column</label>
            <Select
              value={newFilter.column || ''}
              onValueChange={(value) => setNewFilter({ column: value, operator: '', value: '' })}
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Select column" />
              </SelectTrigger>
              <SelectContent>
                {columns.map((column) => (
                  <SelectItem key={column.key} value={column.key}>
                    {column.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {newFilter.column && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Operator</label>
              <Select
                value={newFilter.operator || ''}
                onValueChange={(value) => setNewFilter({ ...newFilter, operator: value, value: '' })}
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Select operator" />
                </SelectTrigger>
                <SelectContent>
                  {getOperators(columns.find(c => c.key === newFilter.column)?.type || 'text').map((op) => (
                    <SelectItem key={op.value} value={op.value}>
                      {op.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {newFilter.column && newFilter.operator && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Value</label>
              {renderValueInput()}
            </div>
          )}

          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={addFilter}
              disabled={!newFilter.column || !newFilter.operator || newFilter.value === undefined || newFilter.value === ''}
            >
              <Check className="h-4 w-4 mr-1" />
              Add
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setIsAddingFilter(false)
                setNewFilter({})
              }}
            >
              <X className="h-4 w-4 mr-1" />
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsAddingFilter(true)}
          className="w-fit"
        >
          <Plus className="h-4 w-4 mr-1" />
          Add Filter
        </Button>
      )}
    </div>
  )
}