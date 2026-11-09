export type AdminDocumentFormat = 'pdf' | 'xlsx' | 'docx'

const ADMIN_DOCUMENT_BRAND_TITLE = 'Events District by Shakeys Cakes & Events'

export interface AdminExportColumn {
  key: string
  label: string
  width?: number
  numberFormat?: string
}

export interface AdminExportFormulaContext {
  rowNumber: number
  dataStartRow: number
  lastDataRow: number
}

export interface AdminExportFormula {
  formula: string | ((context: AdminExportFormulaContext) => string)
  result?: string | number | boolean
}

export type AdminExportValue = string | number | boolean | null | undefined | AdminExportFormula

export interface AdminExportSummaryRow {
  label: string
  value: AdminExportValue
}

export interface AdminDocumentData {
  title: string
  subtitle?: string
  filename: string
  metadata?: Array<{ label: string; value: string }>
  columns: AdminExportColumn[]
  rows: Array<Record<string, AdminExportValue>>
  summary?: AdminExportSummaryRow[]
  footnote?: string
}

export interface PreparedAdminDocument {
  blob: Blob
  filename: string
}

function isFormula(value: AdminExportValue): value is AdminExportFormula {
  return typeof value === 'object' && value !== null && 'formula' in value
}

function displayValue(value: AdminExportValue, formattedNumber = false): string {
  if (value === null || value === undefined) return ''
  if (isFormula(value)) {
    return value.result === undefined ? '' : displayValue(value.result, formattedNumber)
  }
  if (formattedNumber && typeof value === 'number') {
    return value.toLocaleString('en-KE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }
  return String(value)
}

function normalizePdfText(value: string) {
  return value
    .replace(/[–—]/g, '-')
    .replace(/×/g, 'x')
    .replace(/→/g, '->')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7e]/g, '')
}

function wrapPdfText(
  text: string,
  width: number,
  font: { widthOfTextAtSize: (value: string, size: number) => number },
  size: number
) {
  const words = normalizePdfText(text).split(/\s+/).filter(Boolean)
  if (words.length === 0) return ['']
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (line && font.widthOfTextAtSize(candidate, size) > width) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  return lines
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes)
  return copy.buffer
}

