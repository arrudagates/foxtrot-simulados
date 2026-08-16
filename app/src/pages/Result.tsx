import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getLicense } from '../licenses';
import { getResult } from '../storage';
import { formatClock, formatDateTime, formatPercent } from '../format';

export default function Result() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const result = useMemo(() => getResult(id), [id]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  if (!result) {
    return (
      <div className="status-message">
        <p>Resultado não encontrado. Ele pode ter sido apagado do histórico local.</p>
        <button className="btn btn-secondary" onClick={() => navigate('/estatisticas')}>
          Ver estatísticas
        </button>
      </div>
    );
  }

  const license = getLicense(result.licenseCode);

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="result-page">
      <section className={`result-summary ${result.passed ? 'result-pass' : 'result-fail'}`}>
        <div className="result-badge">{result.passed ? 'APROVADO' : 'REPROVADO'}</div>
        <h1>
          {license?.fullName ?? result.licenseCode}
        </h1>
        <p className="result-date">Realizado em {formatDateTime(result.finishedAt)}</p>
        <div className="result-stats">
          <div>
            <span className="stat-value">{formatPercent(result.overallPercentage)}</span>
            <span className="stat-label">Aproveitamento geral</span>
          </div>
          <div>
            <span className="stat-value">
              {result.totalCorrect}/{result.totalQuestions}
            </span>
            <span className="stat-label">Acertos</span>
          </div>
          <div>
            <span className="stat-value">{formatClock(result.timeSpentSec)}</span>
            <span className="stat-label">Tempo utilizado de {formatClock(result.durationSec)}</span>
          </div>
        </div>
      </section>

      <section className="subject-results">
        <h2>Desempenho por matéria</h2>
        <table className="subject-table">
          <thead>
            <tr>
              <th>Matéria</th>
              <th>Acertos</th>
              <th>Aproveitamento</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {result.subjectResults.map((s) => (
              <tr key={s.code}>
                <td>{s.name}</td>
                <td>
                  {s.correct}/{s.total}
                </td>
                <td>{formatPercent(s.percentage)}</td>
                <td>
                  <span className={`badge ${s.passed ? 'badge-pass' : 'badge-fail'}`}>
                    {s.passed ? 'Aprovado' : 'Reprovado'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint-text">
          Aprovação exige no mínimo 70% de acerto em cada matéria individualmente.
        </p>
      </section>

      <section className="review-section">
        <h2>Revisão das questões</h2>
        <div className="review-list">
          {result.review.map((item, index) => {
            const isOpen = expanded.has(item.question.id);
            const status = item.correct
              ? 'correct'
              : item.selectedLetter === null
                ? 'unanswered'
                : 'incorrect';
            const statusLabel =
              status === 'correct' ? 'Correta' : status === 'unanswered' ? 'Não respondida' : 'Incorreta';
            return (
              <div key={item.question.id} className={`review-item review-${status}`}>
                <button className="review-item-header" onClick={() => toggle(item.question.id)}>
                  <span className={`review-status-dot dot-${status}`} />
                  <span className="review-item-number">Questão {index + 1}</span>
                  <span className="review-item-subject">{item.question.subject_name}</span>
                  <span className="review-item-result">{statusLabel}</span>
                  <span className="review-item-toggle">{isOpen ? '▲' : '▼'}</span>
                </button>
                {isOpen && (
                  <div className="review-item-body">
                    <p className="question-statement">{item.question.statement}</p>
                    <div className="alternatives alternatives-review">
                      {item.question.alternatives.map((alt) => {
                        const isCorrectAlt = alt.letter === item.correctLetter;
                        const isSelectedAlt = alt.letter === item.selectedLetter;
                        const classes = ['alternative', 'alternative-static'];
                        if (isCorrectAlt) classes.push('alternative-correct');
                        if (isSelectedAlt && !isCorrectAlt) classes.push('alternative-wrong');
                        return (
                          <div className={classes.join(' ')} key={alt.letter}>
                            <span className="alternative-letter">{alt.letter}</span>
                            <span className="alternative-text">{alt.text}</span>
                            {isCorrectAlt && <span className="alternative-tag">Gabarito</span>}
                            {isSelectedAlt && !isCorrectAlt && (
                              <span className="alternative-tag alternative-tag-wrong">Sua resposta</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {item.selectedLetter === null && (
                      <p className="hint-text">Questão não respondida.</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div className="result-actions">
        <Link className="btn btn-secondary" to="/estatisticas">
          Ver estatísticas
        </Link>
        <Link className="btn btn-primary" to={`/prova/${result.licenseCode}?novo=1`}>
          Novo simulado
        </Link>
      </div>
    </div>
  );
}
