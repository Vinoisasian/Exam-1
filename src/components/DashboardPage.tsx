import { Leaderboard } from "./Leaderboard";
import type { StudentProfile } from "../types";

type DashboardPageProps = {
  profile: StudentProfile;
  onStartExam: () => void;
  onLogout: () => void;
  isLoading: boolean;
  error: string;
};

export function DashboardPage({
  profile,
  onStartExam,
  onLogout,
  isLoading,
  error,
}: DashboardPageProps) {
  return (
    <section className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <div className="paper-label">STUDENT DESK</div>
          <h1>{profile.studentName}</h1>
          <p>{profile.studentId}</p>
        </div>
        <button type="button" className="secondary-button" onClick={onLogout}>
          登出
        </button>
      </header>

      <div className="dashboard-grid">
        <section className="dashboard-panel start-panel">
          <h2>測驗</h2>
          <p>系統會從題庫隨機抽出 50 題，每題 2 分，送出後才會顯示答題檢討。</p>
          {error && <p className="form-error">{error}</p>}
          <button type="button" onClick={onStartExam} disabled={isLoading}>
            {isLoading ? "建立題目中..." : "開始測驗"}
          </button>
        </section>

        <section className="dashboard-panel history-panel">
          <h2>我的紀錄</h2>
          {profile.attempts.length ? (
            <ol className="attempt-list">
              {profile.attempts.map((attempt) => (
                <li key={attempt.attemptNumber}>
                  <span>第 {attempt.attemptNumber} 次</span>
                  <strong>{attempt.score} / 100</strong>
                </li>
              ))}
            </ol>
          ) : (
            <p className="hint-text">目前尚無測驗紀錄。</p>
          )}
        </section>
      </div>

      <section className="dashboard-panel leaderboard-panel">
        <div className="section-heading">
          <h2>排行榜</h2>
          <p>每位學生只列最高分。</p>
        </div>
        <Leaderboard entries={profile.leaderboard} currentStudentId={profile.studentId} />
      </section>
    </section>
  );
}
