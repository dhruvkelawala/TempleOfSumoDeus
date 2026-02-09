import { useState, useEffect, useRef } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { 
  Search, 
  FileText, 
  AlertCircle, 
  Loader2, 
  Terminal,
  X,
  FolderOpen,
  Hash,
  ArrowRight,
  Sparkles
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { searchFiles, type SearchResult } from '@/lib/api'

export const Route = createFileRoute('/search')({ component: SearchPage })

function HighlightedText({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>
  
  const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'))
  
  return (
    <>
      {parts.map((part, i) => 
        part.toLowerCase() === query.toLowerCase() ? (
          <mark 
            key={i} 
            className="bg-cyan-500/20 text-cyan-300 px-0.5 rounded"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}

function ResultCard({ 
  result, 
  query, 
  index,
  isSelected,
  onSelect
}: { 
  result: SearchResult
  query: string
  index: number
  isSelected: boolean
  onSelect: () => void
}) {
  const cardRef = useRef<HTMLDivElement>(null)
  
  useEffect(() => {
    if (isSelected && cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [isSelected])

  // Extract filename and path
  const lastSlashIndex = result.file.lastIndexOf('/')
  const fileName = lastSlashIndex >= 0 ? result.file.slice(lastSlashIndex + 1) : result.file
  const filePath = lastSlashIndex >= 0 ? result.file.slice(0, lastSlashIndex + 1) : ''

  return (
    <div 
      ref={cardRef}
      onClick={onSelect}
      className={`
        group relative rounded-xl border transition-all duration-300 cursor-pointer overflow-hidden
        ${isSelected 
          ? 'bg-slate-800/70 border-cyan-500/40 shadow-lg shadow-cyan-500/10' 
          : 'bg-slate-900/40 border-slate-800/50 hover:border-slate-700/50 hover:bg-slate-800/40'
        }
        opacity-0 animate-slide-in-up
      `}
      style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'forwards' }}
    >
      {/* Selection Indicator */}
      <div className={`
        absolute left-0 top-0 bottom-0 w-1 transition-all duration-300
        ${isSelected ? 'bg-cyan-500 opacity-100' : 'bg-slate-700 opacity-0 group-hover:opacity-50'}
      `} />
      
      <div className="p-5 pl-6">
        {/* File Header */}
        <div className="flex items-start gap-3 mb-3">
          <div className={`
            flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-300
            ${isSelected ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800/50 text-slate-500 group-hover:text-cyan-400 group-hover:bg-cyan-500/10'}
          `}>
            <FileText className="h-5 w-5" />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-mono text-slate-500 truncate">
                {filePath}
              </span>
              <span className="text-sm font-mono text-slate-200 font-medium">
                <HighlightedText text={fileName} query={query} />
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-mono text-slate-600 uppercase tracking-wider">
                {result.file.split('.').pop() || 'file'}
              </span>
              <span className="text-slate-700">•</span>
              <span className="text-[10px] font-mono text-slate-600">
                {result.snippets.length} match{result.snippets.length !== 1 ? 'es' : ''}
              </span>
            </div>
          </div>
          
          <ArrowRight className={`
            h-5 w-5 transition-all duration-300
            ${isSelected ? 'text-cyan-400 translate-x-0 opacity-100' : 'text-slate-600 -translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100'}
          `} />
        </div>
        
        {/* Snippets */}
        {result.snippets.length > 0 && (
          <div className="space-y-2">
            {result.snippets.slice(0, isSelected ? 5 : 2).map((snippet, i) => (
              <div 
                key={i}
                className={`
                  mono-block p-3 text-xs transition-all duration-300
                  ${isSelected ? 'bg-slate-950/50 border-slate-700/50' : 'bg-slate-950/30 border-transparent'}
                `}
              >
                <p className="text-slate-400 font-mono leading-relaxed line-clamp-2">
                  <HighlightedText text={snippet} query={query} />
                </p>
              </div>
            ))}
            {!isSelected && result.snippets.length > 2 && (
              <div className="text-xs text-slate-600 font-mono pl-3">
                +{result.snippets.length - 2} more...
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function EmptyState({ query }: { query: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="relative mb-6">
        <div className="w-20 h-20 rounded-2xl bg-slate-800/50 flex items-center justify-center">
          <FolderOpen className="h-10 w-10 text-slate-600" />
        </div>
        <div className="absolute inset-0 rounded-2xl bg-emerald-500/10 blur-xl" />
      </div>
      <h3 className="text-lg font-heading font-semibold text-slate-300 mb-2">
        No results for "{query}"
      </h3>
      <p className="text-slate-500 text-sm max-w-sm">
        Try adjusting your search terms or check for typos. You can search for file names, content, or paths.
      </p>
    </div>
  )
}

function InitialState() {
  const suggestions = [
    { icon: Hash, label: 'Recent tags', examples: ['memory', 'agent', 'task'] },
    { icon: FileText, label: 'File types', examples: ['.md', '.json', '.txt'] },
    { icon: Terminal, label: 'Commands', examples: ['search', 'run', 'create'] },
  ]

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="relative mb-8">
        <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 flex items-center justify-center border border-emerald-500/20">
          <Sparkles className="h-12 w-12 text-emerald-400" />
        </div>
        <div className="absolute inset-0 rounded-2xl bg-emerald-500/10 blur-2xl" />
      </div>
      
      <h3 className="text-xl font-heading font-semibold text-slate-200 mb-2">
        Search Your Memory
      </h3>
      <p className="text-slate-500 text-sm max-w-md mb-8">
        Enter a query above to search through memory files, logs, and agent history. 
        Results appear instantly with highlighted matches.
      </p>
      
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl">
        {suggestions.map((item, i) => (
          <div 
            key={item.label}
            className="rounded-xl bg-slate-900/30 border border-slate-800/50 p-4 text-left opacity-0 animate-scale-in"
            style={{ animationDelay: `${i * 100}ms`, animationFillMode: 'forwards' }}
          >
            <div className="flex items-center gap-2 mb-3">
              <item.icon className="h-4 w-4 text-slate-500" />
              <span className="text-xs font-mono text-slate-500 uppercase tracking-wider">{item.label}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {item.examples.map(ex => (
                <span key={ex} className="px-2 py-1 rounded-md bg-slate-800/50 text-xs text-slate-400 font-mono">
                  {ex}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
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
      <h3 className="text-lg font-heading font-semibold text-red-400 mb-2">Search Error</h3>
      <p className="text-slate-500 text-sm max-w-sm mb-6">
        {error.message || 'Failed to perform search. Please check your connection and try again.'}
      </p>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors text-sm font-medium"
      >
        Try Again
      </button>
    </div>
  )
}

function SearchPage() {
  const [query, setQuery] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const searchResults = useQuery({
    queryKey: ['search', searchQuery],
    queryFn: () => searchFiles(searchQuery),
    enabled: searchQuery.length > 0,
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      setSearchQuery(query.trim())
      setSelectedIndex(null)
    }
  }

  const clearSearch = () => {
    setQuery('')
    setSearchQuery('')
    setSelectedIndex(null)
    inputRef.current?.focus()
  }

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!searchResults.data?.results.length) return
      
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex(prev => 
          prev === null || prev >= searchResults.data!.results.length - 1 ? 0 : prev + 1
        )
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex(prev => 
          prev === null || prev <= 0 ? searchResults.data!.results.length - 1 : prev - 1
        )
      } else if (e.key === 'Escape') {
        setSelectedIndex(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [searchResults.data?.results.length])

  const results = searchResults.data?.results || []
  const hasSearched = searchQuery.length > 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/20">
          <Terminal className="h-5 w-5 text-emerald-400" />
        </div>
        <div>
          <h2 className="text-2xl font-heading font-bold text-slate-100">Search</h2>
          <p className="text-sm text-slate-500 font-mono">
            Full-text search across memory files
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="relative">
        <div className={`
          relative flex items-center gap-3 rounded-2xl border bg-slate-900/50 px-4 py-3
          transition-all duration-300 search-glow
          ${searchResults.isLoading ? 'border-cyan-500/30' : 'border-slate-700'}
          focus-within:border-cyan-500/50
        `}>
          <Search className={`h-5 w-5 transition-colors ${searchResults.isLoading ? 'text-cyan-400' : 'text-slate-500'}`} />
          
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search memory files, logs, and history..."
            className="flex-1 bg-transparent text-slate-100 placeholder:text-slate-600 focus:outline-none text-base"
          />
          
          {query && (
            <button
              type="button"
              onClick={clearSearch}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          
          <button
            type="submit"
            disabled={!query.trim() || searchResults.isLoading}
            className="px-5 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-medium text-sm hover:bg-cyan-500/20 hover:border-cyan-500/30 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-cyan-500/10"
          >
            {searchResults.isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              'Search'
            )}
          </button>
        </div>
        
        {/* Keyboard Hint */}
        <div className="absolute right-0 -bottom-6 text-[10px] text-slate-600 font-mono hidden sm:block">
          Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-500">Enter</kbd> to search
        </div>
      </form>

      {/* Results */}
      <div className="pt-2">
        {!hasSearched ? (
          <InitialState />
        ) : searchResults.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div 
                key={i} 
                className="h-32 rounded-xl bg-slate-800/30 shimmer"
                style={{ animationDelay: `${i * 100}ms` }}
              />
            ))}
          </div>
        ) : searchResults.error ? (
          <ErrorState error={searchResults.error as Error} onRetry={() => searchResults.refetch()} />
        ) : searchResults.data ? (
          <div className="space-y-4">
            {/* Results Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-sm text-slate-400">
                  Found <span className="text-emerald-400 font-mono font-semibold">{searchResults.data.count}</span> result{searchResults.data.count !== 1 ? 's' : ''}
                </span>
                {results.length > 0 && (
                  <span className="text-xs text-slate-600 font-mono">
                    ({results.length} files)
                  </span>
                )}
              </div>
              <span className="text-xs text-slate-600 font-mono truncate max-w-[200px] sm:max-w-md">
                "{searchResults.data.query}"
              </span>
            </div>

            {/* Results List */}
            {results.length === 0 ? (
              <EmptyState query={searchQuery} />
            ) : (
              <div className="space-y-3">
                {results.map((result, index) => (
                  <ResultCard
                    key={index}
                    result={result}
                    query={searchQuery}
                    index={index}
                    isSelected={selectedIndex === index}
                    onSelect={() => setSelectedIndex(selectedIndex === index ? null : index)}
                  />
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* Footer Tip */}
      {hasSearched && results.length > 0 && (
        <div className="flex items-center justify-center pt-4 text-xs text-slate-600 font-mono">
          <span>Use <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-500 mx-1">↑</kbd> <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-500 mx-1">↓</kbd> to navigate, <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-500 mx-1">Esc</kbd> to clear selection</span>
        </div>
      )}
    </div>
  )
}
