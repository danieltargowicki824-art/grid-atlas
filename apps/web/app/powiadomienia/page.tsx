import { loadHistory, unreadIds, saveHistory } from "../../lib/db";
import { buildDigest } from "../../lib/digest";
import { getNotices } from "../../lib/ted";
import { latestVersions } from "../../lib/versions";
import { deadlineLabel, isActive } from "../../lib/deadline";

export const dynamic = "force-dynamic";

export default async function Powiadomienia() {
  const today = new Date().toISOString().slice(0, 10);
  let error = "";
  try {
    const notices = await getNotices();
    saveHistory(notices, new Date().toISOString());
  } catch (e) {
    error = "Nie udało się pobrać nowych danych z TED, pokazuję to, co jest w bazie.";
  }
  let digest = { subject: "", body: "", count: 0 };
  try {
    digest = buildDigest(loadHistory(), unreadIds(), today, { latestVersions, deadlineLabel, isActive });
  } catch {
    error = error || "Baza jest jeszcze pusta. Otwórz najpierw stronę główną.";
  }
  return (
    <main>
      <p><a href="/">← Wróć do przetargów</a></p>
      <h1>Powiadomienia e-mailem: podgląd</h1>
      <p className="warn">Na razie nic nie jest wysyłane. To jest wiadomość, którą dostałbyś teraz.</p>
      {error && <p className="warn">{error}</p>}
      <h2>Temat: {digest.subject}</h2>
      <pre style={{ whiteSpace: "pre-wrap" }}>{digest.body}</pre>
    </main>
  );
}