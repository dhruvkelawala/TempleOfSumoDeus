import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { fetchActivities, type Activity } from '@/lib/api'
import { Activity as ActivityIcon, AlertCircle, Clock, Code, Search, FileText, RefreshCw, Terminal, Zap, MessageSquare, ChevronDown, User, Bot, Wrench } from 'lucide-react'
import { useEffect, useState, useRef } from 'react'

export const Route = createFileRoute('/activity')({ component: ActivityPage })

const activityConfig: Record<string, { 
  icon: typeof Code
  color: string
  bg: string
  glow: string
  label: string
}> = {
  code: {
    icon: Code,
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/15',
    glow: 'shadow-cyan-500/20',
    label: 'Code Execution',
  },
  search: {
    icon: Search,
    color: 'text-purple-400',
    bg: 'bg-purple-500/15',
    glow: 'shadow-purple-500/20',
    label: 'Search Query',
  },
  read: {
    icon: FileText,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/15',
    glow: 'shadow-emerald-500/20',
    label: 'File Access',
  },
  message: {
    icon: MessageSquare,
    color: 'text-amber-400',
    bg: 'bg-amber-500/15',
    glow: 'shadow-amber-500/20',
    label: 'Message',
  },
  tool: {
    icon: Zap,
    color: 'text-pink-400',
    bg: 'bg-pink-500/15',
    glow: 'shadow-pink-500/20',
    label: 'Tool Call',
  },
  user: {
    icon: User,
    color: 'text-blue-400',
    bg: 'bg-blue-500/15',
    glow: 'shadow-blue-500/20',
    label: 'User',
  },
  assistant: {
    icon: Bot,
    color: 'text-violet-400',
    bg: 'bg-violet-500/15',
    glow: 'shadow-violet-500/20',
    label: 'Assistant',
  },
  cron: {
    icon: Clock,
    color: 'text-orange-400',
    bg: 'bg-orange-500/15',
    glow: 'shadow-orange-500/20',
    label: 'Cron Job',
  },
  default: {
    icon: ActivityIcon,
    color: 'text-slate-400',
    bg: 'bg-slate-700/30',
    glow: 'shadow-slate-500/10',
    label: 'Activity',
  },
}

const roleConfig: Record<string, {
  icon: typeof User
  color: string
  bg: string
  label: string
}> = {
  user: {
    icon: User,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    label: 'User',
  },
  assistant: {
    icon: Bot,
    color: 'text-violet-400',
    bg: 'bg-violet-500/10',
    label: 'Assistant',
  },
  tool: {
    icon: Wrench,
    color: 'text-pink-400',
    bg: 'bg-pink-500/10',
    label: 'Tool',
  },
  toolResult: {
    icon: Wrench,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    label: 'Tool Result',
  },
  default: {
    icon: ActivityIcon,
    color: 'text-slate-400',
    bg: 'bg-slate-700/20',
    label: 'System',
  },
}

function getActivityStyle(type: string) {
  return activityConfig[type.toLowerCase()] || activityConfig.default
}

function getRoleStyle(role: string) {
  return roleConfig[role?.toLowerCase()] || roleConfig.default
}

function formatTimestamp(timestamp: number): { text: string; isNew: boolean } {
  const date = new Date(timestamp)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSec = Math.round(diffMs / 1000)
  const diffMin = Math.round(diffSec / 60)
  const diffHour = Math.round(diffMin / 60)
  const diffDay = Math.round(diffHour / 24)

  if (diffSec < 60) return { text: 'just now', isNew: true }
  if (diffMin < 60) return { text: `${diffMin}m ago`, isNew: diffMin < 5 }
  if (diffHour < 24) return { text: `${diffHour}h ago`, isNew: false }
  if (diffDay < 7) return { text: `${diffDay}d ago`, isNew: false }

  return { text: date.toLocaleDateString(), isNew: false }
}

interface ParsedMetadata {
  sessionFile?: string
  role?: string
}

function parseMetadata(metadata: string | undefined): ParsedMetadata {
  if (!metadata) return {}
  try {
    return JSON.parse(metadata)
  } catch {
    return {}
  }
}

