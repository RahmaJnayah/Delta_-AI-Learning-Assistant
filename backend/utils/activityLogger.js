import Activity from "../models/Activity.js";

/**
 * Fire-and-forget activity logging.
 * Never throws: analytics must never break a user request.
 */
export const logActivity = (userId, type, { documentId = null, meta = {} } = {}) => {
  if (!userId || !type) return;

  Activity.create({ userId, type, documentId, meta }).catch((error) => {
    console.error("Activity log error:", error.message);
  });
};

// ---------- Date helpers shared by analytics controllers ----------

export const dayKey = (date) => {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const startOfDay = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const daysAgo = (n) => {
  const d = startOfDay();
  d.setDate(d.getDate() - n);
  return d;
};

/**
 * Compute current and longest streak from a Set of "YYYY-MM-DD" keys.
 * The current streak stays alive if the user studied today OR yesterday.
 */
export const computeStreaks = (activeDays) => {
  if (!activeDays || activeDays.size === 0) {
    return { current: 0, longest: 0 };
  }

  // Current streak
  let current = 0;
  const cursor = startOfDay();

  if (!activeDays.has(dayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (activeDays.has(dayKey(cursor))) {
    current++;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Longest streak
  const sorted = [...activeDays].sort();
  let longest = 1;
  let run = 1;

  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1]);
    const curr = new Date(sorted[i]);
    const diff = Math.round((curr - prev) / 86400000);

    if (diff === 1) {
      run++;
      longest = Math.max(longest, run);
    } else if (diff > 1) {
      run = 1;
    }
  }

  return { current, longest: Math.max(longest, current) };
};
