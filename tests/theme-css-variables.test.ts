/**
 * Assert correct CSS variables are set on the root element for each theme variant.
 * We parse globals.css directly and verify the declared custom properties.
 */
import fs from 'fs';
import path from 'path';

const css = fs.readFileSync(path.resolve(__dirname, '../app/globals.css'), 'utf-8');

function extractVars(block: string): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const match of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    vars[match[1].trim()] = match[2].trim();
  }
  return vars;
}

const rootBlock = css.match(/:root\s*\{([^}]+)\}/)?.[1] ?? '';
const darkBlock = css.match(/\.dark\s*\{([^}]+)\}/)?.[1] ?? '';

const rootVars = extractVars(rootBlock);
const darkVars = extractVars(darkBlock);

describe('Theme CSS variables – :root (light)', () => {
  it('sets --color-violet', () => expect(rootVars['--color-violet']).toBe('#6c5ce7'));
  it('sets --color-mint', () => expect(rootVars['--color-mint']).toBe('#00cec9'));
  it('sets --color-ink', () => expect(rootVars['--color-ink']).toBe('#0d0f1a'));
  it('sets --color-surface', () => expect(rootVars['--color-surface']).toBe('#f8f9ff'));
  it('sets --color-success to mint alias', () => expect(rootVars['--color-success']).toBe('var(--color-mint)'));
  it('sets --color-error to coral alias', () => expect(rootVars['--color-error']).toBe('var(--color-coral)'));
  it('sets --color-accent to violet alias', () => expect(rootVars['--color-accent']).toBe('var(--color-violet)'));
  it('sets --shadow-glow-purple', () => expect(rootVars['--shadow-glow-purple']).toBeDefined());
  it('sets --shadow-glow-teal', () => expect(rootVars['--shadow-glow-teal']).toBeDefined());
});

describe('Theme CSS variables – .dark', () => {
  it('overrides --color-surface for dark mode', () => expect(darkVars['--color-surface']).toBe('#111421'));
  it('overrides --color-ink to white for dark mode', () => expect(darkVars['--color-ink']).toBe('#ffffff'));
  it('overrides --color-midnight for dark mode', () => expect(darkVars['--color-midnight']).toBe('#0d0f1a'));
});
