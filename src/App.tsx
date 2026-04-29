import { useState } from "react";
import { loginStudent, startExam, submitExam } from "./api";
import { DashboardPage } from "./components/DashboardPage";
import { ExamPage } from "./components/ExamPage";
import { ResultPage } from "./components/ResultPage";
import { WelcomePage } from "./components/WelcomePage";
import type { AnswerPayload, ExamResult, StartedExam, StudentProfile } from "./types";

type AppView = "login" | "dashboard" | "exam" | "result";

export default function App() {
  const [view, setView] = useState<AppView>("login");
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [exam, setExam] = useState<StartedExam | null>(null);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(studentId: string) {
    setIsLoading(true);
    setError("");

    try {
      const studentProfile = await loginStudent(studentId);
      setProfile(studentProfile);
      setView("dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "找不到此學號，請確認後再試。");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleStartExam() {
    if (!profile) return;

    setIsLoading(true);
    setError("");

    try {
      const startedExam = await startExam(profile.studentId);
      setExam(startedExam);
      setResult(null);
      setView("exam");
    } catch (err) {
      setError(err instanceof Error ? err.message : "無法開始測驗，請稍後再試。");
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
      setProfile((current) => current
        ? {
            ...current,
            attempts: [
              ...current.attempts,
              {
                attemptNumber: current.attempts.length + 1,
                score: submittedResult.score,
              },
            ],
            highestScore: Math.max(current.highestScore ?? 0, submittedResult.score),
            leaderboard: submittedResult.leaderboard,
          }
        : current);
      setView("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "送出失敗，請稍後再試。");
    } finally {
      setIsLoading(false);
    }
  }

  function resetToWelcome() {
    setView("login");
    setProfile(null);
    setExam(null);
    setResult(null);
    setError("");
    setIsLoading(false);
  }

  function backToDashboard() {
    setView("dashboard");
    setExam(null);
    setResult(null);
    setError("");
    setIsLoading(false);
  }

  return (
    <main className="app-shell">
      {view === "login" && (
        <WelcomePage onLogin={handleLogin} isLoading={isLoading} error={error} />
      )}

      {view === "dashboard" && profile && (
        <DashboardPage
          profile={profile}
          onStartExam={handleStartExam}
          onLogout={resetToWelcome}
          isLoading={isLoading}
          error={error}
        />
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
          onRestart={backToDashboard}
        />
      )}
    </main>
  );
}
