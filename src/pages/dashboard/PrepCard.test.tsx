import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import PrepCard from './PrepCard'
import type { Phase } from '@/domain/types'

const phases: Pick<Phase, 'number' | 'start' | 'end'>[] = [
  { number: 1, start: '2026-12-15', end: '2027-01-31' },
  { number: 2, start: '2027-02-01', end: '2027-02-28' },
  { number: 6, start: '2027-06-01', end: '2027-12-31' },
]

describe('PrepCard (carte principale)', () => {
  it('affiche le compte à rebours, la préparation et la phase en cours', () => {
    const { container } = render(
      <PrepCard real={0.12} planned={0.3} phases={phases} today="2027-02-10" target="2027-06-01" countdown="J-111" />,
    )
    expect(screen.getByText('J-111')).toBeInTheDocument()
    const bar = screen.getByRole('progressbar', { name: 'Préparation 2027' })
    expect(bar).toHaveAttribute('aria-valuenow', '12')
    expect(screen.getByText('En retard')).toBeInTheDocument()
    const states = [...container.querySelectorAll('.timeline-seg')].map((li) => li.className)
    expect(states).toEqual([
      'timeline-seg is-passee',
      'timeline-seg is-en-cours',
      'timeline-seg is-a-venir',
    ])
    expect(container.querySelector('.timeline-now')).not.toBeNull()
    expect(container.querySelector('.timeline-target')).not.toBeNull()
  })

  it('sans phases, garde le compte à rebours et la préparation', () => {
    render(<PrepCard real={0.5} planned={0.5} countdown="J-10" />)
    expect(screen.getByText('J-10')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Préparation 2027' })).toHaveAttribute('aria-valuenow', '50')
    expect(screen.queryByText('En retard')).toBeNull()
  })
})
