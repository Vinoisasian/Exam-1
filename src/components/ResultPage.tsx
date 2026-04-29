import type { ExamResult } from "../types";
import { Leaderboard } from "./Leaderboard";

type ResultPageProps = {
  result: ExamResult;
  studentId: string;
  onRestart: () => void;
};

export function ResultPage({ result, studentId, onRestart }: ResultPageProps) {
  const percentage = Math.round((result.correctCount / result.totalQuestions) * 100);

  return (
    <section className="result-page">
      <div className="result-panel">
        <div className="paper-label">RESULT</div>
        <div className="result-summary">
          <h1>{result.studentName}，你的成績是 {result.score} / 100</h1>
          <p>
            答對 {result.correctCount} 題，共 {result.totalQuestions} 題
          </p>
          <p>正確率 {percentage}%</p>
        </div>

        <section className="leaderboard-section" aria-labelledby="leaderboard-title">
          <div className="section-heading">
            <h2 id="leaderboard-title">排行榜</h2>
            <p>每位學生只列最高分。</p>
          </div>
          <Leaderboard entries={result.leaderboard} currentStudentId={studentId} />
        </section>

        <section className="review-section" aria-labelledby="review-title">
          <div className="section-heading">
            <h2 id="review-title">答題檢討</h2>
            <p>送出後顯示，僅供本次檢視。</p>
          </div>

          <div className="review-list">
            {result.review.map((item, index) => (
              <article
                key={item.questionId}
                className={item.isCorrect ? "review-item is-correct" : "review-item is-wrong"}
              >
                <div className="review-meta">
                  <strong>第 {index + 1} 題</strong>
                  <span>{item.isCorrect ? "答對" : "答錯"}</span>
                </div>
                {item.section && <p className="review-section-name">{item.section}</p>}
                <h3>{item.questionText}</h3>
                <div className="review-answer-row">
                  <span>你的答案：{item.selectedKey}</span>
                  <span>正確答案：{item.correctKey}</span>
                </div>
                <ul className="review-options">
                  {item.options.map((option) => (
                    <li
                      key={`${item.questionId}-${option.key}`}
                      className={[
                        option.key === item.correctKey ? "is-answer" : "",
                        option.key === item.selectedKey ? "is-selected" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      <strong>{option.key}</strong>
                      <span>{option.text}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <button type="button" onClick={onRestart}>
          回到主選單
        </button>
      </div>
    </section>
  );
}
