import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppShell from '@/shell/AppShell'

function Placeholder({ title }: { title: string }) {
  return <h1 className="nova-page-title">{title}</h1>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<Placeholder title="Vue d'ensemble" />} />
          <Route path="/taches" element={<Placeholder title="Tâches" />} />
          <Route path="/roadmap" element={<Placeholder title="Roadmap" />} />
          <Route path="/parametres" element={<Placeholder title="Paramètres" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
