import type { MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate, type To } from 'react-router-dom'

/**
 * Transitions entre les pages, à la manière d'iOS, avec l'API View Transitions du navigateur.
 * - tab : changement d'onglet, la nouvelle page apparaît en fondu en se posant.
 * - push / pop : on entre dans une fiche par la droite, on en ressort par la gauche.
 * - voyage : on plonge dans l'espace.
 * Sans l'API (anciens navigateurs, tests), le lien navigue normalement.
 */
export type NavKind = 'tab' | 'push' | 'pop' | 'voyage'

type VTDocument = Document & {
  startViewTransition?: (update: () => Promise<void>) => { finished: Promise<void> }
}

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))

/** Attend que la nouvelle page soit dessinée (et chargée), sans jamais bloquer plus de 400 ms. */
async function pageReady(before: Element | null) {
  const end = performance.now() + 400
  while (performance.now() < end) {
    const page = document.querySelector('.main-viewport')?.firstElementChild ?? null
    const loading = document.querySelector('.main-viewport > [role="status"]')
    if (page !== before && !loading) return
    await wait(16)
  }
}

export function useGlassNav() {
  const navigate = useNavigate()
  return (to: To, kind: NavKind) => (e: MouseEvent<HTMLAnchorElement>) => {
    const doc = document as VTDocument
    if (typeof doc.startViewTransition !== 'function') return
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const target = typeof to === 'string' ? to : (to.pathname ?? '')
    if (target === window.location.pathname || window.location.hash === `#${target}`) return
    e.preventDefault()
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const root = document.documentElement
    root.dataset.nav = reduced ? 'fade' : kind
    const before = document.querySelector('.main-viewport')?.firstElementChild ?? null
    const vt = doc.startViewTransition(async () => {
      flushSync(() => navigate(to))
      await pageReady(before)
    })
    void vt.finished.finally(() => {
      delete root.dataset.nav
    })
  }
}
