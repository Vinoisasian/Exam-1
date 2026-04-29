import { useState } from "react";
import { startExam, submitExam } from "./api";
import { ExamPage } from "./components/ExamPage";
import { ResultPage } from "./components/ResultPage";
import { WelcomePage } from "./components/WelcomePage";
import type { AnswerPayload, ExamResult, StartedExam } from "./types";

type AppView = "welcome" | "exam" | "result";

export default function App() {
  const [view, setView] = useState<AppView>("welcome");
  const [exam, setExam] = useState<StartedExam | null>(null);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleStart(studentId: string) {
    setIsLoading(true);
    setError("");

    try {
      const startedExam = await startExam(studentId);
      setExam(startedExam);
      setResult(null);
      setView("exam");
    } catch (err) {
      setError(err instanceof Error ? err.message : "找不到此學號，請確認後再試。");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmit(answers: AnswerPayload[]) {
    if (!exam) return;

    setIsLoading(true);
    setError("");

    try {
      const submittedResult = await submitExam(
        exam.sessionId,
        exam.studentId,
        answers
      );
      localStorage.removeItem(`exam-answers:${exam.sessionId}`);
      setResult(submittedResult);
      setView("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "送出失敗，請稍後再試。");
    } finally {
      setIsLoading(false);
    }
  }

  function resetToWelcome() {
    setView("welcome");
    setExam(null);
    setResult(null);
    setError("");
    setIsLoading(false);
  }

  return (
    <main className="app-shell">
      {view === "welcome" && (
        <WelcomePage onStart={handleStart} isLoading={isLoading} error={error} />
      )}

      {view === "exam" && exam && (
        <ExamPage
          exam={exam}
          onSubmit={handleSubmit}
          isSubmitting={isLoading}
          submitError={error}
        />
      )}

      {view === "result" && result && exam && (
        <ResultPage
          result={result}
          studentId={exam.studentId}
          onRestart={resetToWelcome}
        />
      )}
    </main>
  );
}
