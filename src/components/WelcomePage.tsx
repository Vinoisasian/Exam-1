import { FormEvent, useState } from "react";

type WelcomePageProps = {
  onLogin: (studentId: string) => void;
  isLoading: boolean;
  error: string;
};

export function WelcomePage({ onLogin, isLoading, error }: WelcomePageProps) {
  const [studentId, setStudentId] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedId = studentId.trim();
    if (!trimmedId || isLoading) return;
    onLogin(trimmedId);
  }

  return (
    <section className="welcome-page">
      <div className="exam-mark" aria-hidden="true">
        <span>50</span>
        <span>題</span>
      </div>
      <div className="welcome-panel">
        <div className="paper-label">ONLINE EXAM</div>
        <h1>學生登入</h1>
        <p className="intro-text">
          請先輸入學號。登入後可以開始測驗，也可以查看排行榜與自己的歷次分數。
        </p>

        <div className="exam-facts" aria-label="測驗資訊">
          <div>
            <strong>50</strong>
            <span>隨機題目</span>
          </div>
          <div>
            <strong>2</strong>
            <span>每題分數</span>
          </div>
          <div>
            <strong>100</strong>
            <span>總分上限</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="start-form">
          <label htmlFor="studentId">學號</label>
          <input
            id="studentId"
            name="studentId"
            type="text"
            value={studentId}
            onChange={(event) => setStudentId(event.target.value)}
            autoComplete="off"
            inputMode="text"
            disabled={isLoading}
            placeholder="請輸入學號"
          />

          {error && <p className="form-error">{error}</p>}

          <button type="submit" disabled={!studentId.trim() || isLoading}>
            {isLoading ? "登入中..." : "登入"}
          </button>
        </form>
      </div>
    </section>
  );
}
