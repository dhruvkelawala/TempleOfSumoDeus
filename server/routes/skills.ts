import { Hono } from 'hono';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, basename } from 'node:path';

const app = new Hono();

export interface Skill {
  name: string;
  description: string;
  location: string;
  source: 'workspace' | 'installed';
}

// Parse YAML frontmatter from markdown content
function parseFrontmatter(content: string): { name?: string; description?: string } {
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
  if (!frontmatterMatch) return {};

  const frontmatter = frontmatterMatch[1];
  const result: { name?: string; description?: string } = {};

  // Simple YAML parsing for name and description
  const nameMatch = frontmatter.match(/^name:\s*(.+)$/m);
  if (nameMatch) result.name = nameMatch[1].trim();

  const descMatch = frontmatter.match(/^description:\s*(.+)$/m);
  if (descMatch) result.description = descMatch[1].trim();

  return result;
}

// Get skills from a directory
async function getSkillsFromDir(dirPath: string, source: 'workspace' | 'installed'): Promise<Skill[]> {
  const skills: Skill[] = [];

  try {
    const entries = await readdir(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;

      const skillDir = join(dirPath, entry.name);
      const skillMdPath = join(skillDir, 'SKILL.md');

      try {
        // Check if SKILL.md exists
        await stat(skillMdPath);
        const content = await readFile(skillMdPath, 'utf-8');
        const frontmatter = parseFrontmatter(content);

        skills.push({
          name: frontmatter.name || entry.name,
          description: frontmatter.description || 'No description available',
          location: skillDir,
          source,
        });
      } catch {
        // SKILL.md doesn't exist, skip
        continue;
      }
    }
  } catch {
    // Directory doesn't exist or can't be read
  }

  return skills;
}

app.get('/', async (c) => {
  const workspaceDir = process.env.WORKSPACE_DIR || '/home/openclaw/.openclaw/workspace';

  // Read skills from both directories
  const [workspaceSkills, installedSkills] = await Promise.all([
    getSkillsFromDir(join(workspaceDir, 'skills'), 'workspace'),
    getSkillsFromDir('/home/openclaw/.openclaw/skills', 'installed'),
  ]);

  const allSkills = [...workspaceSkills, ...installedSkills];

  // Sort by name
  allSkills.sort((a, b) => a.name.localeCompare(b.name));

  return c.json({ skills: allSkills });
});

export default app;
