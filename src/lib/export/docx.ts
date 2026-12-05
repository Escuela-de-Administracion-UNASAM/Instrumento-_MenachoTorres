import { AlignmentType, Document, HeadingLevel, ImageRun, Packer, PageBreak, PageOrientation, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from "docx";
import { imageSize } from "./image-size";
import type { Scale } from "../types";
import type { Block } from "./blocks";

const lines = (s: string, extra: { bold?: boolean } = {}) => s.split("\n").map((t, i) => new TextRun({ text: t, break: i ? 1 : 0, ...extra }));
const CONTENT = 9000; // ancho útil en twips
const WIDE = 13900; // ancho útil en hoja horizontal

function table(head: string[], rows: string[][], widths = head.map(() => 1), spans?: number[][], width = CONTENT) {
  const total = widths.reduce((a, b) => a + b, 0);
  const cols = widths.map((w) => Math.floor((width * w) / total));
  const row = (cells: string[], header = false, span?: number[]) =>
    new TableRow({ tableHeader: header, children: cells.flatMap((c, i) => span?.[i] === 0 ? [] : new TableCell({ rowSpan: span?.[i], width: { size: cols[i], type: WidthType.DXA }, margins: { left: 80, right: 80, top: 40, bottom: 40 }, shading: header ? { fill: "EAEDD9" } : undefined, children: [new Paragraph({ children: [new TextRun({ text: c, bold: header, size: head.length > 6 && width === CONTENT ? 14 : 18 })] })] })) });
  return new Table({ width: { size: width, type: WidthType.DXA }, columnWidths: cols, rows: [row(head, true), ...rows.map((r, i) => row(r, false, spans?.[i]))] });
}

function optionsTable(scale: Scale) {
  const w = Math.floor(CONTENT / scale.options.length);
  const px = Math.min(scale.imageSize, Math.floor(w / 15) - 12);
  return new Table({
    width: { size: CONTENT, type: WidthType.DXA }, columnWidths: scale.options.map(() => w),
    rows: [new TableRow({
      cantSplit: true,
      children: scale.options.map((o) => {
        let mark: TextRun | ImageRun = new TextRun({ text: o.emoji || `( ${o.value} )`, size: o.emoji ? 32 : 20 });
        if (o.image) {
          const type = o.image.startsWith("data:image/png") ? "png" : "jpg";
          const data = Buffer.from(o.image.split(",")[1], "base64");
          const d = imageSize(data);
          const k = px / Math.max(d.width, d.height);
          mark = new ImageRun({ type, data, transformation: { width: Math.round(d.width * k), height: Math.round(d.height * k) } });
        }
        return new TableCell({ width: { size: w, type: WidthType.DXA }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [mark] }), new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: o.label, size: 16 })] })] });
      }),
    })],
  });
}

export async function toDocx(blocks: Block[], { landscape = false } = {}): Promise<Buffer> {
  const children: (Paragraph | Table)[] = [];
  for (const b of blocks) {
    if (b.t === "break") children.push(new Paragraph({ children: [new PageBreak()] }));
    else if (b.t === "cover") {
      children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 2400, after: 800 }, children: [new TextRun({ text: b.title.toUpperCase(), bold: true, size: 36 })] }));
      for (const l of b.lines) children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: l, size: 26 })] }));
    } else if (b.t === "h") children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 120 }, children: [new TextRun(b.text)] }));
    else if (b.t === "p") children.push(new Paragraph({ spacing: { after: 120 }, children: lines(b.text, { bold: b.bold }) }));
    else if (b.t === "item") children.push(new Paragraph({ keepNext: true, spacing: { before: 200, after: 100 }, children: [new TextRun(b.text)] }), optionsTable(b.scale));
    else children.push(table(b.head, b.rows, b.widths, b.spans, landscape ? WIDE : CONTENT), new Paragraph(""));
  }
  return Packer.toBuffer(new Document({ styles: { default: { document: { run: { font: "Calibri", size: 22 } } } }, sections: [{ properties: landscape ? { page: { size: { orientation: PageOrientation.LANDSCAPE } } } : {}, children }] }));
}
