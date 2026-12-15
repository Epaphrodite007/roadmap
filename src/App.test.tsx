import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { db } from '@/db/db'

describe('App', () => {
  it('affiche « Préparation de ton parcours… » puis la marque Roadmap 2027 après le préchargement', async () => {
    render(<App />)
    expect(screen.getByRole('status')).toHaveTextContent('Préparation de ton parcours…')
    expect(await screen.findByText('Roadmap 2027')).toBeInTheDocument()
    expect(screen.queryByText('Préparation de ton parcours…')).toBeNull()
    expect(await db.skills.count()).toBe(10)
    expect((await db.settings.get('settings'))?.firstOpenAt).not.toBeNull()
  })
})
