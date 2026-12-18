import type { VersionContent } from '@/engine/types'
import { SEUIL, theoryTest } from '../helpers'
import type { AssessmentBundle } from '../types'

// Les valeurs attendues ont été calculées avec le module `ipaddress` de Python.
const version: VersionContent = {
  subject: `Calculs d’adressage IPv4 : masques, capacité d’un réseau, adresse de réseau, de diffusion et premier hôte. Les réponses sont comparées exactement. Seuil de réussite : ${SEUIL} sur 100, sans question critique manquée.`,
  objectives: [
    'Convertir un préfixe CIDR en masque décimal',
    'Calculer le nombre d’hôtes utilisables et de sous-réseaux',
    'Trouver l’adresse de réseau, de diffusion et le premier hôte',
  ],
  instructions: `Réponds à toutes les questions. Une adresse IP s’écrit au format a.b.c.d, sans masque et sans zéro de tête (par exemple 192.168.10.64). Un nombre s’écrit avec des chiffres seulement. Nombre d’hôtes utilisables = adresses du réseau moins l’adresse de réseau et l’adresse de diffusion.`,
  allowedResources: ['Une calculatrice', 'Tes notes de cours'],
  forbiddenResources: ['Calculateurs de sous-réseaux en ligne et assistants pendant l’épreuve'],
  expectedFiles: [],
  estimatedMinutes: 20,
  maxMinutes: null,
  rubric: [
    { id: 'masques', label: 'Masques et capacité', points: 50 },
    { id: 'adresses', label: 'Adresses du réseau', points: 50 },
  ],
  threshold: SEUIL,
  tests: [
    theoryTest({ id: 'q-masque-26', label: 'Masque du /26', description: '/26 : 26 bits à 1, soit 255.255.255.192.', categoryId: 'masques', weight: 2, critical: true, public: true,
      prompt: 'Quel est le masque décimal d’un réseau /26 ?', answer: { type: 'ip', value: '255.255.255.192' } }),
    theoryTest({ id: 'q-masque-20', label: 'Masque du /20', description: '/20 : 255.255.240.0.', categoryId: 'masques',
      prompt: 'Quel est le masque décimal d’un réseau /20 ?', answer: { type: 'ip', value: '255.255.240.0' } }),
    theoryTest({ id: 'q-hotes-24', label: 'Hôtes d’un /24', description: '2^8 − 2 = 254.', categoryId: 'masques', public: true,
      prompt: 'Combien d’hôtes utilisables un réseau /24 contient-il ?', answer: { type: 'nombre', value: 254 } }),
    theoryTest({ id: 'q-hotes-26', label: 'Hôtes d’un /26', description: '2^6 − 2 = 62.', categoryId: 'masques',
      prompt: 'Combien d’hôtes utilisables un réseau /26 contient-il ?', answer: { type: 'nombre', value: 62 } }),
    theoryTest({ id: 'q-hotes-30', label: 'Hôtes d’un /30', description: '2^2 − 2 = 2.', categoryId: 'masques',
      prompt: 'Combien d’hôtes utilisables un réseau /30 contient-il ?', answer: { type: 'nombre', value: 2 } }),
    theoryTest({ id: 'q-sous-reseaux', label: 'Sous-réseaux /26 dans un /24', description: '2^(26−24) = 4.', categoryId: 'masques',
      prompt: 'Combien de sous-réseaux /26 un réseau /24 contient-il ?', answer: { type: 'nombre', value: 4 } }),
    theoryTest({ id: 'q-reseau-77', label: 'Adresse de réseau de 192.168.10.77/26', description: 'Blocs de 64 : 77 est dans le bloc 64–127.', categoryId: 'adresses', weight: 2, public: true,
      prompt: 'Quelle est l’adresse de réseau de 192.168.10.77/26 ?', answer: { type: 'ip', value: '192.168.10.64' } }),
    theoryTest({ id: 'q-diffusion-77', label: 'Adresse de diffusion de 192.168.10.77/26', description: 'Dernière adresse du bloc 64–127.', categoryId: 'adresses',
      prompt: 'Quelle est l’adresse de diffusion (broadcast) de 192.168.10.77/26 ?', answer: { type: 'ip', value: '192.168.10.127' } }),
    theoryTest({ id: 'q-premier-hote', label: 'Premier hôte de 10.0.5.130/25', description: 'Réseau 10.0.5.128, premier hôte 10.0.5.129.', categoryId: 'adresses',
      prompt: 'Quel est le premier hôte utilisable de 10.0.5.130/25 ?', answer: { type: 'ip', value: '10.0.5.129' } }),
    theoryTest({ id: 'q-reseau-20', label: 'Adresse de réseau de 172.16.45.9/20', description: 'Blocs de 16 sur le troisième octet : 45 est dans le bloc 32–47.', categoryId: 'adresses',
      prompt: 'Quelle est l’adresse de réseau de 172.16.45.9/20 ?', answer: { type: 'ip', value: '172.16.32.0' } }),
    theoryTest({ id: 'q-diffusion-27', label: 'Adresse de diffusion de 192.168.1.200/27', description: 'Blocs de 32 : 200 est dans le bloc 192–223.', categoryId: 'adresses',
      prompt: 'Quelle est l’adresse de diffusion (broadcast) de 192.168.1.200/27 ?', answer: { type: 'ip', value: '192.168.1.223' } }),
  ],
  recipe: { kind: 'theorie' },
}

export const bundle: AssessmentBundle = {
  assessment: {
    slug: 'reseau-subnetting', competencySlug: 'reseau-fondamentaux', kind: 'theorie', title: 'Sous-réseaux IPv4',
    maxAttempts: null, prerequisiteSlugs: [], transfer: false, sortOrder: 11,
  },
  versions: [version],
}
