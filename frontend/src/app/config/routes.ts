// Route groupings shared by the entry (chunk preload/hydration, cache restore)
// and the router (persistence wiring). Keep them in one place so a new app route
// cannot be added to one regex and missed by the other.
export const APP_ROUTE =
  /^\/(?:dashboard|clients|projects|invoices|payments|settings|feedback|login|signup|forgot|reset|portal|waitlist)(?:\/|$)/;

// Authenticated views whose data is worth caching for instant repeat visits.
export const WORKSPACE_DATA_ROUTE =
  /^\/(?:dashboard|clients|projects|invoices|payments|settings|feedback)(?:\/|$)/;
