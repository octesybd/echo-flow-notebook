import type { NoteFolder, RecurrenceRule } from "../types";

export interface ParsedNaturalReminder {
  cleanTitle: string;
  dueAt?: number;
  recurrence?: RecurrenceRule;
  category?: string;
  tags: string[];
  summaryParts: string[];
}

const WEEKDAYS: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

function parseTimeToken(
  hourRaw: number,
  minRaw: number,
  ampm?: string,
): { h: number; m: number } | null {
  let h = hourRaw;
  const m = minRaw;
  if (m < 0 || m > 59) return null;
  if (ampm) {
    const lower = ampm.toLowerCase();
    if (h < 1 || h > 12) return null;
    if (lower === "pm" && h < 12) h += 12;
    if (lower === "am" && h === 12) h = 0;
  } else if (h < 0 || h > 23) {
    return null;
  }
  return { h, m };
}

export function parseNaturalReminderInput(
  raw: string,
  folders: NoteFolder[] = [],
): ParsedNaturalReminder {
  let working = raw;
  const now = new Date();
  const tags: string[] = [];
  let category: string | undefined;
  let recurrence: RecurrenceRule | undefined;
  let dueAt: number | undefined;
  const summaryParts: string[] = [];

  // 1. Extract #tags and match folder categories case-insensitively
  working = working.replace(
    /(^|\s)#([a-zA-Z0-9_-]{1,28})\b/g,
    (full, prefix: string, tag: string) => {
      const cleanTag = tag.trim();
      if (cleanTag) {
        const matchedFolder = folders.find(
          (f) => f.name.toLowerCase() === cleanTag.toLowerCase(),
        );
        if (matchedFolder && !category) {
          category = matchedFolder.name;
        } else if (!tags.includes(cleanTag.toLowerCase())) {
          tags.push(cleanTag.toLowerCase());
        }
      }
      return prefix ? prefix : "";
    },
  );

  // 2. Extract recurrence ("every day", "daily", "every week", "weekly")
  const dailyRe = /\b(every\s+day|daily)\b/i;
  const weeklyRe = /\b(every\s+week|weekly)\b/i;
  if (dailyRe.test(working)) {
    recurrence = "daily";
    working = working.replace(dailyRe, " ");
    summaryParts.push("Daily");
  } else if (weeklyRe.test(working)) {
    recurrence = "weekly";
    working = working.replace(weeklyRe, " ");
    summaryParts.push("Weekly");
  }

  // 3. Relative offset ("in 15m", "in 20 mins", "in 2 hours", "in 1 hr")
  const relRe =
    /\bin\s+(\d+)\s*(m|min|mins|minute|minutes|h|hr|hrs|hour|hours)\b/i;
  const relMatch = working.match(relRe);
  if (relMatch) {
    const qty = Math.max(1, Math.min(10080, parseInt(relMatch[1], 10)));
    const unit = relMatch[2].toLowerCase();
    const ms = unit.startsWith("h") ? qty * 60 * 60 * 1000 : qty * 60 * 1000;
    const target = new Date(now.getTime() + ms);
    target.setSeconds(0, 0);
    dueAt = target.getTime();
    working = working.replace(relRe, " ");
    summaryParts.push(
      target.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
    );
  } else {
    // 4. Date + Time phrases
    const baseDate = new Date(now);
    let hasDateToken = false;
    let hasTimeToken = false;
    let parsedTime: { h: number; m: number } = { h: 9, m: 0 };

    const todayRe = /\b(today|tonight)\b/i;
    const tomorrowRe = /\b(tomorrow|tmr|tmrw)\b/i;
    const weekdayRe =
      /\b(?:next\s+|on\s+)?(sunday|sun|monday|mon|tuesday|tues|tue|wednesday|wed|thursday|thurs|thur|thu|friday|fri|saturday|sat)\b/i;

    if (tomorrowRe.test(working)) {
      const m = working.match(tomorrowRe)!;
      baseDate.setDate(baseDate.getDate() + 1);
      hasDateToken = true;
      working = working.replace(m[0], " ");
    } else if (todayRe.test(working)) {
      const m = working.match(todayRe)!;
      if (m[1].toLowerCase() === "tonight") {
        parsedTime = { h: 20, m: 0 };
        hasTimeToken = true;
      }
      hasDateToken = true;
      working = working.replace(m[0], " ");
    } else if (weekdayRe.test(working)) {
      const m = working.match(weekdayRe)!;
      const targetDay = WEEKDAYS[m[1].toLowerCase()];
      if (targetDay !== undefined) {
        let diff = (targetDay - baseDate.getDay() + 7) % 7;
        if (diff === 0 || /^next\s+/i.test(m[0])) {
          diff = diff === 0 ? 7 : diff;
        }
        baseDate.setDate(baseDate.getDate() + diff);
        hasDateToken = true;
        working = working.replace(m[0], " ");
      }
    }

    // Time token: "at 5pm", "5:30 pm", "17:30", "9am"
    const time12Re = /\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i;
    const time24Re = /\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/i;

    const m12 = working.match(time12Re);
    const m24 = !m12 ? working.match(time24Re) : null;

    if (m12) {
      const parsed = parseTimeToken(
        parseInt(m12[1], 10),
        m12[2] ? parseInt(m12[2], 10) : 0,
        m12[3],
      );
      if (parsed) {
        parsedTime = parsed;
        hasTimeToken = true;
        working = working.replace(m12[0], " ");
      }
    } else if (m24) {
      const parsed = parseTimeToken(parseInt(m24[1], 10), parseInt(m24[2], 10));
      if (parsed) {
        parsedTime = parsed;
        hasTimeToken = true;
        working = working.replace(m24[0], " ");
      }
    }

    if (hasDateToken || hasTimeToken) {
      if (hasTimeToken) {
        baseDate.setHours(parsedTime.h, parsedTime.m, 0, 0);
        // If only a time was specified (no explicit day) and that time already passed today, bump to tomorrow
        if (!hasDateToken && baseDate.getTime() <= now.getTime()) {
          baseDate.setDate(baseDate.getDate() + 1);
        }
      } else {
        baseDate.setHours(9, 0, 0, 0);
      }
      dueAt = baseDate.getTime();
      const isToday =
        baseDate.getFullYear() === now.getFullYear() &&
        baseDate.getMonth() === now.getMonth() &&
        baseDate.getDate() === now.getDate();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const isTomorrow =
        baseDate.getFullYear() === tomorrow.getFullYear() &&
        baseDate.getMonth() === tomorrow.getMonth() &&
        baseDate.getDate() === tomorrow.getDate();

      const dayLabel = isToday
        ? "Today"
        : isTomorrow
          ? "Tomorrow"
          : baseDate.toLocaleDateString([], {
              weekday: "short",
              month: "short",
              day: "numeric",
            });
      const timeLabel = baseDate.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
      summaryParts.unshift(`${dayLabel} · ${timeLabel}`);
    }
  }

  if (category) {
    summaryParts.push(`Folder: ${category}`);
  }
  if (tags.length > 0) {
    summaryParts.push(tags.map((t) => `#${t}`).join(" "));
  }

  const cleanTitle = working.replace(/\s{2,}/g, " ").trim();

  return {
    cleanTitle,
    dueAt,
    recurrence,
    category,
    tags,
    summaryParts,
  };
}
