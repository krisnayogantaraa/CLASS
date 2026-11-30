const TIME_ZONE = "Asia/Jakarta";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
});

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const shortDateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  month: "short",
  day: "numeric",
});

/** "Tue, Dec 1" in WIB. */
export function formatSessionDate(startIso: string): string {
  return dateFormat.format(new Date(startIso));
}

/** "Nov 30" in WIB. */
export function formatShortDate(iso: string): string {
  return shortDateFormat.format(new Date(iso));
}

/** "19:30 - 21:00 WIB" */
export function formatSessionTimeRange(startIso: string, endIso: string): string {
  return `${timeFormat.format(new Date(startIso))} - ${timeFormat.format(new Date(endIso))} WIB`;
}

/** "90 min" or "1h 30m" */
export function formatDuration(startIso: string, endIso: string): string {
  const minutes = Math.max(
    0,
    Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000),
  );
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** "Nadia Kusumawati" -> "NK" */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
