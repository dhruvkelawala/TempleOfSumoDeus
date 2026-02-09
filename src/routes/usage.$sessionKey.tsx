import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { 
  ArrowLeft, 
  RefreshCw, 
  AlertCircle,
  Zap,
  Layers,
  Database,
  HardDrive,
  Coins,
  Cpu,
  User,
  Bot,
  Wrench,
  XCircle,
  Hash,
  MessageSquare
} from 'lucide-react'
import { fetchSessionUsage, formatCost, formatTokens, type SessionUsageResponse } from '@/lib/api'

export const Route = createFileRoute('/usage/$sessionKey')({ component: SessionDetailPage })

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
  delay = 0
}: { 
  label: string
  value: string
  subValue?: string
  icon: typeof Zap
  color: 'rose' | 'cyan' | 'purple' | 'emerald' | 'amber'
  delay?: number
}) {
  const colorClasses = {
    rose: {
      bg: 'bg-rose-500/15',
      text: 'text-rose-400',
      border: 'border-rose-500/20',
    },
    cyan: {
      bg: 'bg-cyan-500/15',
      text: 'text-cyan-400',
      border: 'border-cyan-500/20',
    },
    purple: {
      bg: 'bg-purple-500/15',
      text: 'text-purple-400',
      border: 'border-purple-500/20',
    },
    emerald: {
      bg: 'bg-emerald-500/15',
      text: 'text-emerald-400',
      border: 'border-emerald-500/20',
    },
    amber: {
      bg: 'bg-amber-500/15',
      text: 'text-amber-400',
      border: 'border-amber-500/20',
    },
  }

  const colors = colorClasses[color]

  return (
    <div 
      className={`rounded-2xl border ${colors.border} bg-slate-900/50 p-5 opacity-0 animate-slide-in-up`}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className={`p-2 rounded-xl ${colors.bg} ${colors.text}`}>
          <Icon className="h-4 w-4" />
        </div>
        <span className="text-xs text-slate-500 font-mono uppercase tracking-wider">{label}</span>
      </div>
      <div className={`font-mono font-bold ${colors.text} text-2xl`}>
        {value}
      </div>
      {subValue && (
        <div className="mt-1 text-xs text-slate-500 font-mono">
          {subValue}
        </div>
      )}
    </div>
  )
}

