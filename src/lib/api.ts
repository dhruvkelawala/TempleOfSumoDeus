// Local API client for mission-control server

const API_BASE_URL = '/api/'

export interface CronJob {
  id: string
  name: string
  schedule: string | { type: string; expression?: string; interval?: string }
  enabled: boolean
  lastRun?: string | null
  nextRun?: string | null
  lastStatus?: 'success' | 'failure' | 'running' | null
  description?: string
}

export interface CronRun {
  id: string
  jobId: string
  jobName: string
  status: 'success' | 'failure' | 'running'
  startedAt: string
  finishedAt?: string | null
  output?: string
  error?: string
}

export interface Activity {
  id: string
  type: string
  description: string
  timestamp: number
  metadata?: string
}

export interface ActivityResponse {
  activities: Activity[]
  limit: number
  offset: number
  total?: number
}

export interface CalendarResponse {
  cronJobs: CronJob[]
}

export interface SearchResult {
  file: string
  snippets: string[]
}

export interface SearchResponse {
  query: string
  results: SearchResult[]
  count: number
}

async function fetchAPI<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })

  if (!res.ok) {
    throw new Error(`API request failed: ${res.status} ${res.statusText}`)
  }

  return res.json()
}

export interface TradingStatus {
  balance: number
  target: number
  progress: number
  lastAction: string
  lastUpdate: string
}

export interface Skill {
  name: string
  description: string
  location: string
  source: 'workspace' | 'installed'
}

export interface SkillsResponse {
  skills: Skill[]
}

// Usage API Types
export interface TokenUsage {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
  totalTokens: number
  totalCost: number
  inputCost: number
  outputCost: number
  cacheReadCost: number
  cacheWriteCost: number
  missingCostEntries: number
  messageCounts?: {
    total: number
    user: number
    assistant: number
    toolCalls: number
    toolResults: number
    errors: number
  }
  modelUsage?: Array<{
    provider?: string
    model?: string
    count: number
    totals: {
      input: number
      output: number
      totalTokens: number
      totalCost: number
    }
  }>
}

export interface SessionUsage {
  key: string
  label?: string
  sessionId?: string
  updatedAt?: number
  agentId?: string
  channel?: string
  model?: string
  usage: TokenUsage | null
}

export interface UsageResponse {
  updatedAt: number
  startDate: string
  endDate: string
  sessions: SessionUsage[]
  totals: Omit<TokenUsage, 'messageCounts' | 'modelUsage'>
  aggregates: {
    messages: {
      total: number
      user: number
      assistant: number
      toolCalls: number
      toolResults: number
      errors: number
    }
    tools: {
      totalCalls: number
      uniqueTools: number
      tools: Array<{ name: string; count: number }>
    }
    byModel: Array<{
      provider?: string
      model?: string
      count: number
      totals: {
        input: number
        output: number
        totalTokens: number
        totalCost: number
      }
    }>
    byProvider: Array<{
      provider?: string
      count: number
      totals: {
        totalTokens: number
        totalCost: number
      }
    }>
    daily: Array<{
      date: string
      tokens: number
      cost: number
      messages: number
      toolCalls: number
      errors: number
    }>
  }
}

export interface SessionUsageResponse extends UsageResponse {
  session: SessionUsage
}

// Helper type for non-null usage
export type NonNullTokenUsage = NonNullable<TokenUsage>

// Activity API
export async function fetchActivities(limit: number = 20, offset: number = 0): Promise<ActivityResponse> {
  return fetchAPI<ActivityResponse>(`activity?limit=${limit}&offset=${offset}`)
}

// Get total activity count
export async function fetchActivityCount(): Promise<number> {
  // Use limit=1 to minimize data transfer, we'll get total from the response if available
  // For now, we just fetch minimal data and the count will be derived from array length
  // In a real implementation, you'd add a dedicated count endpoint
  const response = await fetchAPI<ActivityResponse>('activity?limit=1&offset=0')
  // Return the count - if total is not provided, we can't know the exact count
  // So we'll fetch a small batch and show that as an indicator
  return response.activities.length
}

