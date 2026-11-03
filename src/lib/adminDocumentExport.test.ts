import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import {
  buildAdminExcel,
  buildAdminPdf,
  buildAdminWord,
  type AdminDocumentData,
} from './adminDocumentExport'

const documentData: AdminDocumentData = {
  title: 'Export test',
  filename: 'export-test',
  columns: [
    { key: 'quantity', label: 'Quantity' },
    { key: 'unitPrice', label: 'Unit price (KES)', numberFormat: '#,##0.00' },
    { key: 'lineTotal', label: 'Line total (KES)', numberFormat: '#,##0.00' },
  ],
  rows: [
    {
      quantity: 2,
      unitPrice: 1250,
      lineTotal: {
        formula: ({ rowNumber }) => `A${rowNumber}*B${rowNumber}`,
        result: 2500,
      },
    },
  ],
  summary: [
    {
      label: 'Total (KES)',
      value: {
        formula: ({ dataStartRow, lastDataRow }) => `SUM(C${dataStartRow}:C${lastDataRow})`,
        result: 2500,
      },
    },
  ],
}

describe('admin document exports', () => {
  it('creates a styled Excel workbook with recalculable formulas', async () => {
    const bytes = await buildAdminExcel(documentData)
    const workbook = new ExcelJS.Workbook()
    const directory = await mkdtemp(join(tmpdir(), 'admin-document-export-'))
    try {
      const filePath = join(directory, 'export.xlsx')
      await writeFile(filePath, new Uint8Array(bytes))
      await workbook.xlsx.readFile(filePath)

      const sheet = workbook.worksheets[0]
      expect(sheet.getCell('C6').value).toEqual({ formula: 'A6*B6', result: 2500 })
      expect(sheet.getCell('C6').numFmt).toBe('#,##0.00')
      expect(sheet.getCell('C8').value).toEqual({ formula: 'SUM(C6:C6)', result: 2500 })
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })

  it('creates valid PDF and Word document files', async () => {
    const pdf = new Uint8Array(await buildAdminPdf(documentData))
    const word = await buildAdminWord(documentData)

    expect(new TextDecoder().decode(pdf.slice(0, 5))).toBe('%PDF-')
    expect(await word.slice(0, 2).text()).toBe('PK')
  })
})
