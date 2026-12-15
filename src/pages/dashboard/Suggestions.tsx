import { Link } from 'react-router-dom'
import type { Suggestion } from '@/domain/suggestions'
import Empty from '@/ui/Empty'
import { useGlassNav } from '@/ui/glassNav'

export default function Suggestions({ items }: { items: Suggestion[] }) {
  const go = useGlassNav()
  return (
    <section className="panel" aria-labelledby="dash-suggestions">
      <div className="panel-header">
        <h2 className="panel-title" id="dash-suggestions">Suggestions</h2>
      </div>
      {items.length === 0 ? (
        <Empty title="Rien à signaler" />
      ) : (
        <ul className="dash-list">
          {items.map((s) => (
            <li key={`${s.kind}:${s.title}`}>
              <Link className="dash-row" to={s.to} onClick={go(s.to, s.to.startsWith('/roadmap/') ? 'push' : 'tab')}>
                <span>
                  <strong>{s.title}</strong>
                  <br />
                  <span className="dash-row-meta">{s.detail}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