// Trading API
export async function fetchTradingStatus(): Promise<TradingStatus> {
  return fetchAPI<TradingStatus>('trading')
}

// Calendar API
export async function fetchCalendar(): Promise<CalendarResponse> {
  return fetchAPI<CalendarResponse>('calendar')
}

// Search API
export async function searchFiles(query: string): Promise<SearchResponse> {
  return fetchAPI<SearchResponse>(`search?q=${encodeURIComponent(query)}`)
}

// Skills API
export async function fetchSkills(): Promise<SkillsResponse> {
  return fetchAPI<SkillsResponse>('skills')
}

// Legacy gateway API functions - updated to use local API
export async function fetchCronJobs(): Promise<CronJob[]> {
  const data = await fetchCalendar()
  return data.cronJobs || []
}

export async function fetchCronRuns(_jobId: string): Promise<CronRun[]> {
  // This endpoint doesn't exist in the new API yet, return empty for now
  return []
}

export function formatSchedule(schedule: CronJob['schedule']): string {
  if (typeof schedule === 'string') {
    return schedule
  }
  if (schedule && typeof schedule === 'object') {
    if (schedule.type === 'cron' && schedule.expression) {
      return schedule.expression
    }
    if (schedule.type === 'interval' && schedule.interval) {
      return `Every ${schedule.interval}`
    }
    if (schedule.expression) {
      return schedule.expression
    }
    if (schedule.interval) {
      return `Every ${schedule.interval}`
    }
    return JSON.stringify(schedule)
  }
  return String(schedule ?? 'n/a')
}

export function formatRelativeTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return dateStr
  
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSec = Math.round(diffMs / 1000)
  const diffMin = Math.round(diffSec / 60)
  const diffHour = Math.round(diffMin / 60)
  const diffDay = Math.round(diffHour / 24)
  
  if (diffSec < 60) return 'just now'
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHour < 24) return `${diffHour}h ago`
  if (diffDay < 7) return `${diffDay}d ago`
  
  return date.toLocaleDateString()
}

export function formatNextRun(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return dateStr
  
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  
  if (diffMs < 0) return 'overdue'
  
  const diffSec = Math.round(diffMs / 1000)
  const diffMin = Math.round(diffSec / 60)
  const diffHour = Math.round(diffMin / 60)
  const diffDay = Math.round(diffHour / 24)
  
  if (diffSec < 60) return 'in seconds'
  if (diffMin < 60) return `in ${diffMin}m`
  if (diffHour < 24) return `in ${diffHour}h`
  if (diffDay < 7) return `in ${diffDay}d`
  
  return date.toLocaleDateString()
}

// Usage API
export async function fetchUsage(days?: number): Promise<UsageResponse> {
  const params = days ? `?days=${days}` : ''
  return fetchAPI<UsageResponse>(`usage${params}`)
}

export async function fetchSessionUsage(sessionKey: string, days?: number): Promise<SessionUsageResponse> {
  const params = days ? `?days=${days}` : ''
  return fetchAPI<SessionUsageResponse>(`usage/${encodeURIComponent(sessionKey)}${params}`)
}

// Format currency
export function formatCost(cost: number): string {
  return `$${cost.toFixed(4)}`
}

// Format tokens with commas
export function formatTokens(tokens: number): string {
  return tokens.toLocaleString()
}

// Format percentage
export function formatPercent(value: number, total: number): string {
  if (total === 0) return '0%'
  return `${Math.round((value / total) * 100)}%`
}

// Format date range
export function formatDateRange(startDate: string, endDate: string): string {
  const start = new Date(startDate)
  const end = new Date(endDate)
  const now = new Date()
  
  // If within current year, don't show year
  const showYear = start.getFullYear() !== now.getFullYear() || end.getFullYear() !== now.getFullYear()
  
  const formatOpts: Intl.DateTimeFormatOptions = { 
    month: 'short', 
    day: 'numeric',
    ...(showYear && { year: 'numeric' })
  }
  
  return `${start.toLocaleDateString('en-US', formatOpts)} - ${end.toLocaleDateString('en-US', formatOpts)}`
}
