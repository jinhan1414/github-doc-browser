export function info(message: string, extra: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ timestamp: new Date().toISOString(), level: "info", message, ...extra }));
}

export function error(message: string, extra: Record<string, unknown> = {}) {
  console.error(JSON.stringify({ timestamp: new Date().toISOString(), level: "error", message, ...extra }));
}
