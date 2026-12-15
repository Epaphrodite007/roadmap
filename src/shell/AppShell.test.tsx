import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import AppShell from '@/shell/AppShell'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/taches" element={<p>contenu</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('AppShell', () => {
  it('affiche la marque, le fil d’Ariane et les 5 liens', () => {
    renderAt('/taches')
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' })
    for (const label of ['Vue d\'ensemble', 'Tâches', 'Roadmap', 'Voyage', 'Paramètres']) {
      expect(within(nav).getByRole('link', { name: label })).toBeInTheDocument()
    }
    expect(screen.queryByRole('link', { name: 'Calendrier' })).toBeNull()
    expect(screen.getByText('Roadmap 2027')).toBeInTheDocument()
    expect(screen.getByText('contenu')).toBeInTheDocument()
    const crumb = document.querySelector('.breadcrumb-current')
    expect(crumb).toHaveTextContent('Tâches')
  })

  it('le bouton Ajout ouvre le formulaire de tâche', async () => {
    renderAt('/taches')
    await userEvent.click(screen.getByRole('button', { name: /Ajout/ }))
    const dialog = await screen.findByRole('dialog', { name: 'Nouvelle tâche' })
    expect(within(dialog).getByLabelText('Titre')).toBeInTheDocument()
  })
})
