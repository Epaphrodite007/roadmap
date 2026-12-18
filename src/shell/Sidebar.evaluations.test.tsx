import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { titleFor } from './routeTitles'
import Sidebar from './Sidebar'

describe('navigation', () => {
  it('onglet Évaluations présent dans la navigation, après Roadmap', () => {
    render(<MemoryRouter><Sidebar /></MemoryRouter>)
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' })
    const links = within(nav).getAllByRole('link').map((a) => a.getAttribute('href'))
    expect(within(nav).getByRole('link', { name: 'Évaluations' })).toHaveAttribute('href', '/evaluations')
    expect(links.indexOf('/evaluations')).toBe(links.indexOf('/roadmap') + 1)
    expect(titleFor('/evaluations/rapport/abc')).toBe('Évaluations')
  })
})
