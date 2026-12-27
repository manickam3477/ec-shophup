// time.utils.ts
export function timeAgo(daysAgo: number): string {
  if (daysAgo < 1) return 'today';

  if (daysAgo < 7) {
    return daysAgo === 1 ? '1 day ago' : `${daysAgo} days ago`;
  }

  if (daysAgo < 30) {
    const weeks = Math.floor(daysAgo / 7);
    return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
  }

  if (daysAgo < 365) {
    const months = Math.floor(daysAgo / 30);
    return months === 1 ? '1 month ago' : `${months} months ago`;
  }

  const years = Math.floor(daysAgo / 365);
  return years === 1 ? '1 year ago' : `${years} years ago`;
}