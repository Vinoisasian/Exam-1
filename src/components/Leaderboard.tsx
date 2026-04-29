import type { LeaderboardEntry } from "../types";

type LeaderboardProps = {
  entries: LeaderboardEntry[];
  currentStudentId?: string;
};

export function Leaderboard({ entries, currentStudentId }: LeaderboardProps) {
  if (!entries.length) {
    return <p className="hint-text">目前尚無排行榜資料。</p>;
  }

  return (
    <div className="leaderboard-table">
      <table>
        <thead>
          <tr>
            <th scope="col">排名</th>
            <th scope="col">學號</th>
            <th scope="col">姓名</th>
            <th scope="col">最高分</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr
              key={entry.studentId}
              className={entry.studentId === currentStudentId ? "is-current" : ""}
            >
              <td>{entry.rank}</td>
              <td>{entry.studentId}</td>
              <td>{entry.studentName}</td>
              <td>{entry.highestScore}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
