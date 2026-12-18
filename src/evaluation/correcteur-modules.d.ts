// Types minimaux des modules du correcteur (JavaScript sans types), utilisés par les tests d'intégration.
declare module '*/correcteur/server.mjs' {
  import type { Server } from 'node:http'
  export function createServer(options: {
    token: string
    origins?: string[]
    isolation: boolean
    tools: Record<string, string | null>
    details?: string[]
  }): Server
}

declare module '*/correcteur/sandbox.mjs' {
  export const HAS_SANDBOX: Promise<boolean>
}
