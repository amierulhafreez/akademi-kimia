function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function sendRegistrationTelegramNotification({
  studentId,
  fullName,
  formLevel,
  schoolName,
  studentGmail,
  parentName,
  parentWhatsapp,
  seriesCode,
  seriesTitle,
  selectedPackage,
  unlockedSessions,
  sessionCount,
  totalFeeRM,
  receiptUrl,
  isResubmission = false,
}) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

  if (!token || !chatId) {
    return { sent: false, reason: 'missing_env' };
  }

  const header = isResubmission
    ? '🔄 <b>PENDAFTARAN SEMULA AKADEMI KIMIA</b>'
    : '🧪 <b>PENDAFTARAN BAHARU AKADEMI KIMIA</b>';

  const formLabel = formLevel === 'F3' ? 'Tingkatan 3' : 'Tingkatan 4';
  const warisLine = parentName
    ? `${escapeHtml(parentName)} (${escapeHtml(parentWhatsapp)})`
    : escapeHtml(parentWhatsapp);

  const lines = [
    header,
    '',
    `🆔 <b>ID Pelajar:</b> <code>${escapeHtml(studentId)}</code>`,
    `👤 <b>Nama Pelajar:</b> ${escapeHtml(fullName)}`,
    `🏫 <b>Sekolah / Tingkatan:</b> ${escapeHtml(schoolName)} (${escapeHtml(formLabel)})`,
    `📧 <b>Gmail Portal:</b> ${escapeHtml(studentGmail)}`,
    `👨‍👩‍👧 <b>Nama & No. Waris:</b> ${warisLine}`,
    '',
    `📚 <b>Siri:</b> ${escapeHtml(seriesCode)} — ${escapeHtml(seriesTitle)}`,
    `📦 <b>Pakej & Bilangan Sesi:</b> ${escapeHtml(selectedPackage)} (${sessionCount} sesi: ${escapeHtml(unlockedSessions)})`,
    `💳 <b>Jumlah Bayaran:</b> <b>RM${Number(totalFeeRM || 0).toFixed(2)}</b>`,
    '',
    `🧾 <b>Resit Bayaran:</b> ${escapeHtml(receiptUrl)}`,
    `🛡️ <b>Semak & Luluskan:</b> https://akademikimia.cikguhafreez.my/admin`,
  ];

  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: lines.join('\n'),
      parse_mode: 'HTML',
      disable_web_page_preview: false,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Telegram API error (${response.status}): ${errText}`);
  }

  return { sent: true };
}
