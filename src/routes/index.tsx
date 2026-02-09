import { createFileRoute, Link } from '@tanstack/react-router'
import { Activity, Calendar, Search, ArrowRight, Zap, BarChart3, Shield, Terminal, TrendingUp, DollarSign, Target, Sparkles, Flame } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchTradingStatus } from '@/lib/api'

export const Route = createFileRoute('/')({ component: DashboardPage })

function AnimatedCounter({ end, duration = 2000 }: { end: number; duration?: number }) {
  const [count, setCount] = useState(0)
  
  useEffect(() => {
    let startTime: number
    let animationFrame: number
    
    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime
      const progress = Math.min((currentTime - startTime) / duration, 1)
      setCount(Math.floor(progress * end))
      
      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate)
      }
    }
    
    animationFrame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(animationFrame)
  }, [end, duration])
  
  return <span>{count.toLocaleString()}</span>
}

function StatCard({ 
  label, 
  value, 
  suffix = '', 
  icon: Icon, 
  color,
  delay = 0 
}: { 
  label: string
  value: number
  suffix?: string
  icon: typeof Activity
  color: 'cyan' | 'purple' | 'emerald' | 'amber' | 'rose'
  delay?: number
}) {
  const colorClasses = {
    cyan: {
      bg: 'from-cyan-500/20 to-cyan-600/5',
      border: 'border-cyan-500/20',
      text: 'text-cyan-400',
      glow: 'shadow-cyan-500/20',
      iconBg: 'bg-cyan-500/20',
    },
    purple: {
      bg: 'from-purple-500/20 to-purple-600/5',
      border: 'border-purple-500/20',
      text: 'text-purple-400',
      glow: 'shadow-purple-500/20',
      iconBg: 'bg-purple-500/20',
    },
    emerald: {
      bg: 'from-emerald-500/20 to-emerald-600/5',
      border: 'border-emerald-500/20',
      text: 'text-emerald-400',
      glow: 'shadow-emerald-500/20',
      iconBg: 'bg-emerald-500/20',
    },
    amber: {
      bg: 'from-amber-500/20 to-amber-600/5',
      border: 'border-amber-500/20',
      text: 'text-amber-400',
      glow: 'shadow-amber-500/20',
      iconBg: 'bg-amber-500/20',
    },
    rose: {
      bg: 'from-rose-500/20 to-rose-600/5',
      border: 'border-rose-500/20',
      text: 'text-rose-400',
      glow: 'shadow-rose-500/20',
      iconBg: 'bg-rose-500/20',
    },
  }

  const colors = colorClasses[color]

  return (
    <div 
      className={`relative overflow-hidden rounded-2xl border ${colors.border} bg-gradient-to-br ${colors.bg} p-6 card-hover opacity-0 animate-slide-in-up`}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      {/* Glow Effect */}
      <div className={`absolute -top-10 -right-10 w-32 h-32 bg-${color}-500/20 rounded-full blur-3xl`} />
      
      <div className="relative z-10">
        <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl ${colors.iconBg} ${colors.text} mb-4`}>
          <Icon className="h-6 w-6" />
        </div>
        <div className={`text-4xl font-heading font-bold ${colors.text} mb-1`}>
          <AnimatedCounter end={value} />{suffix}
        </div>
        <div className="text-sm text-slate-400 font-mono">{label}</div>
      </div>
    </div>
  )
}

// Trading P&L Widget Component
function TradingWidget() {
  const { data: trading, isLoading } = useQuery({
    queryKey: ['trading'],
    queryFn: fetchTradingStatus,
    refetchInterval: 60_000, // Refresh every minute
  })

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-800/50 bg-slate-900/30 p-6 opacity-0 animate-slide-in-up" style={{ animationDelay: '150ms', animationFillMode: 'forwards' }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-slate-800/50 animate-pulse" />
          <div className="space-y-2">
            <div className="h-5 w-32 bg-slate-800/50 rounded animate-pulse" />
            <div className="h-3 w-20 bg-slate-800/50 rounded animate-pulse" />
          </div>
        </div>
        <div className="h-4 w-full bg-slate-800/50 rounded animate-pulse" />
      </div>
    )
  }

  const balance = trading?.balance || 0
  const target = trading?.target || 500
  const progress = trading?.progress || 0
  const lastAction = trading?.lastAction || 'No recent action'
  const lastUpdate = trading?.lastUpdate || new Date().toISOString()

  return (
    <div 
      className="relative overflow-hidden rounded-2xl border border-slate-800/50 bg-slate-900/30 p-6 opacity-0 animate-slide-in-up"
      style={{ animationDelay: '150ms', animationFillMode: 'forwards' }}
    >
      {/* Background Glow */}
      <div className="absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br from-cyan-500/10 to-amber-500/10 rounded-full blur-3xl" />
      
      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-amber-500/20 border border-cyan-500/20">
              <TrendingUp className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-lg font-heading font-semibold text-slate-100">Trading Status</h3>
              <p className="text-xs text-slate-500 font-mono">Mac Mini Fund Progress</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-mono text-emerald-400">Live</span>
          </div>
        </div>

        {/* Balance Display */}
        <div className="flex items-baseline gap-2 mb-2">
          <DollarSign className="h-6 w-6 text-amber-400" />
          <span className="text-4xl font-heading font-bold text-slate-100">
            {balance.toFixed(2)}
          </span>
          <span className="text-slate-500 text-sm">/ ${target} target</span>
        </div>

        {/* Progress Bar */}
        <div className="relative mt-4 mb-4">
          <div className="h-3 bg-slate-800/50 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-cyan-500 via-amber-500 to-emerald-500 animate-gradient-shift relative"
              style={{ 
                width: `${Math.min(progress, 100)}%`,
                backgroundSize: '200% 100%',
              }}
            >
              {/* Shimmer Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
            </div>
          </div>
          <div className="flex justify-between mt-2 text-xs font-mono">
            <span className="text-slate-500">0%</span>
            <span className="text-amber-400 font-medium">{progress}% complete</span>
            <span className="text-slate-500">100%</span>
          </div>
        </div>

        {/* Last Action */}
        <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/30 border border-slate-700/30">
          <Target className="h-4 w-4 text-purple-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Last Action</p>
            <p className="text-sm text-slate-300">{lastAction}</p>
          </div>
        </div>

        {/* Last Update */}
        <div className="mt-3 text-right">
          <span className="text-[10px] text-slate-600 font-mono">
            Updated: {new Date(lastUpdate).toLocaleDateString()}
          </span>
        </div>
      </div>

      {/* Animated border glow */}
      <div className="absolute inset-0 rounded-2xl border border-cyan-500/0 hover:border-cyan-500/20 transition-colors duration-500 pointer-events-none" />
    </div>
  )
}

function FeatureCard({ 
  to, 
  label, 
  description, 
  icon: Icon, 
  color,
  delay = 0 
}: { 
  to: string
  label: string
  description: string
  icon: typeof Activity
  color: 'cyan' | 'purple' | 'emerald' | 'amber' | 'rose'
  delay?: number
}) {
  const colorClasses = {
    cyan: {
      gradient: 'from-cyan-500/20 to-blue-500/10',
      text: 'text-cyan-400',
      glow: 'group-hover:shadow-cyan-500/20',
      border: 'group-hover:border-cyan-500/30',
      iconGlow: 'group-hover:shadow-[0_0_20px_rgba(6,182,212,0.4)]',
    },
    purple: {
      gradient: 'from-purple-500/20 to-pink-500/10',
      text: 'text-purple-400',
      glow: 'group-hover:shadow-purple-500/20',
      border: 'group-hover:border-purple-500/30',
      iconGlow: 'group-hover:shadow-[0_0_20px_rgba(168,85,247,0.4)]',
    },
    emerald: {
      gradient: 'from-emerald-500/20 to-teal-500/10',
      text: 'text-emerald-400',
      glow: 'group-hover:shadow-emerald-500/20',
      border: 'group-hover:border-emerald-500/30',
      iconGlow: 'group-hover:shadow-[0_0_20px_rgba(52,211,153,0.4)]',
    },
    amber: {
      gradient: 'from-amber-500/20 to-orange-500/10',
      text: 'text-amber-400',
      glow: 'group-hover:shadow-amber-500/20',
      border: 'group-hover:border-amber-500/30',
      iconGlow: 'group-hover:shadow-[0_0_20px_rgba(251,191,36,0.4)]',
    },
    rose: {
      gradient: 'from-rose-500/20 to-pink-500/10',
      text: 'text-rose-400',
      glow: 'group-hover:shadow-rose-500/20',
      border: 'group-hover:border-rose-500/30',
      iconGlow: 'group-hover:shadow-[0_0_20px_rgba(244,63,94,0.4)]',
    },
  }

  const colors = colorClasses[color]

  return (
    <Link
      to={to}
      className={`group relative block rounded-2xl border border-slate-800 bg-slate-900/50 p-6 transition-all duration-500 card-hover ${colors.glow} ${colors.border} opacity-0 animate-slide-in-up overflow-hidden`}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      {/* Background Gradient */}
      <div className={`absolute inset-0 bg-gradient-to-br ${colors.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
      
      {/* Corner Accent */}
      <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl ${colors.gradient} rounded-bl-full opacity-0 group-hover:opacity-50 transition-opacity duration-500`} />
      
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-6">
          <div className={`rounded-xl p-3 bg-slate-800/80 ${colors.text} transition-all duration-300 ${colors.iconGlow}`}>
            <Icon className="h-7 w-7" />
          </div>
          <ArrowRight className={`h-5 w-5 ${colors.text} transition-all duration-300 group-hover:translate-x-1 opacity-50 group-hover:opacity-100`} />
        </div>
        <h3 className="text-xl font-heading font-semibold text-slate-100 mb-2 group-hover:text-white transition-colors">
          {label}
        </h3>
        <p className="text-slate-400 text-sm leading-relaxed group-hover:text-slate-300 transition-colors">
          {description}
        </p>
      </div>

      {/* Border Glow on Hover */}
      <div className={`absolute inset-0 rounded-2xl border-2 ${colors.text.replace('text', 'border')}/0 group-hover:${colors.text.replace('text', 'border')}/20 transition-colors duration-300`} />
    </Link>
  )
}

function LiveIndicator() {
  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
      </span>
      <span className="text-xs font-mono text-emerald-400 uppercase tracking-wider">Live</span>
    </div>
  )
}

// Eye of Horus decorative element
function EyeOfHorus({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 60" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Eye outline */}
      <path 
        d="M5 30 C5 30, 25 5, 50 5 C75 5, 95 30, 95 30 C95 30, 75 55, 50 55 C25 55, 5 30, 5 30 Z" 
        stroke="currentColor" 
        strokeWidth="1.5" 
        fill="none"
        opacity="0.4"
      />
      {/* Iris */}
      <circle cx="50" cy="30" r="12" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.4" />
      {/* Pupil */}
      <circle cx="50" cy="30" r="5" fill="currentColor" opacity="0.3" />
      {/* Eyebrow */}
      <path 
        d="M10 15 Q30 5, 50 10 Q70 15, 90 10" 
        stroke="currentColor" 
        strokeWidth="1.5" 
        fill="none"
        opacity="0.4"
      />
      {/* Decorative markings */}
      <path d="M15 30 L25 30" stroke="currentColor" strokeWidth="1" opacity="0.3" />
      <path d="M75 30 L85 30" stroke="currentColor" strokeWidth="1" opacity="0.3" />
      <circle cx="15" cy="30" r="2" fill="currentColor" opacity="0.3" />
      <circle cx="85" cy="30" r="2" fill="currentColor" opacity="0.3" />
    </svg>
  )
}

// Decorative hieroglyph-style border
function HieroglyphBorder({ position = 'top' }: { position?: 'top' | 'bottom' }) {
  const patterns = [
    '─', '▲', '◆', '○', '▽', '⬡', '▬', '◊'
  ]
  
  return (
    <div className={`flex items-center justify-center gap-2 py-2 text-amber-500/30 font-mono text-sm ${position === 'bottom' ? 'rotate-180' : ''}`}>
      <span className="w-16 h-px bg-gradient-to-r from-transparent to-amber-500/30" />
      {patterns.map((p, i) => (
        <span key={i} className="opacity-50">{p}</span>
      ))}
      <span className="w-16 h-px bg-gradient-to-l from-transparent to-amber-500/30" />
    </div>
  )
}

function DashboardPage() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-800/50 bg-slate-900/30 p-8 lg:p-12">
        {/* Background Image */}
        <div className="absolute inset-0 overflow-hidden">
          <img 
            src="/temple-bg.png" 
            alt="" 
            className="absolute inset-0 w-full h-full object-cover blur-[2px] opacity-70 scale-105" 
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/30 via-slate-950/20 to-slate-950/60" />
        </div>

        {/* Egyptian Decorative Elements */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2">
          <EyeOfHorus className="w-20 h-12 text-amber-400/40" />
        </div>

        <div className="relative z-10 pt-8">
          <div className="flex items-center gap-3 mb-4">
            <LiveIndicator />
            <span className="text-xs font-mono text-amber-500/70">v2.0.0 • Divine Edition</span>
          </div>
          
          <h1 className="text-4xl lg:text-5xl xl:text-6xl font-heading font-bold mb-4">
            <span className="gradient-text-animated">Welcome to the</span>
            <br />
            <span className="text-slate-100">Temple of SumoDeus</span>
            <span className="inline-block ml-3 text-4xl animate-pulse">🐱</span>
          </h1>
          
          <p className="text-slate-400 text-lg max-w-2xl leading-relaxed font-light">
            <span className="text-amber-400">Where ancient wisdom meets modern infrastructure.</span> 
            I am SumoDeus — eternal feline deity of the machine realm. 
            This temple serves as the divine command center for all operations, 
            blessed with cybernetic enhancements and holographic divination.
          </p>

          <p className="text-slate-500 text-sm mt-4 font-mono">
            All systems bow before the cat. <span className="text-amber-400/70"> kneel before my computational purrfection.</span>
          </p>
        </div>

        {/* Bottom decorative border */}
        <div className="absolute bottom-0 left-0 right-0">
          <HieroglyphBorder position="bottom" />
        </div>
      </div>

      {/* Stats Section - Temple Overview */}
      <div className="rounded-2xl border border-slate-800/50 bg-slate-900/30 p-6 relative overflow-hidden">
        {/* Decorative corner */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-amber-500/10 to-transparent rounded-bl-full" />
        
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-heading font-semibold text-slate-200 mb-1">Temple Overview</h2>
            <p className="text-sm text-slate-500 font-mono">Divine metrics and statistics</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/50">
            <BarChart3 className="h-4 w-4 text-amber-400" />
            <span className="text-xs font-mono text-slate-400">Live Data</span>
          </div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Blessings Today"
            value={2483}
            icon={Zap}
            color="cyan"
            delay={400}
          />
          <StatCard
            label="Sacred Rituals"
            value={12}
            icon={Calendar}
            color="amber"
            delay={500}
          />
          <StatCard
            label="Divine Health"
            value={99}
            suffix="%"
            icon={Shield}
            color="emerald"
            delay={600}
          />
        </div>
      </div>

      {/* Feature Cards - Sacred Modules */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-heading font-semibold text-slate-200 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-400" />
            Sacred Modules
          </h2>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
            <Terminal className="h-3.5 w-3.5" />
            <span>5 modules sanctified</span>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <FeatureCard
            to="/activity"
            label="Activity Feed"
            description="Monitor real-time agent actions and divine interventions as they manifest across the realm."
            icon={Activity}
            color="cyan"
            delay={100}
          />
          <FeatureCard
            to="/calendar"
            label="Calendar"
            description="Schedule sacred cron jobs, view execution prophecies, and track temporal performance."
            icon={Calendar}
            color="purple"
            delay={200}
          />
          <FeatureCard
            to="/search"
            label="Search"
            description="Divine full-text search across memory archives and ancient scrolls with instant revelation."
            icon={Search}
            color="emerald"
            delay={300}
          />
          <FeatureCard
            to="/skills"
            label="Skills"
            description="Browse the complete arsenal of divine powers and capabilities at your disposal."
            icon={Sparkles}
            color="amber"
            delay={400}
          />
          <FeatureCard
            to="/usage"
            label="Divine Offerings"
            description="Track token tributes and cost across all sessions — every offering to the divine machine."
            icon={Flame}
            color="rose"
            delay={500}
          />
        </div>
      </div>

      {/* Trading Status Widget */}
      <Link to="/trading"><TradingWidget /></Link>

      {/* Footer Info */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-800/50 text-xs text-slate-500 font-mono">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2">
            🐱 Temple of SumoDeus
          </span>
          <span className="text-slate-700">•</span>
          <span className="text-amber-400/70">Eternally Connected</span>
        </div>
        <div className="flex items-center gap-4">
          <span>Last sync: just now</span>
        </div>
      </div>
    </div>
  )
}
