import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LICENSES, totalDurationSec, totalQuestions } from '../licenses';
import { loadSubjectNames } from '../exam';
import { formatDurationLong } from '../format';
import { loadSession } from '../storage';

export default function Home() {
  const navigate = useNavigate();
  const [subjectNames, setSubjectNames] = useState<Record<string, Record<string, string>>>({});
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inProgress = loadSession();

  useEffect(() => {
    LICENSES.forEach((license) => {
      loadSubjectNames(license.code)
        .then((names) => {
          setSubjectNames((prev) => ({ ...prev, [license.code]: names }));
        })
        .catch(() => {
          /* exibiremos os códigos das matérias caso o nome não carregue */
        });
    });
  }, []);

  async function handleStart(licenseCode: string) {
    setError(null);
    setStarting(licenseCode);
    try {
      navigate(`/prova/${licenseCode}?novo=1`);
    } catch {
      setError('Não foi possível iniciar o simulado. Tente novamente.');
    } finally {
      setStarting(null);
    }
  }

  return (
    <div className="page-home">
      <section className="hero">
        <h1>Foxtrot Simulados</h1>
        <p>
          Pratique para os exames teóricos da ANAC com provas geradas aleatoriamente a partir do
          banco de questões, seguindo a mesma quantidade de questões por matéria e o mesmo tempo
          de prova do exame oficial.
        </p>
        {inProgress && (
          <div className="resume-banner">
            <span>Você tem um simulado de {inProgress.licenseCode} em andamento.</span>
            <button
              className="btn btn-secondary"
              onClick={() => navigate(`/prova/${inProgress.licenseCode}`)}
            >
              Continuar simulado
            </button>
          </div>
        )}
      </section>

      {error && <p className="error-banner">{error}</p>}

      <section className="license-grid">
        {LICENSES.map((license) => {
          const names = subjectNames[license.code];
          const qTotal = totalQuestions(license);
          const durationMin = Math.round(totalDurationSec(license) / 60);
          return (
            <article className="license-card" key={license.code}>
              <header>
                <h2>{license.shortName}</h2>
                <p className="license-full-name">{license.fullName}</p>
              </header>
              <ul className="subject-list">
                {license.subjects.map((s) => (
                  <li key={s.code}>
                    <span>{names ? names[s.code] ?? s.code : s.code}</span>
                    <span className="subject-count">{s.questionCount} questões</span>
                  </li>
                ))}
              </ul>
              <dl className="license-meta">
                <div>
                  <dt>Total de questões</dt>
                  <dd>{qTotal}</dd>
                </div>
                <div>
                  <dt>Duração da prova</dt>
                  <dd>{formatDurationLong(durationMin)}</dd>
                </div>
                <div>
                  <dt>Aprovação</dt>
                  <dd>70% de acerto em cada matéria</dd>
                </div>
              </dl>
              <button
                className="btn btn-primary"
                disabled={starting === license.code}
                onClick={() => handleStart(license.code)}
              >
                {starting === license.code ? 'Preparando…' : 'Iniciar Simulado'}
              </button>
            </article>
          );
        })}
      </section>
    </div>
  );
}
