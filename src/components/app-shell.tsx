import { Link, useLocation } from '@tanstack/react-router'
import { Activity, Calendar, Search, Terminal, Zap, Cpu, Radio, Puzzle, Flame } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchActivities } from '@/lib/api'

const navItems = [
  { to: '/activity', label: 'Activity Feed', icon: Activity, color: 'cyan' },
  { to: '/calendar', label: 'Calendar', icon: Calendar, color: 'purple' },
  { to: '/search', label: 'Search', icon: Search, color: 'emerald' },
  { to: '/skills', label: 'Skills', icon: Puzzle, color: 'amber' },
  { to: '/usage', label: 'Divine Offerings', icon: Flame, color: 'rose' },
] as const

type ColorType = 'cyan' | 'purple' | 'emerald' | 'amber' | 'rose'

const colorMap: Record<ColorType, { bg: string; text: string; glow: string; border: string }> = {
  cyan: {
    bg: 'bg-cyan-500/10',
    text: 'text-cyan-400',
    glow: 'group-hover:shadow-[0_0_20px_rgba(6,182,212,0.3)]',
    border: 'group-hover:border-cyan-500/30',
  },
  purple: {
    bg: 'bg-purple-500/10',
    text: 'text-purple-400',
    glow: 'group-hover:shadow-[0_0_20px_rgba(168,85,247,0.3)]',
    border: 'group-hover:border-purple-500/30',
  },
  emerald: {
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    glow: 'group-hover:shadow-[0_0_20px_rgba(52,211,153,0.3)]',
    border: 'group-hover:border-emerald-500/30',
  },
  amber: {
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    glow: 'group-hover:shadow-[0_0_20px_rgba(251,191,36,0.3)]',
    border: 'group-hover:border-amber-500/30',
  },
  rose: {
    bg: 'bg-rose-500/10',
    text: 'text-rose-400',
    glow: 'group-hover:shadow-[0_0_20px_rgba(244,63,94,0.3)]',
    border: 'group-hover:border-rose-500/30',
  },
}

// SSE Hook for real-time updates
function useSSE() {
  const queryClient = useQueryClient()
  
  useEffect(() => {
    const eventSource = new EventSource('/api/events')
    
    eventSource.addEventListener('connected', (e) => {
      console.log('[SSE] Connected:', JSON.parse((e as MessageEvent).data))
    })
    
    eventSource.addEventListener('new-activities', (e) => {
      const data = JSON.parse((e as MessageEvent).data)
      console.log('[SSE] New activities:', data)
      // Invalidate the activity query to trigger a refetch
      queryClient.invalidateQueries({ queryKey: ['activities'] })
    })
    
    eventSource.addEventListener('heartbeat', (e) => {
      // Heartbeat received, connection is alive
      console.debug('[SSE] Heartbeat:', JSON.parse((e as MessageEvent).data))
    })
    
    eventSource.onerror = (error) => {
      console.error('[SSE] Error:', error)
      // Will auto-reconnect
    }
    
    return () => {
      eventSource.close()
    }
  }, [queryClient])
}

function SystemStatus() {
  const [time, setTime] = useState(new Date())
  const [ping, setPing] = useState(12)

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date())
      setPing(Math.floor(Math.random() * 15) + 8)
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="mt-auto pt-6 border-t border-slate-800/50">
      <div className="space-y-3 text-xs font-mono">
        {/* Temple Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Radio className="h-3.5 w-3.5 text-amber-400" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-amber-400 rounded-full animate-ping" />
            </div>
            <span className="text-slate-400">TEMPLE</span>
          </div>
          <span className="text-amber-400 status-indicator">ONLINE</span>
        </div>

        {/* Divine Systems */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-slate-400">LATENCY</span>
          </div>
          <span className="text-cyan-400">{ping}ms</span>
        </div>

        {/* Time */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="h-3.5 w-3.5 text-purple-400" />
            <span className="text-slate-400">UPTIME</span>
          </div>
          <span className="text-purple-400">
            {time.toLocaleTimeString('en-US', { hour12: false })}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="pt-2">
          <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-cyan-500 via-amber-500 to-emerald-500 animate-pulse"
              style={{ width: '78%' }}
            />
          </div>
        </div>

        {/* Divine Status Text */}
        <div className="pt-1 text-center">
          <span className="text-[10px] text-amber-400/70 tracking-wider">
            ✨ Divine Systems Online ✨
          </span>
        </div>
      </div>
    </div>
  )
}

