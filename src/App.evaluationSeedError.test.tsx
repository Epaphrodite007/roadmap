import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from '@/App'

vi.mock('@/evaluation/seedEvaluation', () => ({
  seedEvaluationContent: vi.fn(() => Promise.reject(new Error('contenu corrompu'))),
}))

describe('App — échec du contenu d’évaluation', () => {
  it('journalise l’erreur et ouvre quand même l’application', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<App />)
    expect(await screen.findByText('Roadmap 2027')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(error).toHaveBeenCalledWith(expect.stringContaining('évaluation'), expect.any(Error))
    error.mockRestore()
  })
})
