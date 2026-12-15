import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Ring from './Ring'

describe('Ring', () => {
  it('se lit comme une barre de progression quand il a un nom', () => {
    render(<Ring value={0.42} label="Progression A" showValue />)
    expect(screen.getByRole('progressbar', { name: 'Progression A' })).toHaveAttribute('aria-valuenow', '42')
  })

  it('reste décoratif sans nom et borne la valeur', () => {
    const { container } = render(<Ring value={3} />)
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(container.querySelector('.mini-ring')).toHaveAttribute('aria-hidden', 'true')
  })
})
