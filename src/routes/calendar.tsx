import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { 
  ChevronDown, 
  ChevronUp, 
  Clock, 
  PlayCircle, 
  AlertCircle, 
  CheckCircle,
  CalendarDays,
  RefreshCw,
  PauseCircle,
  Timer,
  History,
  MoreHorizontal,
  Terminal
} from 'lucide-react'
import { 
  fetchCronJobs, 
  fetchCronRuns, 
  formatSchedule, 
  formatRelativeTime, 
  formatNextRun,
  type CronJob 
} from '@/lib/api'

export const Route = createFileRoute('/calendar')({ component: CalendarPage })

interface CronRun {
  id: string
  status: 'success' | 'failure' | 'running' | string
  startedAt: string
  finishedAt?: string | null
  output?: string
  error?: string
}

const statusConfig: Record<string, {
  icon: typeof CheckCircle
  color: string
  bg: string
  glow: string
  label: string
  animate?: boolean
}> = {
  success: {
    icon: CheckCircle,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/15',
    glow: 'shadow-emerald-500/30',
    label: 'Success',
    animate: false,
  },
  failure: {
    icon: AlertCircle,
    color: 'text-red-400',
    bg: 'bg-red-500/15',
    glow: 'shadow-red-500/30',
    label: 'Failed',
    animate: false,
  },
  running: {
    icon: PlayCircle,
    color: 'text-amber-400',
    bg: 'bg-amber-500/15',
    glow: 'shadow-amber-500/30',
    label: 'Running',
    animate: true,
  },
  unknown: {
    icon: Clock,
    color: 'text-slate-400',
    bg: 'bg-slate-700/30',
    glow: 'shadow-slate-500/10',
    label: 'Unknown',
    animate: false,
  },
}

function getStatusConfig(status?: string | null) {
  return statusConfig[status || 'unknown'] || statusConfig.unknown
}

function CountdownTimer({ nextRun }: { nextRun: string | null | undefined }) {
  if (!nextRun) return <span className="text-slate-500">—</span>
  
  const date = new Date(nextRun)
  if (isNaN(date.getTime())) return <span className="text-slate-500">{nextRun}</span>
  
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  
  if (diffMs < 0) {
    return (
      <span className="text-red-400 font-mono text-xs flex items-center gap-1.5">
        <AlertCircle className="h-3.5 w-3.5" />
        Overdue
      </span>
    )
  }
  
  const diffSec = Math.round(diffMs / 1000)
  const diffMin = Math.round(diffSec / 60)
  const diffHour = Math.round(diffMin / 60)
  const diffDay = Math.round(diffHour / 24)
  
  let timeText = ''
  if (diffSec < 60) timeText = `${diffSec}s`
  else if (diffMin < 60) timeText = `${diffMin}m`
  else if (diffHour < 24) timeText = `${diffHour}h`
  else timeText = `${diffDay}d`
  
  const isUrgent = diffMin < 5
  
  return (
    <span className={`font-mono text-xs flex items-center gap-1.5 ${isUrgent ? 'text-amber-400 countdown-pulse' : 'text-cyan-400'}`}>
      <Timer className="h-3.5 w-3.5" />
      in {timeText}
    </span>
  )
}

