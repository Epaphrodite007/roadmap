import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { assessmentId, fakeCorrecteur, newDb, renderApp } from './fixtures'

const SQL = assessmentId('sql-select')
const brouillon = () => screen.getByRole('textbox', { name: /Contenu de requete\.sql/ })

beforeEach(() => sessionStorage.clear())

describe('AssessmentPage', () => {
  it('tests cachés non affichés avant soumission', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur()
    renderApp(database, fetchImpl, `/evaluations/${SQL}`)
    await screen.findByText(/Livres à 10 € ou plus, en stock/)
    expect(screen.getByText('Aucun produit ne convient')).toBeInTheDocument()
    expect(screen.getByText('+ 3 tests cachés')).toBeInTheDocument()
    expect(screen.queryByText('Frontières du prix et du stock')).toBeNull()
    expect(screen.queryByText(/Autre jeu de données/)).toBeNull()
    // barème, seuil, durée
    expect(screen.getByText(/Seuil : 80 sur 100/)).toBeInTheDocument()
    expect(screen.getByText(/Résultat attendu/)).toBeInTheDocument()
    expect(screen.getByText(/20 min/)).toBeInTheDocument()
  })

  it('soumission → étapes affichées → rapport avec la note calculée', async () => {
    const database = await newDb()
    let release!: () => void
    const hold = new Promise<void>((r) => { release = r })
    const { fetchImpl, executer } = fakeCorrecteur({ hold })
    renderApp(database, fetchImpl, `/evaluations/${SQL}`)
    await userEvent.type(await screen.findByRole('textbox', { name: /Contenu de requete\.sql/ }), 'SELECT nom, prix FROM produits;')
    const submit = screen.getByRole('button', { name: 'Soumettre' })
    await userEvent.click(submit)
    // étape réelle en cours, bouton désactivé
    await screen.findByText('Exécution des tests…')
    expect(screen.getByRole('button', { name: /Soumettre|Évaluation en cours/ })).toBeDisabled()
    // double clic : aucune seconde exécution
    await userEvent.click(screen.getByRole('button', { name: /Soumettre|Évaluation en cours/ }))
    release()
    await screen.findByRole('heading', { name: /Rapport/ })
    expect(await screen.findByText('100/100')).toBeInTheDocument()
    expect(screen.getByText('Réussie')).toBeInTheDocument()
    expect(executer).toHaveBeenCalledTimes(1)
    expect(await database.evaluationRuns.count()).toBe(1)
  })

  it('le bouton est réactivé quand on revient sur l’épreuve après l’exécution', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur()
    renderApp(database, fetchImpl, `/evaluations/${SQL}`)
    await userEvent.type(await screen.findByRole('textbox', { name: /Contenu de requete\.sql/ }), 'SELECT 1;')
    await userEvent.click(screen.getByRole('button', { name: 'Soumettre' }))
    await screen.findByRole('heading', { name: /Rapport/ })
    await userEvent.click(screen.getByRole('link', { name: /Retour à l’épreuve/ }))
    expect(await screen.findByRole('button', { name: 'Soumettre' })).toBeEnabled()
    // le brouillon est resté
    expect(brouillon()).toHaveValue('SELECT 1;')
  })

  it('correcteur arrêté → rapport « ne compte pas », aucune note affichée', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur({ down: true })
    renderApp(database, fetchImpl, `/evaluations/${SQL}`)
    await userEvent.type(await screen.findByRole('textbox', { name: /Contenu de requete\.sql/ }), 'SELECT 1;')
    await userEvent.click(screen.getByRole('button', { name: 'Soumettre' }))
    await screen.findByRole('heading', { name: /Rapport/ })
    expect(await screen.findByText('Erreur du moteur — tentative non comptée')).toBeInTheDocument()
    expect(screen.getByText(/Correcteur injoignable/)).toBeInTheDocument()
    expect(screen.getByText(/npm run correcteur/)).toBeInTheDocument()
    expect(screen.queryByText(/\/100/)).toBeNull()
    expect(screen.queryByText('Échouée')).toBeNull()
    expect(screen.queryByText('Réussie')).toBeNull()
    const run = (await database.evaluationRuns.toArray())[0]
    expect(run.status).toBe('ERREUR_MOTEUR')
    expect(run.score).toBeNull()
  })

  it('jeton refusé → indication vers les Paramètres', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur({ error: { status: 401, body: { erreur: 'jeton' } } })
    renderApp(database, fetchImpl, `/evaluations/${SQL}`)
    await userEvent.type(await screen.findByRole('textbox', { name: /Contenu de requete\.sql/ }), 'SELECT 1;')
    await userEvent.click(screen.getByRole('button', { name: 'Soumettre' }))
    await screen.findByRole('heading', { name: /Rapport/ })
    expect(await screen.findByText(/Jeton refusé/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Paramètres' })).toBeInTheDocument()
  })

  it('fichier manquant → problème affiché, pas d’appel evaluate', async () => {
    const database = await newDb()
    const { fetchImpl, executer } = fakeCorrecteur()
    renderApp(database, fetchImpl, `/evaluations/${SQL}`)
    await screen.findByRole('textbox', { name: /Contenu de requete\.sql/ })
    await userEvent.click(screen.getByRole('button', { name: 'Soumettre' }))
    await screen.findByRole('heading', { name: /Rapport/ })
    expect(await screen.findByText('Soumission invalide')).toBeInTheDocument()
    expect(screen.getByText('Fichier manquant : requete.sql')).toBeInTheDocument()
    expect(executer).not.toHaveBeenCalled()
    expect((await database.evaluationRuns.toArray())[0].status).toBe('SOUMISSION_INVALIDE')
  })

  it('tentatives restantes ; à 0 le bouton est désactivé avec une explication', async () => {
    const database = await newDb()
    await database.assessments.update(SQL, { maxAttempts: 1 })
    const { fetchImpl } = fakeCorrecteur()
    renderApp(database, fetchImpl, `/evaluations/${SQL}`)
    expect(await screen.findByText('Tentatives restantes : 1 sur 1')).toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox', { name: /Contenu de requete\.sql/ }), 'SELECT 1;')
    await userEvent.click(screen.getByRole('button', { name: 'Soumettre' }))
    await screen.findByRole('heading', { name: /Rapport/ })
    await userEvent.click(screen.getByRole('link', { name: /Retour à l’épreuve/ }))
    expect(await screen.findByText('Tentatives restantes : 0 sur 1')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Soumettre' })).toBeDisabled()
    expect(screen.getByText(/Nombre maximal de tentatives atteint/)).toBeInTheDocument()
  })

  it('prérequis non réussi → Soumettre désactivé avec la liste', async () => {
    const database = await newDb()
    await database.assessments.update(SQL, { prerequisiteAssessmentIds: [assessmentId('sql-jointures')] })
    const { fetchImpl } = fakeCorrecteur()
    renderApp(database, fetchImpl, `/evaluations/${SQL}`)
    const msg = await screen.findByText(/Prérequis : réussir/)
    expect(msg).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Soumettre' })).toBeDisabled()
  })

  it('l’import d’un fichier remplit l’onglet correspondant', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur()
    renderApp(database, fetchImpl, `/evaluations/${SQL}`)
    await screen.findByRole('textbox', { name: /Contenu de requete\.sql/ })
    const file = new File(['SELECT 42;'], 'requete.sql', { type: 'text/plain' })
    await userEvent.upload(screen.getByLabelText('Importer un fichier'), file)
    await waitFor(() => expect(brouillon()).toHaveValue('SELECT 42;'))
  })

  it('théorie : questions affichées avec les bons champs, réponses corrigées', async () => {
    const database = await newDb()
    const { fetchImpl } = fakeCorrecteur()
    renderApp(database, fetchImpl, `/evaluations/${assessmentId('reseau-osi')}`)
    await screen.findByText('Combien de couches le modèle OSI compte-t-il ?')
    // choix unique → radio ; choix multiple → cases à cocher ; nombre/texte → champ
    const q = screen.getByRole('group', { name: /Quels protocoles appartiennent à la couche Application/ })
    expect(within(q).getAllByRole('checkbox')).toHaveLength(5)
    const unique = screen.getByRole('group', { name: /Quelle couche du modèle OSI gère l’adressage IP/ })
    expect(within(unique).getAllByRole('radio').length).toBeGreaterThan(1)
    await userEvent.type(screen.getByRole('textbox', { name: /Combien de couches/ }), '7')
    await userEvent.click(within(unique).getByRole('radio', { name: 'Réseau' }))
    await userEvent.click(screen.getByRole('button', { name: 'Soumettre' }))
    await screen.findByRole('heading', { name: /Rapport/ })
    expect(screen.getByText('Nombre de couches OSI')).toBeInTheDocument()
    expect(screen.getAllByText(/Réponse correcte/).length).toBeGreaterThan(0)
  })
})
