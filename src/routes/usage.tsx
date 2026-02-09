import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { 
  BarChart3, 
  ArrowRight, 
  RefreshCw, 
  TrendingUp, 
  Coins, 
  Layers, 
  Database,
  Cpu,
  HardDrive,
  Zap,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Search,
  Clock,
  Flame
} from 'lucide-react'
import { useState, useMemo } from 'react'
import { fetchUsage, formatCost, formatTokens, formatDateRange, type UsageResponse } from '@/lib/api'

export const Route = createFileRoute('/usage')({ component: UsagePage })

// Helper to get color based on model name
function getModelColor(model: string): string {
  const modelLower = model.toLowerCase()
  if (modelLower.includes('claude')) return 'cyan'
  if (modelLower.includes('gpt')) return 'emerald'
  if (modelLower.includes('gemini')) return 'amber'
  if (modelLower.includes('deepseek')) return 'purple'
  if (modelLower.includes('llama')) return 'rose'
  return 'slate'
}

// Stat Card Component
function StatCard({ 
  label, 
  value, 
  subValue,
  icon: Icon, 
  color,
  delay = 0,
  large = false
}: { 
  label: string
  value: string
  subValue?: string
  icon: typeof BarChart3
  color: 'rose' | 'cyan' | 'purple' | 'emerald' | 'amber'
  delay?: number
  large?: boolean
}) {
  const colorClasses = {
    rose: {
      bg: 'bg-rose-500/15',
      text: 'text-rose-400',
      border: 'border-rose-500/20',
      glow: 'shadow-rose-500/20',
    },
    cyan: {
      bg: 'bg-cyan-500/15',
      text: 'text-cyan-400',
      border: 'border-cyan-500/20',
      glow: 'shadow-cyan-500/20',
    },
    purple: {
      bg: 'bg-purple-500/15',
      text: 'text-purple-400',
      border: 'border-purple-500/20',
      glow: 'shadow-purple-500/20',
    },
    emerald: {
      bg: 'bg-emerald-500/15',
      text: 'text-emerald-400',
      border: 'border-emerald-500/20',
      glow: 'shadow-emerald-500/20',
    },
    amber: {
      bg: 'bg-amber-500/15',
      text: 'text-amber-400',
      border: 'border-amber-500/20',
      glow: 'shadow-amber-500/20',
    },
  }

  const colors = colorClasses[color]

  return (
    <div 
      className={`
        relative overflow-hidden rounded-2xl border ${colors.border} bg-slate-900/50 
        transition-all duration-300 hover:border-${color}-500/40 hover:${colors.glow}
        opacity-0 animate-slide-in-up
        ${large ? 'p-6 lg:p-8' : 'p-5'}
      `}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      {/* Background glow */}
      <div className={`absolute -top-10 -right-10 w-32 h-32 ${colors.bg} rounded-full blur-3xl opacity-50`} />
      
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-3">
          <div className={`p-2 rounded-xl ${colors.bg} ${colors.text}`}>
            <Icon className={large ? 'h-6 w-6' : 'h-5 w-5'} />
          </div>
          <span className="text-xs text-slate-500 font-mono uppercase tracking-wider">{label}</span>
        </div>
        <div className={`font-mono font-bold ${colors.text} ${large ? 'text-4xl lg:text-5xl' : 'text-2xl'}`}>
          {value}
        </div>
        {subValue && (
          <div className="mt-2 text-sm text-slate-500 font-mono">
            {subValue}
          </div>
        )}
      </div>
    </div>
  )
}

