const STUDENTS_SHEET_NAME = 'Students';
const QUESTIONS_SHEET_NAME = 'Questions';
const SESSIONS_SHEET_NAME = 'Sessions';
const QUESTION_COUNT = 50;
const SCORE_PER_QUESTION = 2;

function doPost(e) {
  try {
    const payload = parsePayload_(e);

    if (payload.action === 'startExam') {
      return jsonResponse_(startExam(payload.studentId));
    }

    if (payload.action === 'loginStudent') {
      return jsonResponse_(loginStudent(payload.studentId));
    }

    if (payload.action === 'submitExam') {
      return jsonResponse_(
        submitExam(payload.sessionId, payload.studentId, payload.answers || [])
      );
    }

    if (payload.action === 'validateSetup') {
      return jsonResponse_(validateSetup());
    }

    return jsonResponse_({ success: false, error: '未知的操作。' });
  } catch (error) {
    return jsonResponse_({
      success: false,
      error: error && error.message ? error.message : '伺服器發生錯誤。',
    });
  }
}

function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'validateSetup') {
    return jsonResponse_(validateSetup());
  }

  return jsonResponse_({
    success: true,
    message: 'Exam GAS is running',
    action: e && e.parameter ? e.parameter.action || '' : '',
    timestamp: new Date().toISOString(),
  });
}

function startExam(studentId) {
  const cleanStudentId = String(studentId || '').trim();
  if (!cleanStudentId) {
    throw new Error('請輸入學號。');
  }

  const student = findStudentById_(cleanStudentId);
  if (!student) {
    return { success: false, error: '找不到此學號，請確認後再試。' };
  }

  const questions = readQuestions_();
  const selectedQuestions = selectRandomQuestions_(questions, QUESTION_COUNT);
  const sessionId = Utilities.getUuid();

  saveSession_(sessionId, cleanStudentId, selectedQuestions.map(function (question) {
    return question.id;
  }));

  return {
    success: true,
    studentId: cleanStudentId,
    studentName: student.studentName,
    sessionId: sessionId,
    questions: selectedQuestions.map(function (question) {
      return {
        id: question.id,
        section: question.section,
        questionText: question.questionText,
        options: shuffleOptions_(question.options),
      };
    }),
  };
}

function loginStudent(studentId) {
  const cleanStudentId = String(studentId || '').trim();
  if (!cleanStudentId) {
    throw new Error('請輸入學號。');
  }

  const student = findStudentById_(cleanStudentId);
  if (!student) {
    return { success: false, error: '找不到此學號，請確認後再試。' };
  }

  const attempts = getStudentAttempts_(student.rowNumber);
  const scores = attempts.map(function (attempt) {
    return attempt.score;
  });

  return {
    success: true,
    studentId: student.studentId,
    studentName: student.studentName,
    attempts: attempts,
    highestScore: scores.length ? Math.max.apply(null, scores) : null,
    leaderboard: getLeaderboard(),
  };
}

function submitExam(sessionId, studentId, answers) {
  const cleanSessionId = String(sessionId || '').trim();
  const cleanStudentId = String(studentId || '').trim();
  const session = loadSession_(cleanSessionId);

  if (!session) {
    throw new Error('找不到測驗工作階段，請重新開始測驗。');
  }

  if (session.studentId !== cleanStudentId) {
    throw new Error('測驗工作階段與學號不符。');
  }

  if (!Array.isArray(answers)) {
    throw new Error('答案格式錯誤。');
  }

  const questionsById = buildQuestionsById_();
  const selectedQuestionIds = session.questionIds;
  const answerMap = {};

  answers.forEach(function (answer) {
    if (answer && answer.questionId) {
      answerMap[String(answer.questionId)] = String(answer.selectedKey || '').trim();
    }
  });

  const missingAnswers = selectedQuestionIds.filter(function (questionId) {
    return !answerMap[questionId];
  });

  if (missingAnswers.length > 0) {
    throw new Error('尚有題目未作答，請完成所有題目後再送出。');
  }

  let correctCount = 0;
  const review = [];
  selectedQuestionIds.forEach(function (questionId) {
    const question = questionsById[questionId];
    if (!question) {
      throw new Error('題庫資料不完整，請聯絡老師。');
    }
    const selectedKey = answerMap[questionId];
    const isCorrect = selectedKey === question.correctAnswer;

    if (isCorrect) {
      correctCount += 1;
    }

    review.push({
      questionId: question.id,
      section: question.section,
      questionText: question.questionText,
      options: question.options,
      selectedKey: selectedKey,
      correctKey: question.correctAnswer,
      isCorrect: isCorrect,
    });
  });

  const score = Math.min(100, correctCount * SCORE_PER_QUESTION);
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    saveScore_(cleanStudentId, score);
  } finally {
    lock.releaseLock();
  }

  const student = findStudentById_(cleanStudentId);

  return {
    success: true,
    score: score,
    correctCount: correctCount,
    totalQuestions: selectedQuestionIds.length,
    studentName: student ? student.studentName : cleanStudentId,
    leaderboard: getLeaderboard(),
    review: review,
  };
}

