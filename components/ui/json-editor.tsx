// components/ui/json-editor.tsx - Complete JSON Editor Component
"use client"

import React, { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Play, 
  RotateCcw, 
  Download, 
  Upload, 
  AlertTriangle, 
  CheckCircle, 
  Copy,
  FileJson,
  Maximize2,
  Minimize2
} from 'lucide-react'
import { toast } from 'sonner'

interface JsonEditorProps {
  value: any
  onChange: (value: any) => void
  schema?: any
  height?: string
  showToolbar?: boolean
  showValidation?: boolean
  allowImportExport?: boolean
  readOnly?: boolean
  placeholder?: string
  className?: string
}

export function JsonEditor({
  value,
  onChange,
  schema,
  height = '400px',
  showToolbar = true,
  showValidation = true,
  allowImportExport = true,
  readOnly = false,
  placeholder = 'Enter JSON here...',
  className = ''
}: JsonEditorProps) {
  const [jsonText, setJsonText] = useState('')
  const [isValid, setIsValid] = useState(true)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showPreview, setShowPreview] = useState(false)

  // Initialize JSON text from value
  useEffect(() => {
    try {
      if (value && typeof value === 'object') {
        setJsonText(JSON.stringify(value, null, 2))
      } else if (typeof value === 'string') {
        setJsonText(value)
      } else {
        setJsonText('')
      }
    } catch (error) {
      console.error('Error initializing JSON text:', error)
      setJsonText('')
    }
  }, [value])

  // Validate JSON and update parent
  const validateAndUpdateJson = useCallback((text: string) => {
    try {
      if (!text.trim()) {
        setIsValid(true)
        setValidationError(null)
        onChange(null)
        return
      }

      const parsed = JSON.parse(text)
      setIsValid(true)
      setValidationError(null)
      onChange(parsed)
    } catch (error) {
      setIsValid(false)
      setValidationError(error instanceof Error ? error.message : 'Invalid JSON')
      // Don't call onChange with invalid JSON
    }
  }, [onChange])

  // Handle text change
  const handleTextChange = (newText: string) => {
    setJsonText(newText)
    validateAndUpdateJson(newText)
  }

  // Format JSON
  const formatJson = () => {
    try {
      if (jsonText.trim()) {
        const parsed = JSON.parse(jsonText)
        const formatted = JSON.stringify(parsed, null, 2)
        setJsonText(formatted)
        validateAndUpdateJson(formatted)
        toast.success('JSON formatted successfully')
      }
    } catch (error) {
      toast.error('Cannot format invalid JSON')
    }
  }

  // Minify JSON
  const minifyJson = () => {
    try {
      if (jsonText.trim()) {
        const parsed = JSON.parse(jsonText)
        const minified = JSON.stringify(parsed)
        setJsonText(minified)
        validateAndUpdateJson(minified)
        toast.success('JSON minified successfully')
      }
    } catch (error) {
      toast.error('Cannot minify invalid JSON')
    }
  }

  // Reset to initial value
  const resetJson = () => {
    try {
      if (value && typeof value === 'object') {
        const reset = JSON.stringify(value, null, 2)
        setJsonText(reset)
        validateAndUpdateJson(reset)
        toast.success('JSON reset to original')
      }
    } catch (error) {
      toast.error('Error resetting JSON')
    }
  }

  // Copy to clipboard
  const copyToClipboard = () => {
    navigator.clipboard.writeText(jsonText)
    toast.success('JSON copied to clipboard')
  }

  // Export JSON
  const exportJson = () => {
    try {
      const blob = new Blob([jsonText], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'config.json'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('JSON exported successfully')
    } catch (error) {
      toast.error('Error exporting JSON')
    }
  }

  // Import JSON
  const importJson = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = (event) => {
          const content = event.target?.result as string
          try {
            JSON.parse(content) // Validate
            setJsonText(content)
            validateAndUpdateJson(content)
            toast.success('JSON imported successfully')
          } catch (error) {
            toast.error('Invalid JSON file')
          }
        }
        reader.readAsText(file)
      }
    }
    input.click()
  }

  // Get validation status
  const getValidationStatus = () => {
    if (!showValidation) return null
    
    if (!jsonText.trim()) {
      return (
        <Badge variant="secondary" className="gap-1">
          <FileJson className="h-3 w-3" />
          Empty
        </Badge>
      )
    }
    
    if (isValid) {
      return (
        <Badge variant="default" className="gap-1 bg-green-500">
          <CheckCircle className="h-3 w-3" />
          Valid JSON
        </Badge>
      )
    } else {
      return (
        <Badge variant="destructive" className="gap-1">
          <AlertTriangle className="h-3 w-3" />
          Invalid JSON
        </Badge>
      )
    }
  }

  const editorClass = isFullscreen 
    ? 'fixed inset-0 z-50 bg-white' 
    : className

  return (
    <div className={editorClass}>
      <Card className="h-full">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CardTitle className="text-sm font-medium">JSON Configuration</CardTitle>
              {getValidationStatus()}
            </div>
            
            <div className="flex items-center gap-1">
              {showToolbar && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={formatJson}
                    disabled={readOnly || !isValid}
                    title="Format JSON"
                  >
                    <Play className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={copyToClipboard}
                    title="Copy to clipboard"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={resetJson}
                    disabled={readOnly}
                    title="Reset to original"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                  
                  {allowImportExport && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={importJson}
                        disabled={readOnly}
                        title="Import JSON file"
                      >
                        <Upload className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={exportJson}
                        title="Export JSON file"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsFullscreen(!isFullscreen)}
                    title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-4 w-4" />
                    ) : (
                      <Maximize2 className="h-4 w-4" />
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-0">
          <Tabs value={showPreview ? 'preview' : 'editor'} className="h-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger 
                value="editor" 
                onClick={() => setShowPreview(false)}
              >
                Editor
              </TabsTrigger>
              <TabsTrigger 
                value="preview" 
                onClick={() => setShowPreview(true)}
                disabled={!isValid}
              >
                Preview
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="editor" className="mt-0">
              <div className="relative">
                <textarea
                  value={jsonText}
                  onChange={(e) => handleTextChange(e.target.value)}
                  placeholder={placeholder}
                  readOnly={readOnly}
                  className={`
                    w-full font-mono text-sm
                    border-0 resize-none focus:outline-none
                    bg-slate-50 p-4
                    ${readOnly ? 'bg-slate-100 text-slate-600' : ''}
                  `}
                  style={{ height }}
                />
                
                {validationError && (
                  <Alert className="m-4 mb-0">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>JSON Error:</strong> {validationError}
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="preview" className="mt-0">
              <div 
                className="p-4 bg-slate-50 overflow-auto font-mono text-sm"
                style={{ height }}
              >
                {isValid && jsonText ? (
                  <pre className="whitespace-pre-wrap">
                    {JSON.stringify(JSON.parse(jsonText), null, 2)}
                  </pre>
                ) : (
                  <div className="text-slate-500 text-center mt-8">
                    No valid JSON to preview
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}