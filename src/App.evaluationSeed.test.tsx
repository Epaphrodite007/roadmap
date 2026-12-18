import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { db } from '@/db/db'
import { put, stamp } from '@/db/repo/base'
import { seedId } from '@/domain/ids'

describe('App — contenu d’évaluation au démarrage', () => {
  it('ajoute le contenu fourni et clôt un run resté EN_COURS, sans le compter', async () => {
    const now = '2026-12-16T10:00:00.000Z'
    const orphelin = await put(
      db.evaluationRuns,
      stamp(
        {
          submissionId: 's', assessmentId: seedId('eval:assessment:sql-select'), versionId: 'v', contentHash: 'h',
          status: 'EN_COURS' as const, results: [], score: null, problems: [], engineError: null, tools: {},
          startedAt: now, finishedAt: null,
        },
        'utilisateur',
        now,
      ),
    )
    render(<App />)
    expect(await screen.findByText('Roadmap 2027')).toBeInTheDocument()
    expect(await db.competencies.count()).toBe(7)
    expect(await db.assessments.count()).toBe(13)
    const run = await db.evaluationRuns.get(orphelin.id)
    expect(run?.status).toBe('ERREUR_MOTEUR')
    expect(run?.engineError?.code).toBe('interrompue')
    expect(run?.score).toBeNull()
  })
})