function getLeaderboard() {
  const sheet = getSheet_(STUDENTS_SHEET_NAME);
  const values = sheet.getDataRange().getValues();
  const leaderboard = [];

  values.slice(1).forEach(function (row) {
    const studentId = String(row[0] || '').trim();
    const studentName = String(row[1] || '').trim();
    if (!studentId) return;

    const scores = row.slice(2)
      .map(function (value) { return Number(value); })
      .filter(function (value) { return !isNaN(value); });

    if (!scores.length) return;

    leaderboard.push({
      studentId: studentId,
      studentName: studentName,
      highestScore: Math.max.apply(null, scores),
    });
  });

  leaderboard.sort(function (a, b) {
    if (b.highestScore !== a.highestScore) {
      return b.highestScore - a.highestScore;
    }
    return a.studentId.localeCompare(b.studentId);
  });

  return leaderboard.map(function (entry, index) {
    return {
      rank: index + 1,
      studentId: entry.studentId,
      studentName: entry.studentName,
      highestScore: entry.highestScore,
    };
  });
}

function validateSetup() {
  const students = readStudents_();
  const questions = readQuestions_();
  const invalidQuestions = questions.filter(function (question) {
    return !question.options.some(function (option) {
      return option.key === question.correctAnswer;
    });
  });

  return {
    success: true,
    sheets: {
      students: students.length,
      questions: questions.length,
      sessionsSheetReady: !!getOrCreateSheet_(SESSIONS_SHEET_NAME),
    },
    exam: {
      questionCount: QUESTION_COUNT,
      scorePerQuestion: SCORE_PER_QUESTION,
      enoughQuestions: questions.length >= QUESTION_COUNT,
      invalidAnswerKeys: invalidQuestions.map(function (question) {
        return question.id;
      }),
    },
  };
}

function readStudents_() {
  const sheet = getSheet_(STUDENTS_SHEET_NAME);
  const values = sheet.getDataRange().getValues();

  return values.slice(1)
    .map(function (row, index) {
      return {
        rowNumber: index + 2,
        studentId: String(row[0] || '').trim(),
        studentName: String(row[1] || '').trim(),
      };
    })
    .filter(function (student) { return student.studentId; });
}

function getStudentAttempts_(rowNumber) {
  const sheet = getSheet_(STUDENTS_SHEET_NAME);
  const lastColumn = sheet.getLastColumn();
  if (lastColumn < 3) return [];

  const values = sheet.getRange(rowNumber, 3, 1, lastColumn - 2).getValues()[0];
  return values
    .map(function (value, index) {
      return {
        attemptNumber: index + 1,
        score: Number(value),
      };
    })
    .filter(function (attempt) {
      return !isNaN(attempt.score);
    });
}

function findStudentById_(studentId) {
  return readStudents_().find(function (student) {
    return student.studentId === studentId;
  }) || null;
}