function ActivityRow({ activity, index }: { activity: Activity; index: number }) {
  const style = getActivityStyle(activity.type)
  const Icon = style.icon
  const timeInfo = formatTimestamp(activity.timestamp)
  const rowRef = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(false)
  const metadata = parseMetadata(activity.metadata)
  const roleStyle = getRoleStyle(metadata.role || '')
  const RoleIcon = roleStyle.icon
  
  useEffect(() => {
    if (rowRef.current) {
      rowRef.current.style.animationDelay = `${index * 50}ms`
    }
  }, [index])

  return (
    <div 
      ref={rowRef}
      className="group opacity-0 animate-slide-in-left"
      style={{ animationFillMode: 'forwards' }}
    >
      {/* Main Row - Clickable */}
      <div 
        onClick={() => setExpanded(!expanded)}
        className="flex items-start gap-4 px-5 py-4 hover:bg-slate-800/40 transition-all duration-300 border-l-2 border-transparent hover:border-cyan-500/50 cursor-pointer"
      >
        {/* Icon */}
        <div className={`relative flex-shrink-0 rounded-xl ${style.bg} ${style.color} p-3 transition-all duration-300 group-hover:scale-110 group-hover:${style.glow}`}>
          <Icon className="h-5 w-5" />
          {timeInfo.isNew && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 pt-1">
          <div className="flex items-start justify-between gap-4">
            <p className="text-slate-100 text-sm leading-relaxed group-hover:text-white transition-colors line-clamp-2">
              {activity.description}
            </p>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-mono px-2 py-1 rounded-full ${style.bg} ${style.color} whitespace-nowrap hidden sm:block`}>
                {style.label}
              </span>
              {/* Expand/Collapse Indicator */}
              <ChevronDown 
                className={`h-4 w-4 text-slate-500 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`} 
              />
            </div>
          </div>
          
          <div className="mt-2 flex items-center gap-3 text-xs">
            <div className={`flex items-center gap-1.5 ${timeInfo.isNew ? 'text-emerald-400' : 'text-slate-500'}`}>
              <Clock className="h-3.5 w-3.5" />
              <span className="font-mono">{timeInfo.text}</span>
            </div>
            <span className="text-slate-700">•</span>
            <span className="text-slate-500 font-mono uppercase tracking-wide text-[10px]">{activity.type}</span>
            <span className="text-slate-700">•</span>
            <span className="text-slate-600 font-mono text-[10px]">#{activity.id.toString().slice(-6)}</span>
          </div>
        </div>

        {/* Hover Indicator */}
        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 self-center">
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
        </div>
      </div>

      {/* Expanded Details Panel */}
      <div 
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          expanded ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-5 pb-4 pl-[4.5rem]">
          <div className="rounded-xl bg-slate-900/50 border border-slate-800/50 p-4 space-y-3">
            {/* Full Description */}
            <div>
              <h4 className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-2">
                Full Description
              </h4>
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                {activity.description}
              </p>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/50">
              {/* Role Badge */}
              {metadata.role && (
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Role</span>
                  <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg ${roleStyle.bg} ${roleStyle.color} text-xs font-medium`}>
                    <RoleIcon className="h-3 w-3" />
                    {roleStyle.label}
                  </span>
                </div>
              )}

              {/* Session File */}
              {metadata.sessionFile && (
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Session</span>
                  <span className="text-xs text-cyan-400 font-mono truncate" title={metadata.sessionFile}>
                    {metadata.sessionFile}
                  </span>
                </div>
              )}

              {/* Activity ID */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-slate-500 uppercase">ID</span>
                <span className="text-xs text-slate-400 font-mono">{activity.id}</span>
              </div>

              {/* Timestamp */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-slate-500 uppercase">Time</span>
                <span className="text-xs text-slate-400 font-mono">
                  {new Date(activity.timestamp).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function ActivitySkeleton({ index }: { index: number }) {
  return (
    <div 
      className="flex items-center gap-4 px-5 py-4 shimmer"
      style={{ animationDelay: `${index * 100}ms` }}
    >
      <div className="w-11 h-11 rounded-xl bg-slate-800/50 flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-slate-800/50 rounded w-3/4" />
        <div className="h-3 bg-slate-800/50 rounded w-1/4" />
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="relative mb-6">
        <div className="w-20 h-20 rounded-2xl bg-slate-800/50 flex items-center justify-center">
          <ActivityIcon className="h-10 w-10 text-slate-600" />
        </div>
        <div className="absolute inset-0 rounded-2xl bg-cyan-500/10 blur-xl" />
      </div>
      <h3 className="text-lg font-heading font-semibold text-slate-300 mb-2">No Activities Found</h3>
      <p className="text-slate-500 text-sm max-w-sm">
        The activity feed is currently empty. Activities will appear here when agents perform actions.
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
      <h3 className="text-lg font-heading font-semibold text-red-400 mb-2">Connection Error</h3>
      <p className="text-slate-500 text-sm max-w-sm mb-6">
        {error.message || 'Failed to load activities. Please check your connection and try again.'}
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

function ActivityPage() {
  const activitiesQuery = useQuery({
    queryKey: ['activities'],
    queryFn: () => fetchActivities(20, 0),
    refetchInterval: 30_000,
  })

  const activities = activitiesQuery.data?.activities || []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/20">
              <Terminal className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-2xl font-heading font-bold text-slate-100">Activity Feed</h2>
              <p className="text-sm text-slate-500 font-mono">
                Real-time monitoring of agent actions
              </p>
            </div>
          </div>
        </div>
        
        <button
          onClick={() => activitiesQuery.refetch()}
          disabled={activitiesQuery.isFetching}
          className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/50 border border-slate-700 text-sm font-medium text-slate-300 hover:text-cyan-400 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`h-4 w-4 transition-transform ${activitiesQuery.isFetching ? 'animate-spin' : 'group-hover:rotate-180'}`} />
          {activitiesQuery.isFetching ? 'Syncing...' : 'Refresh'}
        </button>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: activities.length, color: 'cyan' },
          { label: 'Today', value: activities.filter(a => Date.now() - a.timestamp < 86400000).length, color: 'purple' },
          { label: 'Recent', value: activities.filter(a => Date.now() - a.timestamp < 3600000).length, color: 'emerald' },
          { label: 'Types', value: new Set(activities.map(a => a.type)).size, color: 'amber' },
        ].map((stat, i) => (
          <div 
            key={stat.label}
            className="rounded-xl bg-slate-900/50 border border-slate-800/50 p-4 opacity-0 animate-scale-in"
            style={{ animationDelay: `${i * 50}ms`, animationFillMode: 'forwards' }}
          >
            <div className={`text-2xl font-heading font-bold text-${stat.color}-400`}>{stat.value}</div>
            <div className="text-xs text-slate-500 font-mono uppercase tracking-wider">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Activity List */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800/50 bg-slate-900/30">
        {/* Header Row */}
        <div className="flex items-center gap-4 px-5 py-3 border-b border-slate-800/50 bg-slate-900/50">
          <div className="w-11 text-center">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Type</span>
          </div>
          <div className="flex-1">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Description</span>
          </div>
          <div className="hidden sm:block text-right pr-8">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Timestamp</span>
          </div>
        </div>

        {/* Content */}
        {activitiesQuery.isLoading ? (
          <div className="divide-y divide-slate-800/30">
            {Array.from({ length: 5 }).map((_, i) => (
              <ActivitySkeleton key={i} index={i} />
            ))}
          </div>
        ) : activitiesQuery.error ? (
          <ErrorState error={activitiesQuery.error as Error} onRetry={() => activitiesQuery.refetch()} />
        ) : activities.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="divide-y divide-slate-800/30">
            {activities.map((activity, index) => (
              <ActivityRow key={activity.id} activity={activity} index={index} />
            ))}
          </div>
        )}

        {/* Bottom Fade */}
        <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-slate-900/50 to-transparent pointer-events-none" />
      </div>

      {/* Load More Indicator */}
      {activities.length > 0 && (
        <div className="flex justify-center py-4">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
            <div className="w-2 h-2 rounded-full bg-slate-700" />
            <span>Showing {activities.length} activities</span>
          </div>
        </div>
      )}
    </div>
  )
}
