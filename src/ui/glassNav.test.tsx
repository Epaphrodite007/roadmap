import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useGlassNav } from './glassNav'

function Page() {
  const go = useGlassNav()
  return (
    <Link to="/b" onClick={go('/b', 'push')}>
      Aller
    </Link>
  )
}

function setup() {
  render(
    <MemoryRouter initialEntries={['/a']}>
      <main className="main-viewport">
        <Routes>
          <Route path="/a" element={<Page />} />
          <Route path="/b" element={<p>Page B</p>} />
        </Routes>
      </main>
    </MemoryRouter>,
  )
}

describe('useGlassNav', () => {
  afterEach(() => {
    delete (document as { startViewTransition?: unknown }).startViewTransition
    delete document.documentElement.dataset.nav
  })

  it('navigue normalement sans View Transitions', async () => {
    setup()
    await userEvent.click(screen.getByRole('link', { name: 'Aller' }))
    expect(screen.getByText('Page B')).toBeInTheDocument()
  })

  it('passe par une View Transition quand le navigateur sait le faire', async () => {
    const start = vi.fn((update: () => Promise<void>) => ({ finished: update() }))
    ;(document as { startViewTransition?: unknown }).startViewTransition = start
    setup()
    await userEvent.click(screen.getByRole('link', { name: 'Aller' }))
    expect(start).toHaveBeenCalledOnce()
    await waitFor(() => expect(screen.getByText('Page B')).toBeInTheDocument())
    await waitFor(() => expect(document.documentElement.dataset.nav).toBeUndefined())
  })
})
