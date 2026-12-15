import type { MouseEvent } from 'react'
import type { To } from 'react-router-dom'

/**
 * Transitions entre les pages, à la manière d'iOS.
 * - tab : changement d'onglet, la nouvelle page apparaît en fondu en se posant.
 * - push / pop : on entre dans une fiche par la droite, on en ressort par la gauche.
 * - voyage : on plonge dans l'espace.
 *
 * Le lien navigue normalement : on note seulement le sens du mouvement sur <html>, et la feuille
 * de style anime la page qui arrive. On n'utilise plus l'API View Transitions, que Safari sur
 * iPhone affichait mal (page figée, cartes vides, barre d'onglets qui défilait avec la page).
 */
export type NavKind = 'tab' | 'push' | 'pop' | 'voyage'

let clearTimer = 0

export function markNav(kind: NavKind) {
  const root = document.documentElement
  root.dataset.nav = kind
  window.clearTimeout(clearTimer)
  clearTimer = window.setTimeout(() => {
    delete root.dataset.nav
  }, 900)
}

function samePage(to: To) {
  const target = typeof to === 'string' ? to : (to.pathname ?? '')
  return target === window.location.pathname || window.location.hash === `#${target}`
}

export function useGlassNav() {
  return (to: To, kind: NavKind) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (samePage(to)) return
    markNav(kind)
  }
}
