import { HashRouter, Link, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import Exam from './pages/Exam';
import Result from './pages/Result';
import Statistics from './pages/Statistics';
import './App.css';

export default function App() {
  return (
    <HashRouter>
      <div className="app-shell">
        <header className="top-bar">
          <Link to="/" className="brand">
            <span className="brand-mark">F</span>
            <span className="brand-name">Foxtrot Simulados</span>
          </Link>
          <nav className="top-nav">
            <Link to="/">Início</Link>
            <Link to="/estatisticas">Estatísticas</Link>
          </nav>
        </header>
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/prova/:licenseCode" element={<Exam />} />
            <Route path="/resultado/:id" element={<Result />} />
            <Route path="/estatisticas" element={<Statistics />} />
          </Routes>
        </main>
        <footer className="app-footer">
          Foxtrot Simulados é um projeto independente e não possui qualquer vínculo com a ANAC.
        </footer>
      </div>
    </HashRouter>
  );
}
