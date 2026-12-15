import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '@/App'

describe('App', () => {
  it('affiche le titre Roadmap 2027', () => {
    render(<App />)
    expect(screen.getByText('Roadmap 2027')).toBeInTheDocument()
  })
})
