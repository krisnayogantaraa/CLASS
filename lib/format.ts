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

/** "Tue, Dec 1" in WIB. */
export function formatSessionDate(startIso: string): string {
  return dateFormat.format(new Date(startIso));
}

/** "19:30 - 21:00 WIB" */
export function formatSessionTimeRange(startIso: string, endIso: string): string {
  return `${timeFormat.format(new Date(startIso))} - ${timeFormat.format(new Date(endIso))} WIB`;
}
