import { Hono } from 'hono';
import { execSync } from 'node:child_process';

const app = new Hono();

function getWorkspaceDir() {
  return process.env.WORKSPACE_DIR || '/home/openclaw/.openclaw/workspace';
}

app.get('/', async (c) => {
  const query = c.req.query('q');

  if (!query) {
    return c.json({ error: 'Missing search query parameter "q"' }, 400);
  }

  try {
    // Search .md files in specific subdirectories only
    const escaped = query.replace(/[\\'"$`!(){}[\]|;&<>]/g, '\\$&');
    const dirs = [
      'memory', 'trading', 'sumo-game', 'skills',
    ].map(d => `"${getWorkspaceDir()}/${d}"`).join(' ');
    const files = [
      'MEMORY.md', 'AGENTS.md', 'SOUL.md', 'USER.md', 'TOOLS.md', 'IDENTITY.md',
    ].map(f => `"${getWorkspaceDir()}/${f}"`).join(' ');
    const cmd = `{ grep -rn -i --include="*.md" --max-count=2 -- "${escaped}" ${dirs} 2>/dev/null; grep -n -i --max-count=2 -- "${escaped}" ${files} 2>/dev/null; } | head -30`;
    console.log('[search] cmd:', cmd);
    
    let output = '';
    try {
      output = execSync(cmd, { encoding: 'utf-8', timeout: 10000 });
    } catch (e: any) {
      if (e.status === 1) return c.json({ query, results: [], count: 0 });
      throw e;
    }

    const lines = output.trim().split('\n').filter(Boolean);
    
    // Group by file
    const fileMap = new Map<string, string[]>();
    for (const line of lines) {
      // Format: /path/to/file.md:123:content
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      const rest = line.slice(colonIdx + 1);
      const colonIdx2 = rest.indexOf(':');
      if (colonIdx2 === -1) continue;
      
      const file = line.slice(0, colonIdx);
      const content = rest.slice(colonIdx2 + 1);
      const relFile = file.replace(getWorkspaceDir() + '/', '');
      if (!fileMap.has(relFile)) fileMap.set(relFile, []);
      fileMap.get(relFile)!.push(content.trim());
    }

    const results = Array.from(fileMap.entries()).map(([file, snippets]) => ({
      file,
      snippets: snippets.slice(0, 3),
    }));

    return c.json({ query, results, count: results.length });
  } catch (error) {
    return c.json({ error: 'Search failed', query, results: [] }, 500);
  }
});

export default app;
