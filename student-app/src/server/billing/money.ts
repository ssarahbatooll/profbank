/** PKR amounts in whole rupees ↔ paisa (1 PKR = 100 paisa). */
export function pkrToPaisa(pkr: number): number {
  if (!Number.isFinite(pkr) || pkr <= 0) return 0
  return Math.round(pkr * 100)
}

export function paisaToPkr(paisa: number): number {
  return Math.floor(paisa / 100)
}

export function formatPkr(paisa: number): string {
  return `Rs. ${paisaToPkr(paisa).toLocaleString('en-PK')}`
}