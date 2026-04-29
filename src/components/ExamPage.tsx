import { useEffect, useMemo, useState } from "react";
import type {
  AnswerPayload,
  AnswersByQuestionId,
  ExamQuestion,
  OptionKey,
  StartedExam,
} from "../types";

type ExamPageProps = {
  exam: StartedExam;
  onSubmit: (answers: AnswerPayload[]) => void;
  isSubmitting: boolean;
  submitError: string;
};

const visibleOptionKeys: OptionKey[] = ["A", "B", "C", "D", "E"];

function getStoredAnswers(sessionId: string): AnswersByQuestionId {
  const stored = localStorage.getItem(`exam-answers:${sessionId}`);
  if (!stored) return {};

  try {
    return JSON.parse(stored) as AnswersByQuestionId;
  } catch {
    return {};
  }
}

function questionIsAnswered(
  question: ExamQuestion,
  answers: AnswersByQuestionId
) {
  return Boolean(answers[question.id]);
}

export function ExamPage({
  exam,
  onSubmit,
  isSubmitting,
  submitError,
}: ExamPageProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswersByQuestionId>(() =>
    getStoredAnswers(exam.sessionId)
  );
  const [showConfirm, setShowConfirm] = useState(false);
  const currentQuestion = exam.questions[currentIndex];
  const totalQuestions = exam.questions.length;
  const answeredCount = useMemo(
    () => exam.questions.filter((question) => questionIsAnswered(question, answers)).length,
    [answers, exam.questions]
  );
  const unansweredCount = totalQuestions - answeredCount;
  const canSubmit = unansweredCount === 0 && !isSubmitting;

  useEffect(() => {
    localStorage.setItem(`exam-answers:${exam.sessionId}`, JSON.stringify(answers));
  }, [answers, exam.sessionId]);

  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  function setAnswer(questionId: string, selectedKey: string) {
    setAnswers((current) => ({
      ...current,
      [questionId]: selectedKey as AnswersByQuestionId[string],
    }));
  }

  function submitAnswers() {
    const payload = exam.questions.map((question) => ({
      questionId: question.id,
      selectedKey: answers[question.id],
    }));

    onSubmit(payload);
    setShowConfirm(false);
  }

  return (
    <section className="exam-page">
      <header className="exam-header">
        <div>
          <div className="paper-label">ANSWER SHEET</div>
          <h1>線上測驗</h1>
          <p>
            {exam.studentName}（{exam.studentId}）
          </p>
        </div>
        <div className="exam-status" aria-label="作答進度">
          {currentIndex + 1} / {totalQuestions}
        </div>
      </header>

      <div className="progress-row">
        <div className="progress-track" aria-hidden="true">
          <div
            className="progress-fill"
            style={{ width: `${(answeredCount / totalQuestions) * 100}%` }}
          />
        </div>
        <p>
          已作答 {answeredCount} 題，尚未作答 {unansweredCount} 題
        </p>
      </div>

      <div className="exam-layout">
        <nav className="question-list" aria-label="題目列表">
          {exam.questions.map((question, index) => (
            <button
              key={question.id}
              type="button"
              className={[
                "question-jump",
                index === currentIndex ? "is-current" : "",
                answers[question.id] ? "is-answered" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => setCurrentIndex(index)}
              aria-label={`第 ${index + 1} 題`}
            >
              {index + 1}
            </button>
          ))}
        </nav>

        <article className="question-panel">
          <div className="question-meta">
            <p>第 {currentIndex + 1} 題</p>
            {currentQuestion.section && <p>{currentQuestion.section}</p>}
          </div>

          <h2>{currentQuestion.questionText}</h2>

          <div className="options-list" role="radiogroup" aria-label="答案選項">
            {currentQuestion.options.map((option, optionIndex) => (
              <label
                key={`${currentQuestion.id}-${option.key}`}
                className={[
                  "option-row",
                  answers[currentQuestion.id] === option.key ? "is-selected" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <input
                  type="radio"
                  name={currentQuestion.id}
                  value={option.key}
                  checked={answers[currentQuestion.id] === option.key}
                  onChange={() => setAnswer(currentQuestion.id, option.key)}
                />
                <span className="option-key">{visibleOptionKeys[optionIndex]}</span>
                <span>{option.text}</span>
              </label>
            ))}
          </div>

          {submitError && <p className="form-error">{submitError}</p>}

          <div className="exam-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
              disabled={currentIndex === 0 || isSubmitting}
            >
              上一題
            </button>
            {currentIndex < totalQuestions - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((index) => Math.min(totalQuestions - 1, index + 1))
                }
                disabled={isSubmitting}
              >
                下一題
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowConfirm(true)}
                disabled={!canSubmit}
              >
                {isSubmitting ? "送出中..." : "送出答案"}
              </button>
            )}
          </div>

          {!canSubmit && currentIndex === totalQuestions - 1 && (
            <p className="hint-text">請完成所有題目後再送出。</p>
          )}
        </article>
      </div>

      {showConfirm && (
        <div className="modal-backdrop" role="presentation">
          <div
            className="confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-confirm-title"
          >
            <h2 id="submit-confirm-title">確認送出</h2>
            <p>送出後將無法修改答案，確定要送出嗎？</p>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowConfirm(false)}
                disabled={isSubmitting}
              >
                取消
              </button>
              <button type="button" onClick={submitAnswers} disabled={isSubmitting}>
                {isSubmitting ? "送出中..." : "確定送出"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
