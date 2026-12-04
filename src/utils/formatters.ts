/**
 * Formats seconds into mm:ss string (e.g. 75 -> "01:15")
 */
export function formatTime(seconds: number): string {
  const mins = Math.floor(Math.max(0, seconds) / 60);
  const secs = Math.max(0, seconds) % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Formats seconds into human readable short string (e.g. 75 -> "1m 15s")
 */
export function formatHumanTime(seconds: number): string {
  const mins = Math.floor(Math.max(0, seconds) / 60);
  const secs = Math.max(0, seconds) % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins}m`;
  return `${mins}m ${secs}s`;
}

/**
 * Formats the current date for the daily report
 */
export function getFormattedCurrentDate(): string {
  const date = new Date();
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * Generates Teams-formatted markdown for the daily scrum
 */
export function generateTeamsMarkdown(summary: {
  squadName: string;
  totalDurationSeconds: number;
  spokenParticipants: { name: string; timeSpentSeconds: number }[];
  absentParticipants: { name: string; isMandatory: boolean }[];
}): string {
  const dateStr = getFormattedCurrentDate();
  const durationStr = formatHumanTime(summary.totalDurationSeconds);

  let md = `📅 *Daily Scrum - ${summary.squadName} (${dateStr})*\n`;
  md += `⏱️ *Duração Total:* ${durationStr}\n\n`;

  md += `✅ *Updates Realizados:*\n`;
  if (summary.spokenParticipants.length === 0) {
    md += `- Nenhum participante falou.\n`;
  } else {
    for (const p of summary.spokenParticipants) {
      md += `- @${p.name} (${formatHumanTime(p.timeSpentSeconds)})\n`;
    }
  }

  md += `\n⚠️ *Ausências:*\n`;
  if (summary.absentParticipants.length === 0) {
    md += `- Nenhuma ausência registrada (100% de presença! 🎉)\n`;
  } else {
    for (const a of summary.absentParticipants) {
      if (a.isMandatory) {
        md += `- @${a.name} *(Obrigatório)*\n`;
      } else {
        md += `- @${a.name}\n`;
      }
    }
  }

  md += `\n_Gerado automaticamente via DailyHub Overlay_ 🚀`;
  return md;
}
