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

        <button type="button" onClick={onRestart}>
          重新回到首頁
        </button>
      </div>
    </section>
  );
}
