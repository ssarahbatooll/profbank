import { adminRest } from './db'
import { paisaToPkr } from './money'
import type { PlanCode } from './types'

function invoiceNumber(): string {
  const d = new Date()
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase()
  return `PB-${y}${m}-${suffix}`
}

export async function issueInvoice(input: {
  studentId: string
  orderId: string
  subscriptionId?: string
  planCode: PlanCode
  amountPaisa: number
  discountPaisa: number
  coverageStart: string
  coverageEnd: string
  receiptRef: string
}) {
  try {
    const num = invoiceNumber()
    const rows = await adminRest<{ id: string }[]>('pb_invoices', {
      method: 'POST',
      body: {
        invoice_number: num,
        student_id: input.studentId,
        order_id: input.orderId,
        subscription_id: input.subscriptionId ?? null,
        amount_paisa: input.amountPaisa,
        discount_paisa: input.discountPaisa,
        status: 'issued',
        coverage_start: input.coverageStart,
        coverage_end: input.coverageEnd,
        issued_at: new Date().toISOString(),
      },
      prefer: 'return=representation',
    })
    const invoiceId = rows[0]?.id
    if (invoiceId) {
      await adminRest('pb_invoice_items', {
        method: 'POST',
        body: {
          invoice_id: invoiceId,
          description: `LockinDoc ${input.planCode} subscription · ref ${input.receiptRef}`,
          amount_paisa: input.amountPaisa,
        },
        prefer: 'return=minimal',
      })
    }
    return { invoiceNumber: num, invoiceId }
  } catch {
    return { invoiceNumber: null, invoiceId: null }
  }
}

export type InvoiceSummary = {
  invoice_number: string
  amount_paisa: number
  discount_paisa: number
  issued_at: string | null
  coverage_start: string | null
  coverage_end: string | null
}

export function invoiceAmountPkr(row: InvoiceSummary): number {
  return paisaToPkr(row.amount_paisa)
}