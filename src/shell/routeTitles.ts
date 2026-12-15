export const routeTitles: Record<string, string> = {
  '/': "Vue d'ensemble",
  '/taches': 'Tâches',
  '/roadmap': 'Roadmap',
  '/parametres': 'Paramètres',
}

export function titleFor(pathname: string): string {
  if (routeTitles[pathname]) return routeTitles[pathname]
  const root = '/' + pathname.split('/')[1]
  return routeTitles[root] ?? ''
}