export async function buildAdminPdf(data: AdminDocumentData): Promise<ArrayBuffer> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
  const pdf = await PDFDocument.create()
  pdf.setTitle(ADMIN_DOCUMENT_BRAND_TITLE)
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold)
  const pageSize = { width: 842, height: 595 }
  const margin = 36
  const contentWidth = pageSize.width - margin * 2
  const headerHeight = 24
  const gold = rgb(0.69, 0.53, 0.16)
  const ink = rgb(0.11, 0.11, 0.11)
  const muted = rgb(0.38, 0.38, 0.38)
  const columns = data.columns.length ? data.columns : [{ key: 'value', label: 'Details' }]
  const totalColumnWeight = columns.reduce((sum, column) => sum + (column.width || 1), 0)
  const columnWidths = columns.map(
    (column) => (contentWidth * (column.width || 1)) / totalColumnWeight
  )

  let page = pdf.addPage([pageSize.width, pageSize.height])
  let y = pageSize.height - margin

  function drawPageHeading(continued: boolean) {
    page.drawText(ADMIN_DOCUMENT_BRAND_TITLE, {
      x: margin,
      y,
      size: 9,
      font: boldFont,
      color: gold,
    })
    y -= 25
    const heading = continued ? `${data.title} (continued)` : data.title
    page.drawText(normalizePdfText(heading), {
      x: margin,
      y,
      size: 19,
      font: boldFont,
      color: ink,
      maxWidth: contentWidth,
    })
    y -= 20
    if (data.subtitle) {
      page.drawText(normalizePdfText(data.subtitle), {
        x: margin,
        y,
        size: 9,
        font,
        color: muted,
        maxWidth: contentWidth,
      })
      y -= 16
    }
    if (!continued) {
      page.drawText(`Prepared ${new Date().toLocaleDateString('en-KE')}`, {
        x: margin,
        y,
        size: 8,
        font,
        color: muted,
      })
      y -= 16
      for (const [index, entry] of (data.metadata || []).entries()) {
        const x = margin + (index % 2) * (contentWidth / 2)
        const text = `${entry.label}: ${entry.value}`
        page.drawText(normalizePdfText(text), {
          x,
          y: y - Math.floor(index / 2) * 13,
          size: 8,
          font,
          color: ink,
          maxWidth: contentWidth / 2 - 12,
        })
      }
      y -= Math.ceil((data.metadata?.length || 0) / 2) * 13 + 8
    }
  }

  function beginTable(continued: boolean) {
    drawPageHeading(continued)
    page.drawRectangle({
      x: margin,
      y: y - headerHeight + 4,
      width: contentWidth,
      height: headerHeight,
      color: gold,
    })
    let x = margin
    columns.forEach((column, index) => {
      page.drawText(normalizePdfText(column.label), {
        x: x + 7,
        y: y - 12,
        size: 8,
        font: boldFont,
        color: rgb(1, 1, 1),
        maxWidth: columnWidths[index] - 14,
      })
      x += columnWidths[index]
    })
    y -= headerHeight
  }

  beginTable(false)
  for (const [rowIndex, row] of data.rows.entries()) {
    const values = columns.map((column) =>
      displayValue(row[column.key], column.numberFormat !== undefined)
    )
    const wrapped = values.map((value, index) =>
      wrapPdfText(value, columnWidths[index] - 14, font, 8)
    )
    const lineCount = Math.max(...wrapped.map((lines) => lines.length), 1)
    const rowHeight = Math.max(22, lineCount * 10 + 10)
    if (y - rowHeight < margin + 24) {
      page = pdf.addPage([pageSize.width, pageSize.height])
      y = pageSize.height - margin
      beginTable(true)
    }
    if (rowIndex % 2 === 1) {
      page.drawRectangle({
        x: margin,
        y: y - rowHeight + 4,
        width: contentWidth,
        height: rowHeight,
        color: rgb(0.97, 0.96, 0.93),
      })
    }
    let x = margin
    wrapped.forEach((lines, index) => {
      lines.forEach((line, lineIndex) => {
        page.drawText(line, {
          x: x + 7,
          y: y - 10 - lineIndex * 10,
          size: 8,
          font,
          color: ink,
          maxWidth: columnWidths[index] - 14,
        })
      })
      x += columnWidths[index]
    })
    page.drawLine({
      start: { x: margin, y: y - rowHeight + 4 },
      end: { x: pageSize.width - margin, y: y - rowHeight + 4 },
      thickness: 0.4,
      color: rgb(0.86, 0.84, 0.79),
    })
    y -= rowHeight
  }

  if (data.summary?.length) {
    y -= 14
    for (const summary of data.summary) {
      if (y < margin + 24) {
        page = pdf.addPage([pageSize.width, pageSize.height])
        y = pageSize.height - margin
        drawPageHeading(true)
      }
      page.drawText(normalizePdfText(summary.label), {
        x: margin + contentWidth * 0.58,
        y,
        size: 10,
        font: boldFont,
        color: ink,
        maxWidth: contentWidth * 0.27,
      })
      page.drawText(normalizePdfText(displayValue(summary.value, true)), {
        x: margin + contentWidth * 0.85,
        y,
        size: 10,
        font: boldFont,
        color: ink,
        maxWidth: contentWidth * 0.15,
      })
      y -= 17
    }
  }

  if (data.footnote) {
    if (y < margin + 24) {
      page = pdf.addPage([pageSize.width, pageSize.height])
      y = pageSize.height - margin
      drawPageHeading(true)
    }
    page.drawText(normalizePdfText(data.footnote), {
      x: margin,
      y: y - 5,
      size: 8,
      font,
      color: muted,
      maxWidth: contentWidth,
    })
  }

  const pages = pdf.getPages()
  pages.forEach((currentPage, index) => {
    currentPage.drawText(`${index + 1} / ${pages.length}`, {
      x: pageSize.width - margin - 35,
      y: margin / 2,
      size: 8,
      font,
      color: muted,
    })
  })

  return toArrayBuffer(await pdf.save())
}

