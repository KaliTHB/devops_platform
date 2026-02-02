"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircle, XCircle, Clock, Eye } from "lucide-react"
import { useEffect, useState } from "react"
import { fetchJobExecutions } from "@/lib/api/job-executions" // Hypothetical API function
import { JobExecution } from "@/lib/api/job-executions"


interface JobExecutionHistoryProps {
  jobId: string
}

export function JobExecutionHistory({ jobId }: JobExecutionHistoryProps) {
    const [executions, setExecutions] = useState<JobExecution[]>([])  // Add explicit typing


  useEffect(() => {
    fetchJobExecutions(jobId).then((data) => {
      setExecutions(data)
    })
  }, [jobId])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "failed":
        return <XCircle className="h-4 w-4 text-red-600" />
      case "running":
        return <Clock className="h-4 w-4 text-blue-600" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "completed":
        return "secondary"
      case "failed":
        return "destructive"
      case "running":
        return "default"
      default:
        return "outline"
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Execution History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {executions.map((execution) => (
            <div key={execution.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                {getStatusIcon(execution.status)}
                <div>
                  <div className="font-medium">
                    {execution.started_at}
                    {execution.duration && ` (${execution.duration})`}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Agent: {execution.agent}
                    {execution.exitCode !== null && ` • Exit Code: ${execution.exitCode}`}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={getStatusVariant(execution.status)}>{execution.status}</Badge>
                <Button size="sm" variant="outline">
                  <Eye className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
