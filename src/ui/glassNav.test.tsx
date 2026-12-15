import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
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
    delete document.documentElement.dataset.nav
  })

  it('navigue normalement et note le sens du mouvement', async () => {
    setup()
    await userEvent.click(screen.getByRole('link', { name: 'Aller' }))
    expect(screen.getByText('Page B')).toBeInTheDocument()
    expect(document.documentElement.dataset.nav).toBe('push')
  })

  it("n'utilise pas l'API View Transitions", async () => {
    let called = false
    ;(document as { startViewTransition?: unknown }).startViewTransition = () => {
      called = true
    }
    setup()
    await userEvent.click(screen.getByRole('link', { name: 'Aller' }))
    expect(called).toBe(false)
    expect(screen.getByText('Page B')).toBeInTheDocument()
    delete (document as { startViewTransition?: unknown }).startViewTransition
  })
})
