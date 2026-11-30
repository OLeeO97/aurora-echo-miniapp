/** Fisher-Yates 打乱 */
function shuffle<T>(items: T[]): T[] {
  const arr = items.slice()
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/** 从候选池本地重抽 N 张（不回写 daily_groups） */
export function pickFromPool<T>(pool: T[], count = 5): T[] {
  return shuffle(pool).slice(0, count)
}
