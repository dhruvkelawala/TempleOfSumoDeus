import { useState, useMemo } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { 
  Puzzle, 
  Search, 
  Sparkles, 
  FolderOpen,
  Package,
  X,
  Loader2,
  Code2,
  Cpu
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { fetchSkills, type Skill } from '@/lib/api'

export const Route = createFileRoute('/skills')({ component: SkillsPage })

function SkillCard({ 
  skill, 
  index,
}: { 
  skill: Skill
  index: number
}) {
  const isWorkspace = skill.source === 'workspace'
  
  return (
    <div 
      className={`
        group relative rounded-2xl border transition-all duration-300 overflow-hidden
        ${isWorkspace 
          ? 'bg-slate-900/40 border-cyan-500/20 hover:border-cyan-500/40 hover:shadow-lg hover:shadow-cyan-500/10' 
          : 'bg-slate-900/40 border-amber-500/20 hover:border-amber-500/40 hover:shadow-lg hover:shadow-amber-500/10'
        }
        opacity-0 animate-slide-in-up
      `}
      style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'forwards' }}
    >
      {/* Gradient Background on Hover */}
      <div className={`
        absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500
        ${isWorkspace 
          ? 'bg-gradient-to-br from-cyan-500/5 to-purple-500/5' 
          : 'bg-gradient-to-br from-amber-500/5 to-orange-500/5'
        }
      `} />
      
      {/* Source Badge */}
      <div className="absolute top-4 right-4">
        <span className={`
          inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase tracking-wider border
          ${isWorkspace 
            ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400' 
            : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
          }
        `}>
          {isWorkspace ? <Code2 className="h-3 w-3" /> : <Package className="h-3 w-3" />}
          {skill.source}
        </span>
      </div>

      <div className="relative z-10 p-6">
        {/* Icon & Name */}
        <div className="flex items-start gap-4 mb-4">
          <div className={`
            flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300
            ${isWorkspace 
              ? 'bg-cyan-500/10 text-cyan-400 group-hover:bg-cyan-500/20 group-hover:shadow-[0_0_20px_rgba(6,182,212,0.3)]' 
              : 'bg-amber-500/10 text-amber-400 group-hover:bg-amber-500/20 group-hover:shadow-[0_0_20px_rgba(251,191,36,0.3)]'
            }
          `}>
            <Puzzle className="h-6 w-6" />
          </div>
          <div className="flex-1 min-w-0 pr-16">
            <h3 className="text-lg font-heading font-semibold text-slate-100 group-hover:text-white transition-colors truncate">
              {skill.name}
            </h3>
            <p className="text-xs text-slate-500 font-mono mt-1 truncate">
              {skill.location}
            </p>
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-slate-400 leading-relaxed line-clamp-3 group-hover:text-slate-300 transition-colors">
          {skill.description}
        </p>
      </div>

      {/* Bottom Border Glow */}
      <div className={`
        absolute bottom-0 left-0 right-0 h-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300
        ${isWorkspace 
          ? 'bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent' 
          : 'bg-gradient-to-r from-transparent via-amber-500/50 to-transparent'
        }
      `} />
    </div>
  )
}

function EmptyState({ searchQuery, onClear }: { searchQuery: string; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="relative mb-6">
        <div className="w-20 h-20 rounded-2xl bg-slate-800/50 flex items-center justify-center">
          <FolderOpen className="h-10 w-10 text-slate-600" />
        </div>
        <div className="absolute inset-0 rounded-2xl bg-amber-500/10 blur-xl" />
      </div>
      <h3 className="text-lg font-heading font-semibold text-slate-300 mb-2">
        No skills found
      </h3>
      <p className="text-slate-500 text-sm max-w-sm mb-4">
        No skills match &quot;{searchQuery}&quot;. Try adjusting your search terms.
      </p>
      <button
        onClick={onClear}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800/50 border border-slate-700/50 text-slate-400 hover:text-slate-200 hover:border-slate-600 transition-all text-sm font-medium"
      >
        <X className="h-4 w-4" />
        Clear search
      </button>
    </div>
  )
}

