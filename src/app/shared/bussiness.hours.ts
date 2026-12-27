export interface BusinessHours {
  days: readonly number[];   // 0 = Sunday ... 6 = Saturday
  openHour: number;
  closeHour: number;
}

/** Is the support desk open right now, judged in Indian Standard Time? */
export function isOpenNow(hours: BusinessHours, now: Date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata', weekday: 'short', hour: 'numeric', hourCycle: 'h23'
  }).formatToParts(now);

  const weekday = parts.find(p => p.type === 'weekday')?.value ?? '';
  const hour = Number(parts.find(p => p.type === 'hour')?.value ?? 0);
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(weekday);

  return hours.days.includes(day) && hour >= hours.openHour && hour < hours.closeHour;
}