export async function buildAdminExcel(data: AdminDocumentData): Promise<ArrayBuffer> {
  const ExcelJS = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  workbook.creator = ADMIN_DOCUMENT_BRAND_TITLE
  workbook.company = ADMIN_DOCUMENT_BRAND_TITLE
  workbook.title = ADMIN_DOCUMENT_BRAND_TITLE
  workbook.subject = data.title
  workbook.created = new Date()
  workbook.calcProperties.fullCalcOnLoad = true

  const sheetName =
    data.title
      .replace(/[\\/*?:[\]]/g, '')
      .slice(0, 31)
      .trim() || 'Export'
  const sheet = workbook.addWorksheet(sheetName)
  const columns = data.columns.length ? data.columns : [{ key: 'value', label: 'Details' }]
  const columnCount = Math.max(2, columns.length)
  sheet.mergeCells(1, 1, 1, columnCount)
  sheet.getCell(1, 1).value = ADMIN_DOCUMENT_BRAND_TITLE
  sheet.getCell(1, 1).font = {
    name: 'Aptos Display',
    size: 16,
    bold: true,
    color: { argb: 'FF1C1B18' },
  }
  sheet.getCell(1, 1).alignment = { vertical: 'middle' }
  sheet.getRow(1).height = 30

  sheet.mergeCells(2, 1, 2, columnCount)
  sheet.getCell(2, 1).value = data.title
  sheet.getCell(2, 1).font = {
    name: 'Aptos Display',
    size: 12,
    bold: true,
    color: { argb: 'FF1C1B18' },
  }
  sheet.getRow(2).height = 22

  sheet.mergeCells(3, 1, 3, columnCount)
  sheet.getCell(3, 1).value = data.subtitle || 'Prepared for internal use'
  sheet.getCell(3, 1).font = { name: 'Aptos', size: 10, color: { argb: 'FF716D63' } }
  sheet.getRow(3).height = 20

  let rowNumber = 5
  for (const entry of data.metadata || []) {
    sheet.getCell(rowNumber, 1).value = entry.label
    sheet.getCell(rowNumber, 1).font = { bold: true, color: { argb: 'FF716D63' } }
    sheet.getCell(rowNumber, 2).value = entry.value
    rowNumber += 1
  }

  const headerRow = rowNumber + 1
  const dataStartRow = headerRow + 1
  const lastDataRow = dataStartRow + data.rows.length - 1
  const header = sheet.getRow(headerRow)
  columns.forEach((column, index) => {
    const cell = header.getCell(index + 1)
    cell.value = column.label
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB08D2B' } }
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.alignment = { vertical: 'middle', wrapText: true }
    sheet.getColumn(index + 1).width = Math.min(60, Math.max(12, column.width || 20))
  })
  header.height = 24

  data.rows.forEach((row, rowIndex) => {
    const currentRowNumber = dataStartRow + rowIndex
    const currentRow = sheet.getRow(currentRowNumber)
    columns.forEach((column, columnIndex) => {
      const value = row[column.key]
      const cell = currentRow.getCell(columnIndex + 1)
      if (isFormula(value)) {
        const formula =
          typeof value.formula === 'function'
            ? value.formula({ rowNumber: currentRowNumber, dataStartRow, lastDataRow })
            : value.formula
        cell.value = { formula, result: value.result }
      } else {
        cell.value = value ?? null
      }
      cell.alignment = { vertical: 'top', wrapText: true }
      if (column.numberFormat) cell.numFmt = column.numberFormat
      if (rowIndex % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F5F0' } }
      }
    })
    currentRow.height = 20
  })
  sheet.autoFilter = {
    from: { row: headerRow, column: 1 },
    to: { row: headerRow, column: columns.length },
  }
  sheet.views = [{ state: 'frozen', ySplit: headerRow }]

  let summaryRowNumber = dataStartRow + data.rows.length + 1
  for (const summary of data.summary || []) {
    sheet.mergeCells(summaryRowNumber, 1, summaryRowNumber, columnCount - 1)
    const labelCell = sheet.getCell(summaryRowNumber, 1)
    labelCell.value = summary.label
    labelCell.font = { bold: true, color: { argb: 'FF1C1B18' } }
    const valueCell = sheet.getCell(summaryRowNumber, columnCount)
    if (isFormula(summary.value)) {
      const formula =
        typeof summary.value.formula === 'function'
          ? summary.value.formula({
              rowNumber: summaryRowNumber,
              dataStartRow,
              lastDataRow,
            })
          : summary.value.formula
      valueCell.value = { formula, result: summary.value.result }
    } else {
      valueCell.value = summary.value ?? null
    }
    valueCell.font = { bold: true, color: { argb: 'FF8C6B1F' } }
    valueCell.numFmt = '#,##0.00;[Red]-#,##0.00'
    summaryRowNumber += 1
  }
  if (data.footnote) {
    sheet.mergeCells(summaryRowNumber + 1, 1, summaryRowNumber + 1, columnCount)
    sheet.getCell(summaryRowNumber + 1, 1).value = data.footnote
    sheet.getCell(summaryRowNumber + 1, 1).font = {
      italic: true,
      size: 9,
      color: { argb: 'FF716D63' },
    }
    sheet.getCell(summaryRowNumber + 1, 1).alignment = { wrapText: true }
  }

  return toArrayBuffer(new Uint8Array(await workbook.xlsx.writeBuffer()))
}

export async function buildAdminWord(data: AdminDocumentData): Promise<Blob> {
  const {
    AlignmentType,
    BorderStyle,
    Document,
    Packer,
    Paragraph,
    ShadingType,
    Table,
    TableCell,
    TableRow,
    TextRun,
    WidthType,
  } = await import('docx')
  const gold = 'B08D2B'
  const border = { style: BorderStyle.SINGLE, size: 1, color: 'DED9CC' }
  const columns = data.columns.length ? data.columns : [{ key: 'value', label: 'Details' }]
  const tableWidth = 14400
  const columnWidths = columns.map((column) => {
    const total = columns.reduce((sum, current) => sum + (current.width || 1), 0)
    return Math.max(900, Math.round((tableWidth * (column.width || 1)) / total))
  })
  const metadataRows = (data.metadata || []).map(
    (entry) =>
      new TableRow({
        children: [
          new TableCell({
            width: { size: 3600, type: WidthType.DXA },
            shading: { type: ShadingType.SOLID, color: 'F7F5F0' },
            borders: { top: border, bottom: border, left: border, right: border },
            children: [
              new Paragraph({ children: [new TextRun({ text: entry.label, bold: true })] }),
            ],
          }),
          new TableCell({
            width: { size: 10800, type: WidthType.DXA },
            borders: { top: border, bottom: border, left: border, right: border },
            children: [new Paragraph(entry.value)],
          }),
        ],
      })
  )
  const documentRows = [
    new Paragraph({
      children: [
        new TextRun({
          text: ADMIN_DOCUMENT_BRAND_TITLE,
          bold: true,
          color: gold,
          characterSpacing: 30,
          size: 20,
        }),
      ],
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [new TextRun({ text: data.title, bold: true, size: 34, color: '1C1B18' })],
      spacing: { after: 100 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: data.subtitle || 'Prepared for internal use',
          size: 18,
          color: '716D63',
        }),
      ],
      spacing: { after: 180 },
    }),
    ...(metadataRows.length
      ? [
          new Table({
            width: { size: tableWidth, type: WidthType.DXA },
            columnWidths: [3600, 10800],
            rows: metadataRows,
          }),
          new Paragraph({ text: '', spacing: { after: 180 } }),
        ]
      : []),
    new Table({
      width: { size: tableWidth, type: WidthType.DXA },
      columnWidths,
      rows: [
        new TableRow({
          tableHeader: true,
          children: columns.map(
            (column, index) =>
              new TableCell({
                width: { size: columnWidths[index], type: WidthType.DXA },
                shading: { type: ShadingType.SOLID, color: gold },
                borders: { top: border, bottom: border, left: border, right: border },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: column.label, bold: true, color: 'FFFFFF' })],
                  }),
                ],
              })
          ),
        }),
        ...data.rows.map(
          (row, rowIndex) =>
            new TableRow({
              children: columns.map(
                (column, columnIndex) =>
                  new TableCell({
                    width: { size: columnWidths[columnIndex], type: WidthType.DXA },
                    shading:
                      rowIndex % 2 === 1 ? { type: ShadingType.SOLID, color: 'F7F5F0' } : undefined,
                    borders: { top: border, bottom: border, left: border, right: border },
                    children: [
                      new Paragraph(
                        displayValue(row[column.key], column.numberFormat !== undefined)
                      ),
                    ],
                  })
              ),
            })
        ),
      ],
    }),
    ...(data.summary || []).map(
      (summary) =>
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          children: [
            new TextRun({ text: `${summary.label}: `, bold: true, color: '1C1B18' }),
            new TextRun({
              text: displayValue(summary.value, true),
              bold: true,
              color: gold,
            }),
          ],
          spacing: { before: 100 },
        })
    ),
    ...(data.footnote
      ? [
          new Paragraph({
            children: [new TextRun({ text: data.footnote, italics: true, color: '716D63' })],
            spacing: { before: 180 },
          }),
        ]
      : []),
  ]

  const document = new Document({
    creator: ADMIN_DOCUMENT_BRAND_TITLE,
    title: ADMIN_DOCUMENT_BRAND_TITLE,
    subject: data.title,
    description: data.subtitle || 'Events District export',
    sections: [
      {
        properties: {
          page: {
            size: { orientation: 'landscape' },
            margin: { top: 720, right: 720, bottom: 720, left: 720 },
          },
        },
        children: documentRows,
      },
    ],
  })
  return Packer.toBlob(document)
}

export async function prepareAdminDocument(
  data: AdminDocumentData,
  format: AdminDocumentFormat
): Promise<PreparedAdminDocument> {
  const blob =
    format === 'pdf'
      ? new Blob([await buildAdminPdf(data)], { type: 'application/pdf' })
      : format === 'xlsx'
        ? new Blob([await buildAdminExcel(data)], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          })
        : await buildAdminWord(data)
  const extension = format === 'docx' ? 'docx' : format
  return { blob, filename: `${data.filename}.${extension}` }
}
