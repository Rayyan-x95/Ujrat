// Single client-side log sink (leaf module: imports nothing, so the Supabase
// client and feature services can all route through it without cycles).
// Delegates to console today; route here when a sink is needed.
export const logger = {
  warn(message: string, ...args: unknown[]): void {
    console.warn(message, ...args);
  },
  error(message: string, ...args: unknown[]): void {
    console.error(message, ...args);
  },
};
