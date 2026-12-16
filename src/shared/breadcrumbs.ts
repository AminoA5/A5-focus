import { File, Paths } from 'expo-file-system';

/**
 * Persistent breadcrumb log for test builds. Each line is written to disk synchronously, so after a
 * hard crash (which no JS handler can catch) the last line shows how far the app got.
 * Failures to log are swallowed: logging must never be the thing that crashes the app.
 */
const MAX_LINES = 300;
const file = new File(Paths.document, 'a5-diagnostics.log');

function stamp(): string {
  return new Date().toISOString().slice(11, 23);
}

function load(): string[] {
  try {
    return file.exists ? file.textSync().split('\n').filter(Boolean) : [];
  } catch {
    return [];
  }
}

let lines: string[] = load();

/** Lines saved before this launch (so, the previous run, including how it ended). */
export const previousRunLog: readonly string[] = [...lines];

function persist() {
  try {
    if (!file.exists) file.create({ intermediates: true });
    file.writeSync(lines.join('\n'));
  } catch {
    // ignore
  }
}

export function crumb(message: string): void {
  lines.push(`${stamp()}  ${message}`);
  if (lines.length > MAX_LINES) lines = lines.slice(-MAX_LINES);
  persist();
}

export function currentLog(): readonly string[] {
  return lines;
}

export function clearLog(): void {
  lines = [];
  persist();
}

type Handler = (error: unknown, isFatal?: boolean) => void;
type ErrorUtilsLike = { getGlobalHandler?: () => Handler; setGlobalHandler: (h: Handler) => void };

/** Logs a start marker and records any uncaught JS error (then lets React Native handle it as usual). */
export function installCrashLog(): void {
  crumb('=== app start ===');
  const errorUtils = (globalThis as { ErrorUtils?: ErrorUtilsLike }).ErrorUtils;
  if (!errorUtils) return;
  const previous = errorUtils.getGlobalHandler?.();
  errorUtils.setGlobalHandler((error, isFatal) => {
    const e = error as { message?: string; stack?: string };
    const stack = (e.stack ?? '').split('\n').slice(0, 4).join(' | ');
    crumb(`JS ERROR${isFatal ? ' (fatal)' : ''}: ${e.message ?? String(error)} ${stack}`);
    previous?.(error, isFatal);
  });
}
