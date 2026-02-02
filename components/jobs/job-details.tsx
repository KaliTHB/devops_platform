import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Briefcase, Play, Square, Edit, Trash2, Copy, Calendar, Server, User, RotateCcw } from "lucide-react"
import Link from "next/link"

interface Job {
  id: string
  job_name: string
  description: string
  command: string
  agent_id: string
  agent_name?: string
  status: "pending" | "running" | "completed" | "failed" | "cancelled"
  priority: "critical" | "high" | "medium" | "low"
  lastRun: string | null
  nextRun: string | null
  duration: string | null
  exitCode: number | null
  createdBy: string
  createdAt: string
  isScheduled: boolean
  cronPattern?: string
  timezone?: string
  tags?: string[]
  timeout: number
  retries: number
}

interface JobDetailsProps {
  job: Job
}

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800",
  running: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
  cancelled: "bg-gray-100 text-gray-800",
}

const priorityColors = {
  critical: "bg-red-100 text-red-800",
  high: "bg-orange-100 text-orange-800",
  medium: "bg-yellow-100 text-yellow-800",
  low: "bg-gray-100 text-gray-800",
}

export function JobDetails({ job }: JobDetailsProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 p-2 rounded-lg">
              <Briefcase className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <CardTitle className="text-2xl">{job.job_name}</CardTitle>
              <p className="text-gray-600 mt-1">{job.description}</p>
              <div className="flex items-center gap-2 mt-2">
                <Badge className={statusColors[job.status]}>{job.status}</Badge>
                <Badge className={priorityColors[job.priority]}>{job.priority}</Badge>
                {job.isScheduled && (
                  <Badge variant="outline">
                    <Calendar className="h-3 w-3 mr-1" />
                    Scheduled
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Play className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm">
              <Square className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm">
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Link href={`/jobs/${job.id}/edit`}>
              <Button variant="outline" size="sm">
                <Edit className="h-4 w-4" />
              </Button>
            </Link>
            <Button variant="outline" size="sm">
              <Copy className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 bg-transparent">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div>
            <h3 className="font-medium text-gray-900 mb-2">Execution Info</h3>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Agent:</span>
                <span className="flex items-center gap-1">
                  <Server className="h-3 w-3" />
                  {job.agent_name || job.agent_id}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Last Run:</span>
                <span>{job.lastRun ? new Date(job.lastRun).toLocaleString() : "Never"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Duration:</span>
                <span>{job.duration || "N/A"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Exit Code:</span>
                <span className={job.exitCode === 0 ? "text-green-600" : job.exitCode !== null ? "text-red-600" : ""}>
                  {job.exitCode !== null ? job.exitCode : "N/A"}
                </span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-medium text-gray-900 mb-2">Schedule</h3>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Scheduled:</span>
                <span>{job.isScheduled ? "Yes" : "No"}</span>
              </div>
              {job.isScheduled && (
                <>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Pattern:</span>
                    <span className="font-mono text-xs">{job.cronPattern}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Timezone:</span>
                    <span>{job.timezone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Next Run:</span>
                    <span>{job.nextRun ? new Date(job.nextRun).toLocaleString() : "N/A"}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div>
            <h3 className="font-medium text-gray-900 mb-2">Configuration</h3>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Timeout:</span>
                <span>{job.timeout}s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Max Retries:</span>
                <span>{job.retries}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Created:</span>
                <span>{new Date(job.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Created By:</span>
                <span className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  {job.createdBy.split("@")[0]}
                </span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-medium text-gray-900 mb-2">Tags</h3>
            <div className="flex flex-wrap gap-1">
              {job.tags?.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              )) || <span className="text-sm text-gray-500">No tags</span>}
            </div>
          </div>
        </div>

        {/* Command */}
        <div>
          <h3 className="font-medium text-gray-900 mb-2">Command</h3>
          <div className="bg-gray-50 rounded-md p-4">
            <code className="text-sm text-gray-800 font-mono whitespace-pre-wrap">{job.command}</code>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
