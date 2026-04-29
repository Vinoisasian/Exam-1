import type {
  AnswerPayload,
  ApiFailure,
  ExamResult,
  StartedExam,
  StudentProfile,
} from "./types";

const apiUrl = import.meta.env.VITE_EXAM_API_URL || "/api/gas";

async function postToAppsScript<T>(
  payload: Record<string, unknown>
): Promise<T> {
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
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

export function loginStudent(studentId: string): Promise<StudentProfile> {
  return postToAppsScript<StudentProfile>({
    action: "loginStudent",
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
