import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { db } from '@/db/db'

const seed = vi.hoisted(() => ({ failures: 1, calls: 0 }))
vi.mock('@/seed/seed', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/seed/seed')>()
  return {
    ...actual,
    seedIfEmpty: vi.fn((...args: Parameters<typeof actual.seedIfEmpty>) => {
      seed.calls += 1
      if (seed.calls <= seed.failures) return Promise.reject(new Error('stockage indisponible'))
      return actual.seedIfEmpty(...args)
    }),
  }
})

describe('App — échec du préchargement', () => {
  it('affiche une erreur en français puis « Réessayer » relance le préchargement', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de préparer ton parcours.')
    expect(error).toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(await screen.findByText('Roadmap 2027')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(seed.calls).toBe(2)
    expect(await db.skills.count()).toBe(10)
    error.mockRestore()
  })
})
