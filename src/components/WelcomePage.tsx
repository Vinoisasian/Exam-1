import { FormEvent, useState } from "react";

type WelcomePageProps = {
  onStart: (studentId: string) => void;
  isLoading: boolean;
  error: string;
};

export function WelcomePage({ onStart, isLoading, error }: WelcomePageProps) {
  const [studentId, setStudentId] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedId = studentId.trim();
    if (!trimmedId || isLoading) return;
    onStart(trimmedId);
  }

  return (
    <section className="welcome-page">
      <div className="welcome-panel">
        <h1>網際網路應用軟體開發｜線上測驗</h1>
        <p className="intro-text">
          本測驗將從題庫隨機抽出 50 題，每題 2 分。請確認學號後開始作答，送出後將無法修改答案。
        </p>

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
            {isLoading ? "載入中..." : "開始測驗"}
          </button>
        </form>
      </div>
    </section>
  );
}