// Token Breakdown Component
function TokenBreakdown({ totals, delay = 0 }: { totals: UsageResponse['totals']; delay?: number }) {
  const breakdown = [
    { label: 'Input', value: totals.input, cost: totals.inputCost, color: 'cyan', icon: Layers },
    { label: 'Output', value: totals.output, cost: totals.outputCost, color: 'purple', icon: Zap },
    { label: 'Cache Read', value: totals.cacheRead, cost: totals.cacheReadCost, color: 'emerald', icon: Database },
    { label: 'Cache Write', value: totals.cacheWrite, cost: totals.cacheWriteCost, color: 'amber', icon: HardDrive },
  ]

  return (
    <div 
      className="rounded-2xl border border-slate-800/50 bg-slate-900/50 p-6 opacity-0 animate-slide-in-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      <h3 className="text-sm font-heading font-semibold text-slate-200 mb-4 flex items-center gap-2">
        <Layers className="h-4 w-4 text-rose-400" />
        Token Breakdown
      </h3>
      <div className="space-y-3">
        {breakdown.map((item) => (
          <div key={item.label} className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-1.5 rounded-lg bg-${item.color}-500/10 text-${item.color}-400`}>
                <item.icon className="h-3.5 w-3.5" />
              </div>
              <span className="text-sm text-slate-400">{item.label}</span>
            </div>
            <div className="text-right">
              <span className="text-sm font-mono text-slate-200">{formatTokens(item.value)}</span>
              <span className="ml-3 text-xs font-mono text-slate-500">{formatCost(item.cost)}</span>
            </div>
          </div>
        ))}
      </div>
      
      {/* Progress bars */}
      <div className="mt-5 space-y-2">
        {breakdown.map((item) => {
          const pct = totals.totalTokens > 0 ? (item.value / totals.totalTokens) * 100 : 0
          if (pct < 1) return null
          return (
            <div key={`bar-${item.label}`} className="flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className={`h-full bg-${item.color}-500 rounded-full`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-[10px] font-mono text-slate-500 w-8 text-right">{Math.round(pct)}%</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// By Model Table Component
function ByModelTable({ byModel, delay = 0 }: { byModel: UsageResponse['aggregates']['byModel']; delay?: number }) {
  const [expanded, setExpanded] = useState(false)
  const sortedModels = [...byModel].sort((a, b) => b.totals.totalCost - a.totals.totalCost)
  const displayModels = expanded ? sortedModels : sortedModels.slice(0, 5)
  
  const totalCost = sortedModels.reduce((sum, m) => sum + m.totals.totalCost, 0)

  return (
    <div 
      className="rounded-2xl border border-slate-800/50 bg-slate-900/50 p-6 opacity-0 animate-slide-in-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-heading font-semibold text-slate-200 flex items-center gap-2">
          <Cpu className="h-4 w-4 text-rose-400" />
          By Model
        </h3>
        <span className="text-xs font-mono text-slate-500">{sortedModels.length} models</span>
      </div>
      
      <div className="space-y-2">
        {displayModels.map((model) => {
          const color = getModelColor(model.model || '')
          const costPct = totalCost > 0 ? (model.totals.totalCost / totalCost) * 100 : 0
          
          return (
            <div 
              key={model.model || 'unknown'}
              className="group flex items-center gap-3 p-2 rounded-xl hover:bg-slate-800/50 transition-colors"
            >
              <div className={`w-2 h-2 rounded-full bg-${color}-400`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-slate-300 truncate font-medium">
                    {model.model || 'Unknown'}
                  </span>
                  <span className="text-sm font-mono text-rose-400">
                    {formatCost(model.totals.totalCost)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono">{formatTokens(model.totals.totalTokens)} tokens</span>
                  <span className="font-mono">{model.count} calls</span>
                </div>
                {/* Cost bar */}
                <div className="mt-1.5 h-1 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className={`h-full bg-${color}-500 rounded-full`}
                    style={{ width: `${Math.max(costPct, 2)}%` }}
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>
      
      {sortedModels.length > 5 && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-4 w-full flex items-center justify-center gap-2 py-2 text-xs text-slate-500 hover:text-rose-400 transition-colors font-mono"
        >
          {expanded ? (
            <><ChevronUp className="h-3.5 w-3.5" /> Show less</>
          ) : (
            <><ChevronDown className="h-3.5 w-3.5" /> Show {sortedModels.length - 5} more</>
          )}
        </button>
      )}
    </div>
  )
}

// By Provider Component
function ByProvider({ byProvider, delay = 0 }: { byProvider: UsageResponse['aggregates']['byProvider']; delay?: number }) {
  const totalCost = byProvider.reduce((sum, p) => sum + p.totals.totalCost, 0)

  return (
    <div 
      className="rounded-2xl border border-slate-800/50 bg-slate-900/50 p-6 opacity-0 animate-slide-in-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      <h3 className="text-sm font-heading font-semibold text-slate-200 mb-4 flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-rose-400" />
        By Provider
      </h3>
      
      <div className="space-y-3">
        {byProvider.map((provider, i) => {
          const pct = totalCost > 0 ? (provider.totals.totalCost / totalCost) * 100 : 0
          const colors = ['cyan', 'purple', 'emerald', 'amber', 'rose']
          const color = colors[i % colors.length]
          
          return (
            <div key={provider.provider || `provider-${i}`} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-300 font-medium">
                  {provider.provider || 'Unknown'}
                </span>
                <span className="font-mono text-rose-400">{formatCost(provider.totals.totalCost)}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className={`h-full bg-${color}-500 rounded-full`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs font-mono text-slate-500 w-10 text-right">{Math.round(pct)}%</span>
              </div>
              <div className="text-xs font-mono text-slate-500">
                {formatTokens(provider.totals.totalTokens)} tokens • {provider.count} calls
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Daily Chart Component
function DailyChart({ daily, delay = 0 }: { daily: UsageResponse['aggregates']['daily']; delay?: number }) {
  const maxCost = Math.max(...daily.map(d => d.cost), 0.01)

  return (
    <div
      className="rounded-2xl border border-slate-800/50 bg-slate-900/50 p-6 opacity-0 animate-slide-in-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      <h3 className="text-sm font-heading font-semibold text-slate-200 mb-4 flex items-center gap-2">
        <BarChart3 className="h-4 w-4 text-rose-400" />
        Daily Usage
      </h3>

      <div className="space-y-3">
        {daily.slice(-7).map((day) => {
          const costPct = maxCost > 0 ? (day.cost / maxCost) * 100 : 0
          const date = new Date(day.date)
          const dayName = date.toLocaleDateString('en-US', { weekday: 'short' })
          const dayNum = date.getDate()
          
          return (
            <div key={day.date} className="flex items-center gap-3">
              <div className="w-10 text-xs font-mono text-slate-500 text-right">
                {dayName} {dayNum}
              </div>
              <div className="flex-1 h-6 bg-slate-800/50 rounded-lg overflow-hidden relative group">
                <div 
                  className="h-full bg-gradient-to-r from-rose-500/60 to-rose-400/40 rounded-lg transition-all duration-500 group-hover:from-rose-500/80 group-hover:to-rose-400/60"
                  style={{ width: `${Math.max(costPct, 3)}%` }}
                />
                <div className="absolute inset-0 flex items-center px-2">
                  <span className="text-[10px] font-mono text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity">
                    {formatCost(day.cost)} • {formatTokens(day.tokens)} tokens
                  </span>
                </div>
              </div>
              <div className="w-16 text-right">
                <span className="text-xs font-mono text-rose-400">{formatCost(day.cost)}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Session List Component
function SessionList({ sessions, delay = 0 }: { sessions: UsageResponse['sessions']; delay?: number }) {
  const [searchQuery, setSearchQuery] = useState('')
  
  const sortedSessions = useMemo(() => {
    const filtered = sessions.filter(s => {
      const query = searchQuery.toLowerCase()
      return (
        (s.label?.toLowerCase().includes(query) || false) ||
        (s.key?.toLowerCase().includes(query) || false) ||
        (s.model?.toLowerCase().includes(query) || false)
      )
    })
    return filtered.sort((a, b) => {
      const costA = a.usage?.totalCost || 0
      const costB = b.usage?.totalCost || 0
      return costB - costA
    })
  }, [sessions, searchQuery])

  return (
    <div 
      className="rounded-2xl border border-slate-800/50 bg-slate-900/50 overflow-hidden opacity-0 animate-slide-in-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      <div className="p-6 border-b border-slate-800/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-heading font-semibold text-slate-200 flex items-center gap-2">
              <Zap className="h-4 w-4 text-rose-400" />
              Sessions
            </h3>
            <p className="text-xs text-slate-500 font-mono mt-1">
              {sortedSessions.length} sessions sorted by cost
            </p>
          </div>
          
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sessions..."
              className="w-full sm:w-64 pl-9 pr-4 py-2 rounded-xl bg-slate-800/50 border border-slate-700 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-rose-500/50 transition-colors"
            />
          </div>
        </div>
      </div>
      
      <div className="divide-y divide-slate-800/30">
        {sortedSessions.map((session, i) => {
          const usage = session.usage
          if (!usage) return null
          
          const color = getModelColor(session.model || '')
          
          return (
            <Link
              key={session.key}
              to="/usage/$sessionKey"
              params={{ sessionKey: session.key }}
              className="group flex items-center gap-4 px-6 py-4 hover:bg-slate-800/50 transition-all duration-300"
              style={{ animationDelay: `${delay + (i * 30)}ms` }}
            >
              {/* Icon */}
              <div className={`p-2 rounded-xl bg-${color}-500/10 text-${color}-400 transition-transform duration-300 group-hover:scale-110`}>
                <Zap className="h-4 w-4" />
              </div>
              
              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-200 truncate">
                    {session.label || session.key}
                  </span>
                  {session.channel && (
                    <span className="text-[10px] font-mono text-slate-500 px-1.5 py-0.5 rounded bg-slate-800">
                      {session.channel}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500 font-mono mt-1">
                  <span>{session.model || 'Unknown model'}</span>
                  <span>•</span>
                  <span>{formatTokens(usage.totalTokens)} tokens</span>
                </div>
              </div>
              
              {/* Cost */}
              <div className="text-right">
                <div className="text-sm font-mono font-medium text-rose-400">
                  {formatCost(usage.totalCost)}
                </div>
                <div className="text-xs text-slate-500 font-mono">
                  {usage.messageCounts?.total || 0} msgs
                </div>
              </div>
              
              {/* Arrow */}
              <ArrowRight className="h-4 w-4 text-slate-600 group-hover:text-rose-400 group-hover:translate-x-1 transition-all" />
            </Link>
          )
        })}
      </div>
      
      {sortedSessions.length === 0 && (
        <div className="p-8 text-center">
          <p className="text-sm text-slate-500">No sessions found</p>
        </div>
      )}
    </div>
  )
}

// Messages Summary Component
function MessagesSummary({ messages, delay = 0 }: { messages: UsageResponse['aggregates']['messages']; delay?: number }) {
  return (
    <div 
      className="rounded-2xl border border-slate-800/50 bg-slate-900/50 p-6 opacity-0 animate-slide-in-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      <h3 className="text-sm font-heading font-semibold text-slate-200 mb-4 flex items-center gap-2">
        <Clock className="h-4 w-4 text-rose-400" />
        Messages
      </h3>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="p-3 rounded-xl bg-slate-800/30">
          <div className="text-2xl font-mono font-bold text-slate-200">{messages.total}</div>
          <div className="text-xs text-slate-500 font-mono uppercase">Total</div>
        </div>
        <div className="p-3 rounded-xl bg-slate-800/30">
          <div className="text-2xl font-mono font-bold text-cyan-400">{messages.user}</div>
          <div className="text-xs text-slate-500 font-mono uppercase">User</div>
        </div>
        <div className="p-3 rounded-xl bg-slate-800/30">
          <div className="text-2xl font-mono font-bold text-purple-400">{messages.assistant}</div>
          <div className="text-xs text-slate-500 font-mono uppercase">Assistant</div>
        </div>
        <div className="p-3 rounded-xl bg-slate-800/30">
          <div className="text-2xl font-mono font-bold text-emerald-400">{messages.toolCalls}</div>
          <div className="text-xs text-slate-500 font-mono uppercase">Tool Calls</div>
        </div>
      </div>
      
      {messages.errors > 0 && (
        <div className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-400" />
            <span className="text-sm text-red-400 font-medium">{messages.errors} errors</span>
          </div>
        </div>
      )}
    </div>
  )
}

// Main Page Component
function UsagePage() {
  const [days, setDays] = useState(30)
  
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['usage', days],
    queryFn: () => fetchUsage(days),
    refetchInterval: 60_000, // Refresh every minute
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-800/50 animate-pulse" />
          <div className="space-y-2">
            <div className="h-6 w-32 bg-slate-800/50 rounded animate-pulse" />
            <div className="h-3 w-48 bg-slate-800/50 rounded animate-pulse" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-slate-800/50 animate-pulse" />
          ))}
        </div>
        <div className="h-96 rounded-2xl bg-slate-800/50 animate-pulse" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div className="relative mb-6">
          <div className="w-20 h-20 rounded-2xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
            <AlertCircle className="h-10 w-10 text-red-400" />
          </div>
          <div className="absolute inset-0 rounded-2xl bg-red-500/10 blur-xl" />
        </div>
        <h3 className="text-lg font-heading font-semibold text-red-400 mb-2">Failed to Load Usage Data</h3>
        <p className="text-slate-500 text-sm max-w-sm mb-6">
          {(error as Error).message || 'Could not retrieve usage data. Please try again.'}
        </p>
        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors text-sm font-medium"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    )
  }

  if (!data) {
    return null
  }

  const { totals, aggregates, sessions, startDate, endDate } = data

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/20">
              <Flame className="h-5 w-5 text-rose-400" />
            </div>
            <div>
              <h2 className="text-2xl font-heading font-bold text-slate-100">Divine Offerings</h2>
              <p className="text-sm text-slate-500 font-mono">
                Token & cost tributes to the LLM gods • {formatDateRange(startDate, endDate)}
              </p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Days selector */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-800/50 border border-slate-700">
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                  days === d
                    ? 'bg-rose-500/20 text-rose-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
          
          <button
            onClick={() => refetch()}
            className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/50 border border-slate-700 text-sm font-medium text-slate-300 hover:text-rose-400 hover:border-rose-500/30 hover:bg-rose-500/5 transition-all duration-300"
          >
            <RefreshCw className="h-4 w-4 transition-transform group-hover:rotate-180" />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Cost"
          value={formatCost(totals.totalCost)}
          subValue={`${formatTokens(totals.totalTokens)} tokens`}
          icon={Coins}
          color="rose"
          delay={100}
          large
        />
        <StatCard
          label="Input Tokens"
          value={formatTokens(totals.input)}
          subValue={formatCost(totals.inputCost)}
          icon={Layers}
          color="cyan"
          delay={150}
        />
        <StatCard
          label="Output Tokens"
          value={formatTokens(totals.output)}
          subValue={formatCost(totals.outputCost)}
          icon={Zap}
          color="purple"
          delay={200}
        />
        <StatCard
          label="Cache Read"
          value={formatTokens(totals.cacheRead)}
          subValue={formatCost(totals.cacheReadCost)}
          icon={Database}
          color="emerald"
          delay={250}
        />
      </div>

      {/* Note when limited data */}
      {sessions.length === 0 && aggregates.byModel.length === 0 && (
        <div className="rounded-xl border border-slate-800/50 bg-slate-900/30 p-4 opacity-0 animate-slide-in-up" style={{ animationDelay: '300ms', animationFillMode: 'forwards' }}>
          <p className="text-xs text-slate-500 font-mono">
            ℹ️ Showing aggregate totals only. Detailed session and model breakdowns are computed separately.
          </p>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {sessions.length > 0 && <SessionList sessions={sessions} delay={300} />}
          {aggregates.daily.length > 0 && <DailyChart daily={aggregates.daily} delay={350} />}
        </div>
        
        {/* Right Column */}
        <div className="space-y-6">
          <TokenBreakdown totals={totals} delay={400} />
          {aggregates.byModel.length > 0 && <ByModelTable byModel={aggregates.byModel} delay={450} />}
          {aggregates.byProvider.length > 0 && <ByProvider byProvider={aggregates.byProvider} delay={500} />}
          {aggregates.messages.total > 0 && <MessagesSummary messages={aggregates.messages} delay={550} />}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-800/50 text-xs text-slate-500 font-mono">
        <div className="flex items-center gap-4">
          <span>Last updated: {new Date(data.updatedAt).toLocaleTimeString()}</span>
        </div>
        {totals.missingCostEntries > 0 && (
          <span className="text-amber-400/70">
            ⚠ {totals.missingCostEntries} entries missing cost data
          </span>
        )}
      </div>
    </div>
  )
}
