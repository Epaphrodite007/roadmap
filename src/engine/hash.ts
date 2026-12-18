// Empreinte SHA-256 d'un contenu : JSON canonique (clés triées récursivement).

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize)
  if (value !== null && typeof value === 'object') {
    const src = value as Record<string, unknown>
    const out: Record<string, unknown> = {}
    for (const key of Object.keys(src).sort()) {
      if (src[key] !== undefined) out[key] = canonicalize(src[key])
    }
    return out
  }
  return value
}

export async function contentHash(value: unknown): Promise<string> {
  const json = JSON.stringify(canonicalize(value))
  const bytes = new TextEncoder().encode(json)
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}
