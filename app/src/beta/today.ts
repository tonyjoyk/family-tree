/** "Today". EXPO_PUBLIC_TODAY (YYYY-MM-DD) pins it for stable screenshots. */
export function getToday(): Date {
  const pinned = process.env.EXPO_PUBLIC_TODAY;
  return pinned ? new Date(`${pinned}T12:00:00`) : new Date();
}
