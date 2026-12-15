import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

const update = vi.fn(async () => {})
const state = { needRefresh: true }
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [state.needRefresh, () => {}],
    offlineReady: [false, () => {}],
    updateServiceWorker: update,
  }),
}))

import UpdatePrompt from '@/shell/UpdatePrompt'

describe('UpdatePrompt', () => {
  it('propose la mise à jour et la déclenche', async () => {
    state.needRefresh = true
    render(<UpdatePrompt />)
    expect(screen.getByText('Nouvelle version disponible')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Mettre à jour' }))
    expect(update).toHaveBeenCalledWith(true)
  })
  it('ne montre rien sans nouvelle version', () => {
    state.needRefresh = false
    const { container } = render(<UpdatePrompt />)
    expect(container).toBeEmptyDOMElement()
  })
})
