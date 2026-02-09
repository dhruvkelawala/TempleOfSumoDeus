import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { TrendingUp, ArrowLeft, DollarSign, Activity, ChevronLeft, ChevronRight, Target, Zap } from 'lucide-react'

interface TradingDecision {
  ts: string
  type: 'decision' | 'snapshot'
  action: string
  note: string
  accountValue: number
  positions: any[]
}

interface DecisionsResponse {
  decisions: TradingDecision[]
  total: number
  page: number
  limit: number
  pages: number
  latestMarkdown: string
}

export const Route = createFileRoute('/trading')({ component: TradingPage })

async function fetchDecisions(page: number, limit: number): Promise<DecisionsResponse> {
  const res = await fetch(`/api/trading/decisions?page=${page}&limit=${limit}`)
  if (!res.ok) throw new Error(`${res.status}`)
  return res.json()
}

function TradingPage() {
  const [page, setPage] = useState(1)
  const limit = 10

  const { data, isLoading, error } = useQuery({
    queryKey: ['trading-decisions', page],
    queryFn: () => fetchDecisions(page, limit),
    refetchInterval: 60_000,
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/" className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-800/50 hover:bg-slate-800 transition-colors text-slate-400 hover:text-slate-200">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-amber-500/20 border border-cyan-500/20">
          <TrendingUp className="h-6 w-6 text-cyan-400" />
        </div>
        <div>
          <h1 className="text-2xl font-heading font-bold text-slate-100">Trading Decisions</h1>
          <p className="text-sm text-slate-500 font-mono">Mac Mini Fund · $56.42 / $500</p>
        </div>
      </div>

      {/* Latest Decision Card */}
      {data?.latestMarkdown && (
        <div className="rounded-2xl border border-slate-800/50 bg-slate-900/30 p-6 opacity-0 animate-slide-in-up" style={{ animationDelay: '100ms', animationFillMode: 'forwards' }}>
          <div className="flex items-center gap-2 mb-4">
            <Target className="h-5 w-5 text-amber-400" />
            <h2 className="text-lg font-heading font-semibold text-slate-200">Latest Analysis</h2>
          </div>
          <div className="prose prose-invert prose-sm max-w-none font-mono text-slate-300 text-xs leading-relaxed whitespace-pre-wrap overflow-x-auto">
            {data.latestMarkdown.slice(0, 2000)}
            {data.latestMarkdown.length > 2000 && <span className="text-slate-500">... (truncated)</span>}
          </div>
        </div>
      )}

      {/* Decisions Timeline */}
      <div className="rounded-2xl border border-slate-800/50 bg-slate-900/30 p-6 opacity-0 animate-slide-in-up" style={{ animationDelay: '200ms', animationFillMode: 'forwards' }}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-heading font-semibold text-slate-200 flex items-center gap-2">
            <Activity className="h-5 w-5 text-cyan-400" />
            Timeline
            {data && <span className="text-xs text-slate-500 font-mono ml-2">({data.total} entries)</span>}
          </h2>
        </div>

        {isLoading && (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="p-4 rounded-xl bg-slate-800/20 animate-pulse">
                <div className="h-4 w-48 bg-slate-800/50 rounded mb-2" />
                <div className="h-3 w-32 bg-slate-800/50 rounded" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="p-6 text-center text-rose-400 text-sm">Failed to load decisions</div>
        )}

        {data && (
          <div className="space-y-2">
            {data.decisions.map((d, i) => (
              <div key={`${d.ts}-${i}`} className="flex items-start gap-4 p-4 rounded-xl bg-slate-800/20 hover:bg-slate-800/30 transition-colors">
                {/* Timeline dot */}
                <div className="flex flex-col items-center pt-1">
                  <div className={`w-3 h-3 rounded-full flex-shrink-0 ${
                    d.type === 'decision' ? 'bg-amber-400' : 'bg-slate-600'
                  }`} />
                  {i < data.decisions.length - 1 && <div className="w-px h-full bg-slate-800 mt-1" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-mono ${
                      d.action.includes('HOLD') ? 'bg-slate-700/50 text-slate-400' :
                      d.action.includes('BUY') || d.action.includes('LONG') ? 'bg-emerald-500/20 text-emerald-400' :
                      d.action.includes('SELL') || d.action.includes('SHORT') ? 'bg-rose-500/20 text-rose-400' :
                      'bg-slate-700/50 text-slate-400'
                    }`}>
                      {d.action}
                    </span>
                    {d.type === 'decision' && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-mono">DECISION</span>
                    )}
                  </div>
                  <p className="text-sm text-slate-300 font-mono">{d.note || '—'}</p>
                  {d.positions && d.positions.length > 0 && (
                    <div className="flex gap-2 mt-2 flex-wrap">
                      {d.positions.map((p: any, j: number) => (
                        <span key={j} className="text-[10px] px-2 py-0.5 rounded bg-slate-700/30 text-slate-400 font-mono">
                          {p.coin || '?'} {p.direction || ''} {p.pnl != null ? `P&L: $${p.pnl}` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="text-right flex-shrink-0">
                  <div className="text-sm font-mono text-slate-200 flex items-center gap-1">
                    <DollarSign className="h-3 w-3 text-amber-400" />
                    {d.accountValue?.toFixed(2) || '?'}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono mt-1">
                    {new Date(d.ts).toLocaleString('en-GB', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {data && data.pages > 1 && (
          <div className="flex items-center justify-center gap-4 mt-6 pt-4 border-t border-slate-800/50">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800/50 text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm font-mono"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <span className="text-xs text-slate-500 font-mono">
              Page {data.page} of {data.pages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(data.pages, p + 1))}
              disabled={page >= data.pages}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800/50 text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-sm font-mono"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
