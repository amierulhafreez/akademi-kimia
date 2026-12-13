import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

function formatEnvValue(val) {
  const s = String(val ?? '');
  if (!s) return '';
  if (/[\s#"']/.test(s) || s.includes('\\n')) {
    return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  }
  return s;
}

function upsertEnvFile(envPath, updates) {
  let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  const lines = content ? content.split(/\r?\n/) : [];
  const seen = new Set();

  const nextLines = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !line.includes('=')) {
      return line;
    }
    const eqIdx = line.indexOf('=');
    const key = line.slice(0, eqIdx).trim();
    if (Object.prototype.hasOwnProperty.call(updates, key)) {
      seen.add(key);
      return `${key}=${updates[key]}`;
    }
    return line;
  });

  for (const [key, value] of Object.entries(updates)) {
    if (!seen.has(key)) {
      nextLines.push(`${key}=${value}`);
    }
  }

  fs.writeFileSync(envPath, `${nextLines.join('\n').replace(/\n+$/, '')}\n`, 'utf8');
}

function main() {
  const jsonArg = process.argv[2];
  if (!jsonArg) {
    console.error(
      'Penggunaan: npm run db:connect -- <laluan-fail-service-account.json>',
    );
    process.exit(1);
  }

  const resolvedJsonPath = path.resolve(process.cwd(), jsonArg);
  if (!fs.existsSync(resolvedJsonPath)) {
    console.error(`Fail tidak dijumpai: ${resolvedJsonPath}`);
    process.exit(1);
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(resolvedJsonPath, 'utf8'));
  } catch (err) {
    console.error('Gagal membaca JSON Service Account:', err.message);
    process.exit(1);
  }

  if (!parsed.client_email || !parsed.private_key) {
    console.error(
      'Fail JSON tidak mengandungi medan `client_email` dan `private_key` yang sah.',
    );
    process.exit(1);
  }

  const escapedKey = String(parsed.private_key).replace(/\r?\n/g, '\\n');
  const envPath = path.resolve(process.cwd(), '.env');

  upsertEnvFile(envPath, {
    GOOGLE_SERVICE_ACCOUNT_EMAIL: parsed.client_email.trim(),
    GOOGLE_PRIVATE_KEY: `"${escapedKey}"`,
  });

  console.log('Berjaya mengemas kini .env dengan Service Account:');
  console.log(`- GOOGLE_SERVICE_ACCOUNT_EMAIL = ${parsed.client_email.trim()}`);
  console.log('\nMenjalankan semakan sambungan pangkalan data (`npm run db:check`)...\n');

  try {
    execFileSync(process.execPath, [path.resolve(process.cwd(), 'scripts/check-db.mjs')], {
      stdio: 'inherit',
    });
  } catch {
    process.exit(1);
  }

  void formatEnvValue;
}

main();
