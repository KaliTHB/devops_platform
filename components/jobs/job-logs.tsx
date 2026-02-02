"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Download, RefreshCw } from "lucide-react"
import { useState } from "react"
import { fetchJobLogs } from "@/lib/api/jobLogs" // Assuming this is the API function to fetch logs

interface JobLogsProps {
  jobId: string
  executionId?: string
}

export function JobLogs({ jobId, executionId }: JobLogsProps) {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [logs, setLogs] = useState<any[]>([])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    // Fetch logs from API
    const fetchedLogs = await fetchJobLogs(jobId, { executionId })
    setLogs(fetchedLogs.logs)
    setIsRefreshing(false)
  }

  const handleDownload = () => {
    const logText = logs.map((log) => `[${log.timestamp}] ${log.level}: ${log.message}`).join("\n")
    const blob = new Blob([logText], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `job-${jobId}-logs.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const getLevelColor = (level: string) => {
    switch (level) {
      case "ERROR":
        return "text-red-600"
      case "WARN":
        return "text-yellow-600"
      case "INFO":
        return "text-blue-600"
      default:
        return "text-gray-600"
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Job Logs</CardTitle>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
              <RefreshCw className={`h-3 w-3 ${isRefreshing ? "animate-spin" : ""}`} />
            </Button>
            <Button size="sm" variant="outline" onClick={handleDownload}>
              <Download className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-96 w-full">
          <div className="space-y-1 font-mono text-sm">
            {logs.map((log, index) => (
              <div key={index} className="flex gap-2 py-1">
                <span className="text-gray-500 shrink-0">{log.timestamp}</span>
                <span className={`shrink-0 font-medium ${getLevelColor(log.level)}`}>[{log.level}]</span>
                <span className="break-all">{log.message}</span>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