// Activity Count Badge Component
function ActivityCountBadge() {
  const { data: activitiesData } = useQuery({
    queryKey: ['activities'],
    queryFn: () => fetchActivities(1, 0),
    refetchInterval: 30_000,
    staleTime: 10_000,
  })

  // For now, we'll show a simple indicator if we have data
  // In a real implementation, you'd add a count endpoint
  const hasData = activitiesData && activitiesData.activities.length > 0

  if (!hasData) return null

  return (
    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.4)]" />
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const pathname = location.pathname
  
  // Initialize SSE for real-time updates
  useSSE()

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 grid-pattern relative">
      {/* Ambient Glow Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-[100px]" />
        <div className="absolute top-1/3 -right-40 w-96 h-96 bg-purple-500/10 rounded-full blur-[100px]" />
        <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-amber-500/10 rounded-full blur-[100px]" />
        {/* Gold accent glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-amber-500/5 rounded-full blur-[150px]" />
      </div>

      <div className="relative z-10 mx-auto flex w-full flex-col lg:flex-row min-h-screen">
        {/* Sidebar */}
        <aside className="w-full glass-strong lg:min-h-screen lg:w-72 lg:border-r lg:border-slate-800/50 flex flex-col">
          <div className="p-6 flex flex-col h-full">
            {/* Logo Area */}
            <div className="mb-8">
              <Link to="/" className="group flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 via-amber-500 to-purple-600 flex items-center justify-center shadow-lg group-hover:shadow-amber-500/25 transition-shadow duration-300">
                    <span className="text-xl">🐱</span>
                  </div>
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-amber-500 to-cyan-500 blur-lg opacity-50 group-hover:opacity-75 transition-opacity" />
                </div>
                <div>
                  <h1 className="font-heading text-xl font-bold tracking-tight gradient-text-animated">
                    Temple of SumoDeus
                  </h1>
                  <p className="text-[10px] text-amber-400/70 font-mono tracking-widest uppercase">
                    Divine Command Center
                  </p>
                </div>
              </Link>
            </div>

            {/* Navigation */}
            <nav className="space-y-1">
              <p className="text-[10px] font-heading font-semibold text-slate-500 uppercase tracking-widest mb-3 px-3">
                Navigation
              </p>
              {navItems.map(({ to, label, icon: Icon, color }) => {
                const active = pathname === to
                const colors = colorMap[color as ColorType]
                const isActivity = to === '/activity'
                return (
                  <Link
                    key={to}
                    to={to}
                    className={`group flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition-all duration-300 border border-transparent ${
                      active
                        ? `nav-active ${colors.bg} ${colors.text} border-slate-700/50`
                        : `text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 ${colors.glow} ${colors.border}`
                    }`}
                  >
                    <div className={`relative p-2 rounded-lg transition-all duration-300 ${
                      active ? colors.bg : 'bg-slate-800/50 group-hover:' + colors.bg
                    }`}>
                      <Icon className={`h-4 w-4 transition-colors ${
                        active ? colors.text : 'text-slate-400 group-hover:' + colors.text
                      }`} />
                      {active && (
                        <span className="absolute inset-0 rounded-lg bg-current opacity-20 blur-sm" />
                      )}
                    </div>
                    <span className="font-medium">{label}</span>
                    {active && (
                      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                    )}
                    {/* Activity badge removed — too noisy */}
                  </Link>
                )
              })}
            </nav>

            {/* System Status */}
            <SystemStatus />
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-8 min-h-screen">
          <div className="w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
