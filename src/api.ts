import type { AnswerPayload, ApiFailure, ExamResult, StartedExam } from "./types";

const scriptUrl = import.meta.env.VITE_GOOGLE_SCRIPT_URL as string | undefined;

async function postToAppsScript<T>(
  payload: Record<string, unknown>
): Promise<T> {
  if (!scriptUrl) {
    throw new Error("尚未設定 VITE_GOOGLE_SCRIPT_URL。");
  }

  const response = await fetch(scriptUrl, {
    method: "POST",
    // Avoid a JSON content-type preflight because Apps Script web apps cannot
    // reliably answer browser OPTIONS requests.
    body: JSON.stringify(payload),
    redirect: "follow",
  });

  const text = await response.text();
  let data: T | ApiFailure;

  try {
    data = JSON.parse(text) as T | ApiFailure;
  } catch {
    throw new Error("伺服器回應格式錯誤，請稍後再試。");
  }

  if (!response.ok) {
    throw new Error("連線失敗，請稍後再試。");
  }

  if (typeof data === "object" && data !== null && "success" in data && data.success === false) {
    throw new Error(data.error || "操作失敗，請稍後再試。");
  }

  return data as T;
}

export function startExam(studentId: string): Promise<StartedExam> {
  return postToAppsScript<StartedExam>({
    action: "startExam",
    studentId,
  });
}

export function submitExam(
  sessionId: string,
  studentId: string,
  answers: AnswerPayload[]
): Promise<ExamResult> {
  return postToAppsScript<ExamResult>({
    action: "submitExam",
    sessionId,
    studentId,
    answers,
  });
}
