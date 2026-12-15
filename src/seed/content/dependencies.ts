/*
 * Dépendances entre compétences [P] (docs/contenu-initial.md §3).
 * - Backend & API ← Python (fondamentaux), SQL (bases), Réseaux (HTTP).
 * - SQL → intégration dans une API ← Backend (bases) : dépendance au niveau
 *   du module D4 seulement (notée dans D4). Une arête D ← C ferait un cycle
 *   avec C ← D au niveau des compétences.
 * - Docker ← Linux (bases).
 * - Cybersécurité ← Linux, Réseaux, Backend (pour la sécurité des API).
 * - Git est transversal : aucune arête.
 */
import type { SkillCode } from './types'

/** `[compétence, compétence requise]`. */
export const DEPENDENCIES: [SkillCode, SkillCode][] = [
  ['C', 'B'],
  ['C', 'D'],
  ['C', 'G'],
  ['I', 'E'],
  ['H', 'E'],
  ['H', 'G'],
  ['H', 'C'],
]
