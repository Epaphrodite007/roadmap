import { describe, expect, it } from 'vitest'
import { checkCStyle } from './cstyle'

const f = (name: string, content: string) => [{ name, content }]
const byRule = (r: ReturnType<typeof checkCStyle>, id: string) => r.find((x) => x.rule === id)!

const CLEAN = `#include <stddef.h>

size_t my_strlen(const char *s)
{
    size_t n = 0;

    while (s[n])
        n++;
    return n;
}
`

describe('checkCStyle', () => {
  it('fichier propre : 5 règles, aucune violation', () => {
    const r = checkCStyle(f('my_strlen.c', CLEAN))
    expect(r.map((x) => x.rule)).toEqual(['C-F3', 'C-F4', 'C-F5', 'C-O3', 'C-L3'])
    for (const x of r) {
      expect(x.violations).toEqual([])
      expect(x.label.endsWith('(norme partielle)')).toBe(true)
    }
  })

  it('C-F3 : ligne trop longue', () => {
    const src = `int x;\nint y = ${'1 + '.repeat(25)}1;\n`
    const v = byRule(checkCStyle(f('a.c', src)), 'C-F3').violations
    expect(v).toHaveLength(1)
    expect(v[0]).toMatch(/^a\.c:2 : ligne de \d+ colonnes$/)
    expect(byRule(checkCStyle(f('a.c', `// ${'x'.repeat(77)}\n`)), 'C-F3').violations).toEqual([])
  })

  it('C-F4 : corps de 21 lignes (et 20 accepté)', () => {
    const mk = (n: number) =>
      `int f(void)\n{\n${'    g();\n'.repeat(n)}}\n`
    expect(byRule(checkCStyle(f('b.c', mk(21))), 'C-F4').violations).toHaveLength(1)
    expect(byRule(checkCStyle(f('b.c', mk(21))), 'C-F4').violations[0]).toContain('b.c:1')
    expect(byRule(checkCStyle(f('b.c', mk(20))), 'C-F4').violations).toEqual([])
  })

  it('C-F5 : 5 paramètres', () => {
    const v = byRule(checkCStyle(f('c.c', 'int f(int a, int b, int c, int d, int e)\n{\n    return a;\n}\n')), 'C-F5').violations
    expect(v).toHaveLength(1)
    expect(v[0]).toContain('c.c:1')
    expect(byRule(checkCStyle(f('c.c', 'int f(int a, int b, int c, int d)\n{\n    return a;\n}\n')), 'C-F5').violations).toEqual([])
    expect(byRule(checkCStyle(f('c.c', 'int f(void)\n{\n    return 1;\n}\n')), 'C-F5').violations).toEqual([])
  })

  it('C-O3 : plus de 5 fonctions dans un .c', () => {
    const fn = (i: number) => `int f${i}(void)\n{\n    return ${i};\n}\n`
    const six = Array.from({ length: 6 }, (_, i) => fn(i)).join('\n')
    const five = Array.from({ length: 5 }, (_, i) => fn(i)).join('\n')
    expect(byRule(checkCStyle(f('d.c', six)), 'C-O3').violations).toHaveLength(1)
    expect(byRule(checkCStyle(f('d.c', five)), 'C-O3').violations).toEqual([])
    expect(byRule(checkCStyle(f('d.h', six)), 'C-O3').violations).toEqual([])
  })

  it('C-L3 : espace en fin de ligne', () => {
    const v = byRule(checkCStyle(f('e.c', 'int x; \nint y;\t\nint z;\n')), 'C-L3').violations
    expect(v).toEqual(['e.c:1 : espace en fin de ligne', 'e.c:2 : espace en fin de ligne'])
  })

  it('ignore les fichiers autres que .c/.h', () => {
    const r = checkCStyle(f('notes.txt', 'x '.repeat(100)))
    for (const x of r) expect(x.violations).toEqual([])
  })
})
