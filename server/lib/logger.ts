export function logInfo(message: string): void {
  process.stdout.write(`[server] ${message}\n`);
}

export function logError(message: string): void {
  process.stderr.write(`[server] ${message}\n`);
}
