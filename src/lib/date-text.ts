/**
 * Dates that read the same on the server and in every browser. Browsers often lack Uzbek and Mongolian date
 * names ("M12 24"), and Node writes "AM" in Korean, so text would change after the page loads.
 */
export type DateTextOptions = Pick<Intl.DateTimeFormatOptions, "year" | "month" | "day" | "weekday" | "hour" | "minute">;

const TIME_ZONE = "Asia/Seoul";
const UZ_MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
const UZ_DAYS = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"];
const MN_DAYS = ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function dateText(locale: string, date: Date, options: DateTextOptions): string {
  if (locale !== "uz" && locale !== "mn") {
    const text = new Intl.DateTimeFormat(locale, { ...options, timeZone: TIME_ZONE }).format(date);
    return locale === "ko" ? text.replace(/\bAM\b/, "오전").replace(/\bPM\b/, "오후") : text;
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TIME_ZONE,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      weekday: "short",
      hour: "numeric",
      minute: "2-digit",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  const weekday = WEEKDAYS.indexOf(parts.weekday);
  const time = options.hour ? `${Number(parts.hour)}:${parts.minute.padStart(2, "0")}` : "";
  if (locale === "uz") {
    const month = UZ_MONTHS[Number(parts.month) - 1];
    const day = options.month && (options.day ? `${parts.day}-${month}` : month);
    return [options.weekday && UZ_DAYS[weekday], day, options.year && parts.year, time].filter(Boolean).join(", ");
  }
  const day = options.month && `${parts.month}-р сар${options.day ? `ын ${parts.day}` : ""}`;
  return [options.year && `${parts.year} оны`, day && options.weekday ? `${day}.` : day, options.weekday && MN_DAYS[weekday], time]
    .filter(Boolean)
    .join(" ");
}
