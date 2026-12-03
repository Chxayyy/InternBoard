// Finds a deadline date inside the text of a job posting.
// Returns "YYYY-MM-DD" or null. The user always checks the result before saving.

const MONTHS = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

// Words that usually appear right before the real deadline
const DEADLINE_WORDS = /(deadline|apply by|apply before|applications? close|closing date|closes|due|until|no later than)/i;

// Turns year, month, day numbers into "YYYY-MM-DD" (or null if the date does not exist)
function toIsoDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null; // for example February 31
  }
  return date.toISOString().slice(0, 10);
}

// When the posting gives no year ("Apply by March 3"), use this year,
// or next year if that date has already passed
function guessYear(month, day) {
  const today = new Date();
  const year = today.getFullYear();
  const candidate = new Date(year, month - 1, day);
  today.setHours(0, 0, 0, 0);
  return candidate < today ? year + 1 : year;
}

// Finds every date in the text, with its position
function findAllDates(text) {
  const found = [];
  const monthNames = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

  // 1) 2026-12-15 or 2026/12/15
  const isoPattern = /\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/g;
  for (const match of text.matchAll(isoPattern)) {
    found.push({ index: match.index, date: toIsoDate(+match[1], +match[2], +match[3]) });
  }

  // 2) December 15, 2026 / Dec. 15th 2026 / December 15
  const monthFirst = new RegExp("\\b" + monthNames + "\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d{2}))?\\b", "gi");
  for (const match of text.matchAll(monthFirst)) {
    const month = MONTHS[match[1].toLowerCase().slice(0, 3)];
    const day = +match[2];
    const year = match[3] ? +match[3] : guessYear(month, day);
    found.push({ index: match.index, date: toIsoDate(year, month, day) });
  }

  // 3) 15 December 2026 / 15th Dec
  const dayFirst = new RegExp("\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+" + monthNames + "\\.?(?:,?\\s+(20\\d{2}))?\\b", "gi");
  for (const match of text.matchAll(dayFirst)) {
    const month = MONTHS[match[2].toLowerCase().slice(0, 3)];
    const day = +match[1];
    const year = match[3] ? +match[3] : guessYear(month, day);
    found.push({ index: match.index, date: toIsoDate(year, month, day) });
  }

  return found.filter((item) => item.date !== null).sort((a, b) => a.index - b.index);
}

// Picks the most likely deadline: first a date right after a deadline word,
// otherwise the first date in the text
function parseDeadline(text) {
  if (typeof text !== "string" || text.trim() === "") return null;

  const dates = findAllDates(text);
  if (dates.length === 0) return null;

  for (const item of dates) {
    const before = text.slice(Math.max(0, item.index - 40), item.index);
    if (DEADLINE_WORDS.test(before)) {
      return item.date;
    }
  }
  return dates[0].date;
}