function RunRow({ run, index }: { run: CronRun; index: number }) {
  const status = getStatusConfig(run.status)
  const Icon = status.icon
  
  return (
    <div 
      className="rounded-xl border border-slate-800/50 bg-slate-900/50 p-4 hover:border-slate-700/50 transition-all duration-300 opacity-0 animate-slide-in-up"
      style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'forwards' }}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className={`p-1.5 rounded-lg ${status.bg} ${status.color}`}>
          <Icon className={`h-4 w-4 ${status.animate ? 'animate-pulse' : ''}`} />
        </div>
        <span className={`text-sm font-medium capitalize ${status.color}`}>
          {run.status}
        </span>
        <span className="text-slate-600">|</span>
        <span className="text-xs text-slate-400 font-mono">{new Date(run.startedAt).toLocaleString()}</span>
        {run.finishedAt && (
          <>
            <span className="text-slate-600">→</span>
            <span className="text-xs text-slate-500 font-mono">{new Date(run.finishedAt).toLocaleString()}</span>
          </>
        )}
      </div>
      
      {(run.output || run.error) && (
        <div className="mt-3 space-y-2">
          {run.output && (
            <div className="mono-block p-3 text-xs text-slate-300 max-h-32 overflow-y-auto">
              <pre className="whitespace-pre-wrap font-mono leading-relaxed">{run.output}</pre>
            </div>
          )}
          {run.error && (
            <div className="mono-block p-3 text-xs text-red-300 border-red-500/20 bg-red-500/5 max-h-32 overflow-y-auto">
              <pre className="whitespace-pre-wrap font-mono leading-relaxed">{run.error}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function JobRow({ 
  job, 
  isExpanded, 
  onToggle,
  runs,
  isLoadingRuns,
  index
}: { 
  job: CronJob
  isExpanded: boolean
  onToggle: () => void
  runs?: CronRun[]
  isLoadingRuns: boolean
  index: number
}) {
  const status = getStatusConfig(job.lastStatus)
  const StatusIcon = status.icon
  
  return (
    <div 
      className="group opacity-0 animate-slide-in-up"
      style={{ animationDelay: `${index * 75}ms`, animationFillMode: 'forwards' }}
    >
      <button
        onClick={onToggle}
        className="w-full text-left transition-all duration-300"
      >
        <div className={`
          relative overflow-hidden rounded-xl border transition-all duration-300
          ${isExpanded 
            ? 'bg-slate-800/50 border-slate-700/50' 
            : 'bg-slate-900/30 border-slate-800/50 hover:border-slate-700/50 hover:bg-slate-800/30'
          }
        `}>
          {/* Status Glow */}
          <div className={`absolute left-0 top-0 bottom-0 w-1 ${status.bg.replace('/15', '/30')} transition-all duration-300 ${isExpanded ? 'opacity-100' : 'opacity-50 group-hover:opacity-100'}`} />
          
          <div className="p-5 pl-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="font-heading font-semibold text-slate-100 truncate group-hover:text-white transition-colors">
                    {job.name}
                  </h3>
                  {!job.enabled && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-700/50 px-2.5 py-0.5 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                      <PauseCircle className="h-3 w-3" />
                      Disabled
                    </span>
                  )}
                </div>
                
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                  <span className="flex items-center gap-1.5 text-slate-400 font-mono text-xs">
                    <Clock className="h-3.5 w-3.5 text-slate-500" />
                    {formatSchedule(job.schedule)}
                  </span>
                  
                  {job.lastRun && (
                    <span className="flex items-center gap-1.5 text-slate-500 font-mono text-xs">
                      <History className="h-3.5 w-3.5" />
                      {formatRelativeTime(job.lastRun)}
                    </span>
                  )}
                  
                  {job.nextRun && (
                    <CountdownTimer nextRun={job.nextRun} />
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <span className={`
                  inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium
                  ${status.bg} ${status.color} ${status.animate ? status.glow : ''}
                  transition-all duration-300
                `}>
                  <StatusIcon className={`h-3.5 w-3.5 ${status.animate ? 'animate-pulse' : ''}`} />
                  <span className="capitalize hidden sm:inline">{job.lastStatus || 'unknown'}</span>
                </span>
                
                <div className={`
                  p-2 rounded-lg transition-all duration-300
                  ${isExpanded ? 'bg-cyan-500/10 text-cyan-400' : 'text-slate-500 group-hover:text-slate-300'}
                `}>
                  {isExpanded ? (
                    <ChevronUp className="h-5 w-5" />
                  ) : (
                    <ChevronDown className="h-5 w-5" />
                  )}
                </div>
              </div>
            </div>
          </div>
          
          {/* Expanded Content */}
          {isExpanded && (
            <div className="border-t border-slate-800/50 bg-slate-950/30 px-5 py-5 pl-6">
              <div className="flex items-center gap-2 mb-4">
                <History className="h-4 w-4 text-slate-500" />
                <h4 className="text-sm font-heading font-medium text-slate-300">Recent Runs</h4>
              </div>
              
              {isLoadingRuns ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="h-6 w-6 animate-spin text-slate-500" />
                </div>
              ) : runs && runs.length > 0 ? (
                <div className="space-y-3">
                  {runs.map((run, i) => (
                    <RunRow key={run.id} run={run} index={i} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500 text-sm">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-slate-800/50 mb-3">
                    <MoreHorizontal className="h-6 w-6 text-slate-600" />
                  </div>
                  <p>No recent runs found</p>
                </div>
              )}
            </div>
          )}
        </div>
      </button>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="relative mb-6">
        <div className="w-20 h-20 rounded-2xl bg-slate-800/50 flex items-center justify-center">
          <CalendarDays className="h-10 w-10 text-slate-600" />
        </div>
        <div className="absolute inset-0 rounded-2xl bg-purple-500/10 blur-xl" />
      </div>
      <h3 className="text-lg font-heading font-semibold text-slate-300 mb-2">No Scheduled Jobs</h3>
      <p className="text-slate-500 text-sm max-w-sm">
        No cron jobs are currently configured. Jobs will appear here once they are scheduled.
      </p>
    </div>
  )
}

function ErrorState({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="relative mb-6">
        <div className="w-20 h-20 rounded-2xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
          <AlertCircle className="h-10 w-10 text-red-400" />
        </div>
        <div className="absolute inset-0 rounded-2xl bg-red-500/10 blur-xl" />
      </div>
      <h3 className="text-lg font-heading font-semibold text-red-400 mb-2">Failed to Load Jobs</h3>
      <p className="text-slate-500 text-sm max-w-sm mb-6">
        {error.message || 'Could not retrieve scheduled jobs. Please try again.'}
      </p>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors text-sm font-medium"
      >
        <RefreshCw className="h-4 w-4" />
        Retry
      </button>
    </div>
  )
}

function CalendarPage() {
  const [expandedJob, setExpandedJob] = useState<string | null>(null)
  
  const jobsQuery = useQuery({
    queryKey: ['cron-jobs'],
    queryFn: fetchCronJobs,
    refetchInterval: 30_000,
  })

  const runsQuery = useQuery({
    queryKey: ['cron-runs', expandedJob],
    queryFn: () => expandedJob ? fetchCronRuns(expandedJob) : Promise.resolve([]),
    enabled: !!expandedJob,
  })

  const toggleExpand = (jobId: string) => {
    setExpandedJob(expandedJob === jobId ? null : jobId)
  }

  const jobs = jobsQuery.data || []
  
  // Calculate stats
  const enabledJobs = jobs.filter(j => j.enabled).length
  const runningJobs = jobs.filter(j => j.lastStatus === 'running').length
  const failedJobs = jobs.filter(j => j.lastStatus === 'failure').length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/20">
              <Terminal className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-2xl font-heading font-bold text-slate-100">Calendar</h2>
              <p className="text-sm text-slate-500 font-mono">
                Schedule and monitor cron jobs
              </p>
            </div>
          </div>
        </div>
        
        <button
          onClick={() => jobsQuery.refetch()}
          disabled={jobsQuery.isFetching}
          className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/50 border border-slate-700 text-sm font-medium text-slate-300 hover:text-purple-400 hover:border-purple-500/30 hover:bg-purple-500/5 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`h-4 w-4 transition-transform ${jobsQuery.isFetching ? 'animate-spin' : 'group-hover:rotate-180'}`} />
          {jobsQuery.isFetching ? 'Syncing...' : 'Refresh'}
        </button>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Jobs', value: jobs.length, color: 'purple' },
          { label: 'Enabled', value: enabledJobs, color: 'emerald' },
          { label: 'Running', value: runningJobs, color: 'amber', animate: runningJobs > 0 },
          { label: 'Failed', value: failedJobs, color: 'red', alert: failedJobs > 0 },
        ].map((stat, i) => (
          <div 
            key={stat.label}
            className={`
              rounded-xl bg-slate-900/50 border p-4 opacity-0 animate-scale-in
              ${stat.alert ? 'border-red-500/30 bg-red-500/5' : 'border-slate-800/50'}
            `}
            style={{ animationDelay: `${i * 50}ms`, animationFillMode: 'forwards' }}
          >
            <div className={`text-2xl font-heading font-bold text-${stat.color}-400 ${stat.animate ? 'animate-pulse' : ''}`}>
              {stat.value}
            </div>
            <div className="text-xs text-slate-500 font-mono uppercase tracking-wider">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Jobs List */}
      <div className="space-y-3">
        {jobsQuery.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div 
                key={i} 
                className="h-24 rounded-xl bg-slate-800/30 shimmer"
                style={{ animationDelay: `${i * 100}ms` }}
              />
            ))}
          </div>
        ) : jobsQuery.error ? (
          <ErrorState error={jobsQuery.error as Error} onRetry={() => jobsQuery.refetch()} />
        ) : jobs.length === 0 ? (
          <EmptyState />
        ) : (
          jobs.map((job, index) => (
            <JobRow 
              key={job.id} 
              job={job} 
              isExpanded={expandedJob === job.id}
              onToggle={() => toggleExpand(job.id)}
              runs={runsQuery.data}
              isLoadingRuns={runsQuery.isLoading && expandedJob === job.id}
              index={index}
            />
          ))
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 pt-4 text-xs text-slate-500 font-mono">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Success</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-red-400" />
          <span>Failed</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <span>Running</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-slate-500" />
          <span>Unknown</span>
        </div>
      </div>
    </div>
  )
}
