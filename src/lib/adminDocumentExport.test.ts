import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import { prepareAdminDocument, type AdminDocumentData } from './adminDocumentExport'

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
    const file = await prepareAdminDocument(documentData, 'xlsx')
    const bytes = new Uint8Array(await file.blob.arrayBuffer())
    const workbook = new ExcelJS.Workbook()
    const directory = await mkdtemp(join(tmpdir(), 'admin-document-export-'))
    try {
      expect(file.filename).toBe('export-test.xlsx')
      expect(file.blob.type).toBe(
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      )
      const filePath = join(directory, 'export.xlsx')
      await writeFile(filePath, new Uint8Array(bytes))
      await workbook.xlsx.readFile(filePath)

      const sheet = workbook.worksheets[0]
      expect(workbook.title).toBe('Events District by Shakeys Cakes & Events')
      expect(sheet.getCell('A1').value).toBe('Events District by Shakeys Cakes & Events')
      expect(sheet.getCell('A2').value).toBe('Export test')
      expect(sheet.getCell('C7').value).toEqual({ formula: 'A7*B7', result: 2500 })
      expect(sheet.getCell('C7').numFmt).toBe('#,##0.00')
      expect(sheet.getCell('C9').value).toEqual({ formula: 'SUM(C7:C7)', result: 2500 })
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })

  it('creates valid PDF and Word document files', async () => {
    const pdfFile = await prepareAdminDocument(documentData, 'pdf')
    const wordFile = await prepareAdminDocument(documentData, 'docx')
    const pdf = new Uint8Array(await pdfFile.blob.arrayBuffer())
    const { PDFDocument } = await import('pdf-lib')
    const pdfDocument = await PDFDocument.load(pdf)

    expect(pdfFile.filename).toBe('export-test.pdf')
    expect(pdfFile.blob.type).toBe('application/pdf')
    expect(pdfDocument.getTitle()).toBe('Events District by Shakeys Cakes & Events')
    expect(wordFile.filename).toBe('export-test.docx')
    expect(wordFile.blob.type).toBe(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    )
    expect(new TextDecoder().decode(pdf.slice(0, 5))).toBe('%PDF-')
    expect(await wordFile.blob.slice(0, 2).text()).toBe('PK')
  }, 15000)
})