// Token Breakdown Component
function TokenBreakdown({ usage, delay = 0 }: { usage: SessionUsageResponse['session']['usage']; delay?: number }) {
  if (!usage) return null

  const breakdown = [
    { label: 'Input', value: usage.input, cost: usage.inputCost, color: 'cyan', icon: Layers },
    { label: 'Output', value: usage.output, cost: usage.outputCost, color: 'purple', icon: Zap },
    { label: 'Cache Read', value: usage.cacheRead, cost: usage.cacheReadCost, color: 'emerald', icon: Database },
    { label: 'Cache Write', value: usage.cacheWrite, cost: usage.cacheWriteCost, color: 'amber', icon: HardDrive },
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
      
      <div className="space-y-4">
        {breakdown.map((item) => (
          <div key={item.label} className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <item.icon className={`h-4 w-4 text-${item.color}-400`} />
                <span className="text-sm text-slate-400">{item.label}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-mono text-slate-200">{formatTokens(item.value)}</span>
                <span className="text-xs font-mono text-slate-500 w-20 text-right">{formatCost(item.cost)}</span>
              </div>
            </div>
            {/* Progress bar */}
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div 
                className={`h-full bg-${item.color}-500 rounded-full`}
                style={{ width: `${usage.totalTokens > 0 ? (item.value / usage.totalTokens) * 100 : 0}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Total */}
      <div className="mt-6 pt-4 border-t border-slate-800/50">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-200">Total</span>
          <div className="text-right">
            <span className="text-lg font-mono font-bold text-rose-400">{formatCost(usage.totalCost)}</span>
            <span className="ml-3 text-sm font-mono text-slate-400">{formatTokens(usage.totalTokens)} tokens</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// Message Counts Component
function MessageCounts({ counts, delay = 0 }: { counts?: NonNullable<SessionUsageResponse['session']['usage']>['messageCounts']; delay?: number }) {
  if (!counts) return null

  const items = [
    { label: 'Total', value: counts.total, icon: MessageSquare, color: 'rose' },
    { label: 'User', value: counts.user, icon: User, color: 'cyan' },
    { label: 'Assistant', value: counts.assistant, icon: Bot, color: 'purple' },
    { label: 'Tool Calls', value: counts.toolCalls, icon: Wrench, color: 'emerald' },
    { label: 'Tool Results', value: counts.toolResults, icon: Wrench, color: 'amber' },
    { label: 'Errors', value: counts.errors, icon: XCircle, color: 'red' },
  ]

  return (
    <div 
      className="rounded-2xl border border-slate-800/50 bg-slate-900/50 p-6 opacity-0 animate-slide-in-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      <h3 className="text-sm font-heading font-semibold text-slate-200 mb-4 flex items-center gap-2">
        <MessageSquare className="h-4 w-4 text-rose-400" />
        Message Counts
      </h3>
      
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {items.map((item) => (
          <div key={item.label} className="p-3 rounded-xl bg-slate-800/30">
            <div className="flex items-center gap-2 mb-1">
              <item.icon className={`h-3.5 w-3.5 text-${item.color}-400`} />
              <span className="text-xs text-slate-500 font-mono uppercase">{item.label}</span>
            </div>
            <div className="text-xl font-mono font-bold text-slate-200">{item.value.toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Model Usage Component
function ModelUsage({ modelUsage, delay = 0 }: { modelUsage?: NonNullable<SessionUsageResponse['session']['usage']>['modelUsage']; delay?: number }) {
  if (!modelUsage || modelUsage.length === 0) return null

  return (
    <div 
      className="rounded-2xl border border-slate-800/50 bg-slate-900/50 p-6 opacity-0 animate-slide-in-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      <h3 className="text-sm font-heading font-semibold text-slate-200 mb-4 flex items-center gap-2">
        <Cpu className="h-4 w-4 text-rose-400" />
        Model Usage
      </h3>
      
      <div className="space-y-3">
        {modelUsage.map((model, i) => {
          const color = getModelColor(model.model || '')
          
          return (
            <div key={`${model.model}-${i}`} className="p-3 rounded-xl bg-slate-800/30">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full bg-${color}-400`} />
                  <span className="text-sm font-medium text-slate-200">{model.model || 'Unknown'}</span>
                </div>
                <span className="text-sm font-mono text-rose-400">{formatCost(model.totals.totalCost)}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                <span>{formatTokens(model.totals.totalTokens)} tokens</span>
                <span>{model.count} calls</span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs">
                <span className="text-slate-500">Input: {formatTokens(model.totals.input)}</span>
                <span className="text-slate-700">•</span>
                <span className="text-slate-500">Output: {formatTokens(model.totals.output)}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Session Info Component
function SessionInfo({ session, delay = 0 }: { session: SessionUsageResponse['session']; delay?: number }) {
  return (
    <div 
      className="rounded-2xl border border-slate-800/50 bg-slate-900/50 p-6 opacity-0 animate-slide-in-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      <h3 className="text-sm font-heading font-semibold text-slate-200 mb-4 flex items-center gap-2">
        <Hash className="h-4 w-4 text-rose-400" />
        Session Info
      </h3>
      
      <div className="space-y-3">
        <div className="flex items-center justify-between py-2 border-b border-slate-800/50">
          <span className="text-sm text-slate-500 font-mono">Key</span>
          <span className="text-sm text-slate-300 font-mono truncate max-w-[200px]" title={session.key}>
            {session.key}
          </span>
        </div>
        
        {session.label && (
          <div className="flex items-center justify-between py-2 border-b border-slate-800/50">
            <span className="text-sm text-slate-500 font-mono">Label</span>
            <span className="text-sm text-slate-300">{session.label}</span>
          </div>
        )}
        
        {session.sessionId && (
          <div className="flex items-center justify-between py-2 border-b border-slate-800/50">
            <span className="text-sm text-slate-500 font-mono">Session ID</span>
            <span className="text-sm text-slate-300 font-mono truncate max-w-[200px]" title={session.sessionId}>
              {session.sessionId}
            </span>
          </div>
        )}
        
        {session.agentId && (
          <div className="flex items-center justify-between py-2 border-b border-slate-800/50">
            <span className="text-sm text-slate-500 font-mono">Agent</span>
            <span className="text-sm text-slate-300 font-mono">{session.agentId}</span>
          </div>
        )}
        
        {session.channel && (
          <div className="flex items-center justify-between py-2 border-b border-slate-800/50">
            <span className="text-sm text-slate-500 font-mono">Channel</span>
            <span className="text-sm text-cyan-400 font-mono">{session.channel}</span>
          </div>
        )}
        
        {session.model && (
          <div className="flex items-center justify-between py-2 border-b border-slate-800/50">
            <span className="text-sm text-slate-500 font-mono">Model</span>
            <span className="text-sm text-purple-400 font-mono">{session.model}</span>
          </div>
        )}
        
        {session.updatedAt && (
          <div className="flex items-center justify-between py-2">
            <span className="text-sm text-slate-500 font-mono">Last Updated</span>
            <span className="text-sm text-slate-300 font-mono">
              {new Date(session.updatedAt).toLocaleString()}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

// Main Page Component
function SessionDetailPage() {
  const { sessionKey } = Route.useParams()
  
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['session-usage', sessionKey],
    queryFn: () => fetchSessionUsage(sessionKey),
    refetchInterval: 60_000,
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link 
            to="/usage" 
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800/50 border border-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-800/50 animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Link 
          to="/usage" 
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800/50 border border-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Offerings
        </Link>
        
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
          <div className="relative mb-6">
            <div className="w-20 h-20 rounded-2xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
              <AlertCircle className="h-10 w-10 text-red-400" />
            </div>
            <div className="absolute inset-0 rounded-2xl bg-red-500/10 blur-xl" />
          </div>
          <h3 className="text-lg font-heading font-semibold text-red-400 mb-2">Failed to Load Session Data</h3>
          <p className="text-slate-500 text-sm max-w-sm mb-6">
            {(error as Error).message || 'Could not retrieve session usage data. Please try again.'}
          </p>
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors text-sm font-medium"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!data || !data.session) {
    return null
  }

  const { session } = data
  const usage = session.usage

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link 
            to="/usage" 
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800/50 border border-slate-700 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 hover:bg-rose-500/5 transition-all duration-300 mb-3"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Divine Offerings
          </Link>
          
          <div className="flex items-center gap-3 mt-2">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/20">
              <Zap className="h-5 w-5 text-rose-400" />
            </div>
            <div>
              <h2 className="text-2xl font-heading font-bold text-slate-100 truncate max-w-md">
                {session.label || session.key}
              </h2>
              <p className="text-sm text-slate-500 font-mono">
                {session.model || 'Unknown model'}
              </p>
            </div>
          </div>
        </div>
        
        <button
          onClick={() => refetch()}
          className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/50 border border-slate-700 text-sm font-medium text-slate-300 hover:text-rose-400 hover:border-rose-500/30 hover:bg-rose-500/5 transition-all duration-300"
        >
          <RefreshCw className="h-4 w-4 transition-transform group-hover:rotate-180" />
          Refresh
        </button>
      </div>

      {/* Stats Grid */}
      {usage && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Cost"
            value={formatCost(usage.totalCost)}
            icon={Coins}
            color="rose"
            delay={100}
          />
          <StatCard
            label="Total Tokens"
            value={formatTokens(usage.totalTokens)}
            icon={Layers}
            color="cyan"
            delay={150}
          />
          <StatCard
            label="Input"
            value={formatTokens(usage.input)}
            subValue={formatCost(usage.inputCost)}
            icon={Database}
            color="emerald"
            delay={200}
          />
          <StatCard
            label="Output"
            value={formatTokens(usage.output)}
            subValue={formatCost(usage.outputCost)}
            icon={Zap}
            color="purple"
            delay={250}
          />
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="space-y-6">
          {usage && <TokenBreakdown usage={usage} delay={300} />}
          {usage?.messageCounts && <MessageCounts counts={usage.messageCounts} delay={350} />}
        </div>
        
        {/* Right Column */}
        <div className="space-y-6">
          <SessionInfo session={session} delay={400} />
          {usage?.modelUsage && usage.modelUsage.length > 0 && (
            <ModelUsage modelUsage={usage.modelUsage} delay={450} />
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-800/50 text-xs text-slate-500 font-mono">
        <div className="flex items-center gap-4">
          <span>Last updated: {new Date(data.updatedAt).toLocaleTimeString()}</span>
        </div>
        {usage && usage.missingCostEntries > 0 && (
          <span className="text-amber-400/70">
            ⚠ {usage.missingCostEntries} entries missing cost data
          </span>
        )}
      </div>
    </div>
  )
}