function InitialState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="relative mb-8">
        <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-amber-500/20 flex items-center justify-center border border-cyan-500/20">
          <Sparkles className="h-12 w-12 text-cyan-400" />
        </div>
        <div className="absolute inset-0 rounded-2xl bg-cyan-500/10 blur-2xl" />
      </div>
      
      <h3 className="text-xl font-heading font-semibold text-slate-200 mb-2">
        Divine Powers Available
      </h3>
      <p className="text-slate-500 text-sm max-w-md">
        Browse the complete collection of skills and capabilities at your disposal. 
        Workspace skills are cyan, installed skills are gold.
      </p>
    </div>
  )
}

function SkillsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  
  const { data, isLoading, error } = useQuery({
    queryKey: ['skills'],
    queryFn: fetchSkills,
  })

  const skills = data?.skills || []

  // Filter and group skills
  const filteredSkills = useMemo(() => {
    if (!searchQuery.trim()) return skills
    
    const query = searchQuery.toLowerCase()
    return skills.filter(skill => 
      skill.name.toLowerCase().includes(query) ||
      skill.description.toLowerCase().includes(query)
    )
  }, [skills, searchQuery])

  const workspaceSkills = useMemo(() => 
    filteredSkills.filter(s => s.source === 'workspace'),
    [filteredSkills]
  )
  
  const installedSkills = useMemo(() => 
    filteredSkills.filter(s => s.source === 'installed'),
    [filteredSkills]
  )

  const clearSearch = () => setSearchQuery('')

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/15 to-amber-500/15 border border-cyan-500/20">
          <Cpu className="h-5 w-5 text-cyan-400" />
        </div>
        <div>
          <h2 className="text-2xl font-heading font-bold text-slate-100">Skills</h2>
          <p className="text-sm text-slate-500 font-mono">
            {isLoading ? 'Loading divine powers...' : 
             `${skills.length} capabilities available`}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <div className={`
          relative flex items-center gap-3 rounded-2xl border bg-slate-900/50 px-4 py-3
          transition-all duration-300 search-glow
          ${isLoading ? 'border-cyan-500/30' : 'border-slate-700'}
          focus-within:border-cyan-500/50
        `}>
          <Search className={`h-5 w-5 transition-colors ${isLoading ? 'text-cyan-400' : 'text-slate-500'}`} />
          
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search skills by name or description..."
            className="flex-1 bg-transparent text-slate-100 placeholder:text-slate-600 focus:outline-none text-base"
            disabled={isLoading}
          />
          
          {searchQuery && (
            <button
              onClick={clearSearch}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      {!isLoading && !error && skills.length > 0 && (
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-500">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            {workspaceSkills.length} workspace
          </span>
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            {installedSkills.length} installed
          </span>
          {searchQuery && (
            <span className="text-slate-400">
              ({filteredSkills.length} filtered)
            </span>
          )}
        </div>
      )}

      {/* Content */}
      <div className="space-y-8">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div 
                key={i} 
                className="h-32 rounded-xl bg-slate-800/30 shimmer"
                style={{ animationDelay: `${i * 100}ms` }}
              />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="relative mb-6">
              <div className="w-20 h-20 rounded-2xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
                <X className="h-10 w-10 text-red-400" />
              </div>
            </div>
            <h3 className="text-lg font-heading font-semibold text-red-400 mb-2">Failed to load skills</h3>
            <p className="text-slate-500 text-sm max-w-sm">
              {(error as Error).message || 'An error occurred while fetching skills.'}
            </p>
          </div>
        ) : skills.length === 0 ? (
          <InitialState />
        ) : filteredSkills.length === 0 ? (
          <EmptyState searchQuery={searchQuery} onClear={clearSearch} />
        ) : (
          <>
            {/* Workspace Skills */}
            {workspaceSkills.length > 0 && (
              <div>
                <h3 className="text-sm font-heading font-semibold text-cyan-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Code2 className="h-4 w-4" />
                  Workspace Skills
                  <span className="text-xs font-mono text-cyan-400/60 normal-case">
                    ({workspaceSkills.length})
                  </span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {workspaceSkills.map((skill, index) => (
                    <SkillCard 
                      key={skill.location} 
                      skill={skill} 
                      index={index}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Installed Skills */}
            {installedSkills.length > 0 && (
              <div>
                <h3 className="text-sm font-heading font-semibold text-amber-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Installed Skills
                  <span className="text-xs font-mono text-amber-400/60 normal-case">
                    ({installedSkills.length})
                  </span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {installedSkills.map((skill, index) => (
                    <SkillCard 
                      key={skill.location} 
                      skill={skill} 
                      index={index + workspaceSkills.length}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
