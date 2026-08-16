import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LICENSES, getLicense } from '../licenses';
import { clearResults, deleteResult, loadResults } from '../storage';
import { formatDateTime, formatPercent } from '../format';

const ALL = 'TODOS';

export default function Statistics() {
  const [results, setResults] = useState(loadResults());
  const [filter, setFilter] = useState<string>(ALL);

  const filtered = useMemo(
    () => (filter === ALL ? results : results.filter((r) => r.licenseCode === filter)),
    [results, filter],
  );

  const attemptsCount = filtered.length;
  const passRate =
    attemptsCount > 0
      ? (filtered.filter((r) => r.passed).length / attemptsCount) * 100
      : 0;
  const avgScore =
    attemptsCount > 0
      ? filtered.reduce((sum, r) => sum + r.overallPercentage, 0) / attemptsCount
      : 0;

  const chartLicenseCode = filter !== ALL ? filter : filtered[0]?.licenseCode;
  const chartLicense = chartLicenseCode ? getLicense(chartLicenseCode) : undefined;
  const chartResults = chartLicenseCode
    ? results.filter((r) => r.licenseCode === chartLicenseCode)
    : [];

  const subjectAverages = useMemo(() => {
    if (!chartLicense || chartResults.length === 0) return [];
    return chartLicense.subjects.map((subjectConfig) => {
      const values = chartResults
        .map((r) => r.subjectResults.find((s) => s.code === subjectConfig.code))
        .filter((s): s is NonNullable<typeof s> => Boolean(s));
      const avg =
        values.length > 0 ? values.reduce((sum, s) => sum + s.percentage, 0) / values.length : 0;
      return { code: subjectConfig.code, name: values[0]?.name ?? subjectConfig.code, avg };
    });
  }, [chartLicense, chartResults]);

  function handleDelete(id: string) {
    deleteResult(id);
    setResults(loadResults());
  }

  function handleClearAll() {
    if (confirm('Apagar todo o histórico de simulados? Essa ação não pode ser desfeita.')) {
      clearResults();
      setResults([]);
    }
  }

  return (
    <div className="statistics-page">
      <div className="statistics-header">
        <h1>Estatísticas</h1>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value={ALL}>Todas as licenças</option>
          {LICENSES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.shortName}
            </option>
          ))}
        </select>
      </div>

      {results.length === 0 ? (
        <p className="status-message">
          Nenhum simulado registrado ainda. <Link to="/">Iniciar um simulado</Link>.
        </p>
      ) : (
        <>
          <section className="stat-tiles viz-root">
            <div className="stat-tile">
              <span className="stat-tile-value">{attemptsCount}</span>
              <span className="stat-tile-label">Simulados realizados</span>
            </div>
            <div className="stat-tile">
              <span className="stat-tile-value">{formatPercent(passRate)}</span>
              <span className="stat-tile-label">Taxa de aprovação</span>
            </div>
            <div className="stat-tile">
              <span className="stat-tile-value">{formatPercent(avgScore)}</span>
              <span className="stat-tile-label">Aproveitamento médio</span>
            </div>
          </section>

          {chartLicense && subjectAverages.length > 0 && (
            <section className="subject-chart viz-root">
              <h2>Aproveitamento médio por matéria — {chartLicense.shortName}</h2>
              <SubjectBarChart data={subjectAverages} />
            </section>
          )}

          <section className="history-section">
            <div className="history-header">
              <h2>Histórico de simulados</h2>
              <button className="btn btn-secondary btn-small" onClick={handleClearAll}>
                Limpar histórico
              </button>
            </div>
            <table className="history-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Licença</th>
                  <th>Aproveitamento</th>
                  <th>Situação</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id}>
                    <td>{formatDateTime(r.finishedAt)}</td>
                    <td>{r.licenseCode}</td>
                    <td>
                      {formatPercent(r.overallPercentage)} ({r.totalCorrect}/{r.totalQuestions})
                    </td>
                    <td>
                      <span className={`badge ${r.passed ? 'badge-pass' : 'badge-fail'}`}>
                        {r.passed ? 'Aprovado' : 'Reprovado'}
                      </span>
                    </td>
                    <td className="history-actions">
                      <Link to={`/resultado/${r.id}`}>Ver</Link>
                      <button className="link-button" onClick={() => handleDelete(r.id)}>
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}

function SubjectBarChart({ data }: { data: { code: string; name: string; avg: number }[] }) {
  const width = 680;
  const rowHeight = 40;
  const height = data.length * rowHeight + 16;
  const labelWidth = 250;
  const plotWidth = width - labelWidth - 56;
  const thresholdX = labelWidth + (70 / 100) * plotWidth;

  return (
    <svg
      className="bar-chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Gráfico de barras do aproveitamento médio por matéria"
    >
      <line
        x1={thresholdX}
        x2={thresholdX}
        y1={4}
        y2={height - 12}
        className="chart-threshold-line"
      />
      <text x={thresholdX} y={12} className="chart-threshold-label" textAnchor="middle">
        70%
      </text>
      {data.map((d, i) => {
        const y = i * rowHeight + 20;
        const barWidth = (Math.max(0, Math.min(100, d.avg)) / 100) * plotWidth;
        return (
          <g key={d.code}>
            <text x={8} y={y + 10} textAnchor="start" className="chart-row-label">
              {d.name}
            </text>
            <rect
              x={labelWidth}
              y={y}
              width={plotWidth}
              height={20}
              className="chart-track"
              rx={4}
            />
            <rect x={labelWidth} y={y} width={barWidth} height={20} className="chart-bar" rx={4} />
            <text x={labelWidth + barWidth + 8} y={y + 14} className="chart-value-label">
              {formatPercent(d.avg)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
