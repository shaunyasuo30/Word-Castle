export function wordLayout(length: number) {
  const cell = length > 8 ? 42 : 48
  return { cell, width: length * cell + 30 }
}
