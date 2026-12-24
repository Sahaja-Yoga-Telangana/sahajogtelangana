export const SNOOZE_DEFAULT_DAYS = 4;
export const SNOOZE_WEEKLY_DAYS = 14;
export const SNOOZE_MIN_DAYS = 1;
export const SNOOZE_MAX_DAYS = 45;

export const SEEKER_LIFECYCLE_STATUSES = [
  "New",
  "Contacted",
  "Follow-up scheduled",
  "Practicing Weekly",
  "Established",
  "Not Interested",
] as const;

/** Terminal statuses (including legacy aliases) never re-enter volunteer follow-up queues. */
export const TERMINAL_STATUSES = [
  "Established",
  "Not Interested",
  "Converted",
  "Dormant",
];
