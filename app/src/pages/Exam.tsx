import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { computeResult, generateExam } from '../exam';
import { getLicense } from '../licenses';
import type { ExamSession } from '../types';
import { clearSession, loadSession, saveResult, saveSession } from '../storage';
import { formatClock } from '../format';

export default function Exam() {
  const { licenseCode = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const license = getLicense(licenseCode);

  const [session, setSession] = useState<ExamSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    async function init() {
      if (!license) {
        setError('Licença inválida.');
        setLoading(false);
        return;
      }
      const forceNew = searchParams.get('novo') === '1';
      const existing = forceNew ? null : loadSession();
      if (existing && existing.licenseCode === licenseCode) {
        if (!cancelled) {
          setSession(existing);
          setLoading(false);
        }
        return;
      }
      try {
        const newSession = await generateExam(licenseCode);
        saveSession(newSession);
        if (!cancelled) {
          setSession(newSession);
          setLoading(false);
          setSearchParams({}, { replace: true });
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Erro ao gerar o simulado.');
          setLoading(false);
        }
      }
    }

    init();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [licenseCode]);

  const finishExam = useCallback(
    (finalSession: ExamSession) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      const elapsed = Math.min(
        finalSession.durationSec,
        Math.floor((Date.now() - finalSession.startedAt) / 1000),
      );
      const result = computeResult(finalSession, elapsed);
      saveResult(result);
      clearSession();
      navigate(`/resultado/${result.id}`, { replace: true });
    },
    [navigate],
  );

  useEffect(() => {
    if (!session) return;
    function tick() {
      if (!session) return;
      const elapsed = (Date.now() - session.startedAt) / 1000;
      const remaining = session.durationSec - elapsed;
      setRemainingSec(Math.max(0, remaining));
      if (remaining <= 0) {
        setTimeUp(true);
      }
    }
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [session]);

  useEffect(() => {
    if (timeUp && session) {
      finishExam(session);
    }
  }, [timeUp, session, finishExam]);

  const answeredCount = useMemo(() => {
    if (!session) return 0;
    return Object.values(session.answers).filter((a) => a.selectedLetter !== null).length;
  }, [session]);

  const flaggedCount = useMemo(() => {
    if (!session) return 0;
    return Object.values(session.answers).filter((a) => a.flagged).length;
  }, [session]);

  if (loading) {
    return <p className="status-message">Preparando o simulado…</p>;
  }
  if (error || !license || !session) {
    return (
      <div className="status-message">
        <p>{error ?? 'Não foi possível carregar o simulado.'}</p>
        <button className="btn btn-secondary" onClick={() => navigate('/')}>
          Voltar ao início
        </button>
      </div>
    );
  }

  const currentQuestion = session.questions[currentIndex];
  const currentAnswer = session.answers[currentQuestion.id];

  function updateSession(mutator: (s: ExamSession) => ExamSession) {
    setSession((prev) => {
      if (!prev) return prev;
      const next = mutator(prev);
      saveSession(next);
      return next;
    });
  }

  function selectAlternative(letter: string) {
    updateSession((s) => ({
      ...s,
      answers: {
        ...s.answers,
        [currentQuestion.id]: {
          ...s.answers[currentQuestion.id],
          selectedLetter: s.answers[currentQuestion.id].selectedLetter === letter ? null : letter,
        },
      },
    }));
  }

  function toggleFlag() {
    updateSession((s) => ({
      ...s,
      answers: {
        ...s.answers,
        [currentQuestion.id]: {
          ...s.answers[currentQuestion.id],
          flagged: !s.answers[currentQuestion.id].flagged,
        },
      },
    }));
  }

  function goTo(index: number) {
    setCurrentIndex(Math.max(0, Math.min(session!.questions.length - 1, index)));
  }

  const lowTime = remainingSec <= 300;

  let runningIndex = 0;

  return (
    <div className="exam-layout">
      <div className="exam-header">
        <div>
          <h1>Simulado {license.shortName}</h1>
          <p className="exam-subtitle">{license.fullName}</p>
        </div>
        <div className={`timer ${lowTime ? 'timer-low' : ''}`}>
          <span className="timer-label">Tempo restante</span>
          <span className="timer-value">{formatClock(remainingSec)}</span>
        </div>
      </div>

      <div className="exam-body">
        <aside className="question-nav">
          <p className="nav-summary">
            {answeredCount}/{session.questions.length} respondidas · {flaggedCount} marcadas
          </p>
          {license.subjects.map((subject) => {
            const subjectQuestions = session.questions.filter(
              (q) => q.subject_code === subject.code,
            );
            const subjectName = subjectQuestions[0]?.subject_name ?? subject.code;
            const startIndex = runningIndex;
            runningIndex += subjectQuestions.length;
            return (
              <div className="nav-subject" key={subject.code}>
                <h3>{subjectName}</h3>
                <div className="nav-grid">
                  {subjectQuestions.map((q, i) => {
                    const globalIndex = startIndex + i;
                    const answer = session.answers[q.id];
                    const classes = ['nav-item'];
                    if (globalIndex === currentIndex) classes.push('nav-item-current');
                    if (answer.flagged) classes.push('nav-item-flagged');
                    else if (answer.selectedLetter) classes.push('nav-item-answered');
                    return (
                      <button
                        key={q.id}
                        className={classes.join(' ')}
                        onClick={() => goTo(globalIndex)}
                        title={`Questão ${globalIndex + 1}`}
                      >
                        {globalIndex + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div className="nav-legend">
            <span>
              <i className="legend-dot legend-answered" /> Respondida
            </span>
            <span>
              <i className="legend-dot legend-flagged" /> Marcada
            </span>
            <span>
              <i className="legend-dot legend-empty" /> Não respondida
            </span>
          </div>
        </aside>

        <section className="question-panel">
          <div className="question-meta">
            <span>
              Questão {currentIndex + 1} de {session.questions.length}
            </span>
            <span className="question-subject">{currentQuestion.subject_name}</span>
          </div>
          <p className="question-statement">{currentQuestion.statement}</p>
          <div className="alternatives">
            {currentQuestion.alternatives.map((alt) => (
              <button
                key={alt.letter}
                className={`alternative ${
                  currentAnswer.selectedLetter === alt.letter ? 'alternative-selected' : ''
                }`}
                onClick={() => selectAlternative(alt.letter)}
              >
                <span className="alternative-letter">{alt.letter}</span>
                <span className="alternative-text">{alt.text}</span>
              </button>
            ))}
          </div>

          <div className="question-actions">
            <button
              className="btn btn-secondary"
              onClick={() => goTo(currentIndex - 1)}
              disabled={currentIndex === 0}
            >
              ← Anterior
            </button>
            <button
              className={`btn btn-flag ${currentAnswer.flagged ? 'btn-flag-active' : ''}`}
              onClick={toggleFlag}
            >
              {currentAnswer.flagged ? 'Desmarcar revisão' : 'Marcar para revisão'}
            </button>
            {currentIndex < session.questions.length - 1 ? (
              <button className="btn btn-secondary" onClick={() => goTo(currentIndex + 1)}>
                Próxima →
              </button>
            ) : (
              <span />
            )}
          </div>

          <div className="finish-row">
            <button className="btn btn-primary" onClick={() => setShowSubmitModal(true)}>
              Finalizar Prova
            </button>
          </div>
        </section>
      </div>

      {showSubmitModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Finalizar prova?</h2>
            <p>
              Você respondeu {answeredCount} de {session.questions.length} questões.
              {flaggedCount > 0 && ` ${flaggedCount} estão marcadas para revisão.`}
            </p>
            {answeredCount < session.questions.length && (
              <p className="warning-text">Ainda há questões não respondidas.</p>
            )}
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowSubmitModal(false)}>
                Continuar prova
              </button>
              <button className="btn btn-primary" onClick={() => finishExam(session)}>
                Finalizar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
