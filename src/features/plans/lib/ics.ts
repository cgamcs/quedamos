function stamp(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}
function esc(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export function buildIcs(p: { id: string; title: string; description?: string | null; location?: string | null; startsAt: Date; endsAt: Date; url: string }) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Quedamos//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${p.id}@quedamos`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(p.startsAt)}`,
    `DTEND:${stamp(p.endsAt)}`,
    `SUMMARY:${esc(p.title)}`,
    p.location ? `LOCATION:${esc(p.location)}` : "",
    `DESCRIPTION:${esc([p.description ?? "", p.url].filter(Boolean).join("\n"))}`,
    `URL:${p.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
}

export function googleCalendarUrl(p: { title: string; startsAt: Date; endsAt: Date; location?: string | null; url: string }) {
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: p.title,
    dates: `${stamp(p.startsAt)}/${stamp(p.endsAt)}`,
    details: p.url,
    location: p.location ?? "",
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