function readQuestions_() {
  const sheet = getSheet_(QUESTIONS_SHEET_NAME);
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) {
    throw new Error('Questions 工作表沒有題目資料。');
  }

  const headers = values[0].map(function (header) {
    return normalizeHeader_(header);
  });

  return values.slice(1)
    .map(function (row, index) {
      const item = {};
      headers.forEach(function (header, headerIndex) {
        item[header] = row[headerIndex];
      });

      const id = String(item.id || index + 1).trim();
      const options = ['A', 'B', 'C', 'D', 'E']
        .map(function (key) {
          const text = item['option' + key.toLowerCase()];
          return text === undefined || text === ''
            ? null
            : { key: key, text: String(text) };
        })
        .filter(Boolean);

      return {
        id: id,
        section: String(item.sectiontitle || item.section || item.sectionid || ''),
        questionText: String(item.questiontext || item.question || ''),
        options: options,
        correctAnswer: String(item.correctanswer || item.answer || '').trim().toUpperCase(),
      };
    })
    .filter(function (question) {
      const answerHasOption = question.options.some(function (option) {
        return option.key === question.correctAnswer;
      });

      return question.id
        && question.questionText
        && question.options.length >= 2
        && question.correctAnswer
        && answerHasOption;
    });
}

function buildQuestionsById_() {
  const map = {};
  readQuestions_().forEach(function (question) {
    map[question.id] = question;
  });
  return map;
}

function selectRandomQuestions_(questions, count) {
  if (questions.length < count) {
    throw new Error('題庫題數不足，至少需要 ' + count + ' 題。');
  }

  const shuffled = questions.slice();
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    const temp = shuffled[index];
    shuffled[index] = shuffled[randomIndex];
    shuffled[randomIndex] = temp;
  }
  return shuffled.slice(0, count);
}

function shuffleOptions_(options) {
  const shuffled = options.slice();
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    const temp = shuffled[index];
    shuffled[index] = shuffled[randomIndex];
    shuffled[randomIndex] = temp;
  }
  return shuffled;
}

function saveSession_(sessionId, studentId, questionIds) {
  const sheet = getOrCreateSheet_(SESSIONS_SHEET_NAME);
  ensureSessionsHeader_(sheet);
  sheet.appendRow([
    sessionId,
    studentId,
    JSON.stringify(questionIds),
    new Date().toISOString(),
  ]);
}

function loadSession_(sessionId) {
  if (!sessionId) return null;

  const sheet = getOrCreateSheet_(SESSIONS_SHEET_NAME);
  ensureSessionsHeader_(sheet);
  const values = sheet.getDataRange().getValues();

  for (let rowIndex = 1; rowIndex < values.length; rowIndex += 1) {
    if (String(values[rowIndex][0] || '').trim() === sessionId) {
      return {
        sessionId: sessionId,
        studentId: String(values[rowIndex][1] || '').trim(),
        questionIds: JSON.parse(values[rowIndex][2] || '[]'),
        createdAt: values[rowIndex][3],
      };
    }
  }

  return null;
}

function saveScore_(studentId, score) {
  const sheet = getSheet_(STUDENTS_SHEET_NAME);
  const values = sheet.getDataRange().getValues();

  for (let rowIndex = 1; rowIndex < values.length; rowIndex += 1) {
    if (String(values[rowIndex][0] || '').trim() === studentId) {
      const rowNumber = rowIndex + 1;
      let columnNumber = 3;

      while (sheet.getRange(rowNumber, columnNumber).getValue() !== '') {
        columnNumber += 1;
      }

      sheet.getRange(rowNumber, columnNumber).setValue(score);
      return;
    }
  }

  throw new Error('找不到此學號，請確認後再試。');
}

function parsePayload_(e) {
  if (!e || !e.postData || !e.postData.contents) {
    throw new Error('缺少請求內容。');
  }
  return JSON.parse(e.postData.contents);
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet_(name) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) {
    throw new Error('找不到工作表：' + name);
  }
  return sheet;
}

function getOrCreateSheet_(name) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  return spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
}

function ensureSessionsHeader_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['sessionId', 'studentId', 'questionIds', 'createdAt']);
  }
}

function normalizeHeader_(header) {
  return String(header || '')
    .trim()
    .replace(/^\uFEFF/, '')
    .replace(/[\s_-]+/g, '')
    .toLowerCase();
}
