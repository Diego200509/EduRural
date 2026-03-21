/** Contador en campana: 1–99 o "99+" si hay 100 o más. */
export function formatNotificationBadgeCount(count: number): string {
  if (count < 1) return ""
  if (count > 99) return "99+"
  return String(count)
}
