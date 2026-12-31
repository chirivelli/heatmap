import type { EndeavorWithPlatform } from '@/api/endeavors'

function getOrderStorageKey(userId: string) {
  return `heatmap-card-order:${userId}`
}

export function readSavedOrder(userId: string): number[] {
  if (!userId) return []
  try {
    const raw = localStorage.getItem(getOrderStorageKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((id): id is number => typeof id === 'number') : []
  } catch {
    return []
  }
}

export function saveOrder(userId: string, order: number[]) {
  if (!userId) return
  try {
    localStorage.setItem(getOrderStorageKey(userId), JSON.stringify(order))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function mergeOrder(endeavors: EndeavorWithPlatform[], savedOrder: number[]): number[] {
  const currentIds = endeavors.map((e) => e.platformId)
  return [
    ...savedOrder.filter((id) => currentIds.includes(id)),
    ...currentIds.filter((id) => !savedOrder.includes(id)),
  ]
}

export function sortEndeavorsByOrder(
  endeavors: EndeavorWithPlatform[],
  order: number[],
): EndeavorWithPlatform[] {
  const byPlatformId = new Map(endeavors.map((e) => [e.platformId, e]))
  const ordered = order
    .map((id) => byPlatformId.get(id))
    .filter((e): e is EndeavorWithPlatform => e !== undefined)

  endeavors.forEach((e) => {
    if (!order.includes(e.platformId)) {
      ordered.push(e)
    }
  })

  return ordered
}
