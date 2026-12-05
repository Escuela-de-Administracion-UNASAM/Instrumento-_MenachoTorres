import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { Scale } from "../types";
import type { Block } from "./blocks";

// Las fuentes estándar de PDF solo cubren Latin-1.
const clean = (s: string) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").replace(/›/g, ">").replace(/[^\n\x20-\x7E\xA0-\xFF]/g, "");

function face(doc: jsPDF, x: number, y: number, mood: number) {
  doc.setDrawColor(60).setLineWidth(0.35).circle(x, y, 4);
  doc.setFillColor(60, 60, 60).circle(x - 1.4, y - 1.1, 0.4, "F").circle(x + 1.4, y - 1.1, 0.4, "F");
  const k = mood * 1.4; // -1 triste ... 1 feliz
  doc.lines([[1.2, k, 2.8, k, 4, 0]], x - 2, y + 1.6 - k / 2);
}

export function toPdf(blocks: Block[], { landscape = false } = {}): Buffer {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: landscape ? "landscape" : "portrait" });
  const W = landscape ? 297 : 210, H = landscape ? 210 : 297, M = landscape ? 15 : 20, CW = W - 2 * M;
  let y = M;
  const need = (h: number) => { if (y + h > H - M) { doc.addPage(); y = M; } };
  const text = (s: string, size = 11, bold = false, gap = 2) => {
    doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size);
    for (const line of doc.splitTextToSize(clean(s), CW) as string[]) {
      const h = size * 0.45;
      need(h);
      doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size).text(line, M, y + h * 0.8);
      y += h;
    }
    y += gap;
  };
  const options = (scale: Scale) => {
    const per = scale.options.length;
    const cw = CW / per;
    const img = scale.kind === "imagen" ? Math.min(cw - 4, (scale.imageSize / 160) * 24) : 0;
    doc.setFontSize(8).setFont("helvetica", "normal");
    const labels = scale.options.map((o) => doc.splitTextToSize(clean(o.label), cw - 2) as string[]);
    const mark = scale.kind === "caritas" ? 11 : img ? img + 3 : 7;
    const h = mark + Math.max(...labels.map((l) => l.length)) * 3.5 + 3;
    need(h);
    scale.options.forEach((o, i) => {
      const cx = M + cw * i + cw / 2;
      if (o.image) {
        const p = doc.getImageProperties(o.image);
        const k = img / Math.max(p.width, p.height);
        doc.addImage(o.image, p.fileType, cx - (p.width * k) / 2, y, p.width * k, p.height * k);
      } else if (scale.kind === "caritas") face(doc, cx, y + 5, per > 1 ? (i / (per - 1)) * 2 - 1 : 0);
      else { doc.setDrawColor(60).setLineWidth(0.3).circle(cx, y + 3, 2.6); doc.setFontSize(8).text(String(o.value), cx, y + 4, { align: "center" }); }
      doc.setFontSize(8).setFont("helvetica", "normal");
      labels[i].forEach((l, n) => doc.text(l, cx, y + mark + 3 + n * 3.5, { align: "center" }));
    });
    y += h + 3;
  };
  for (const b of blocks) {
    if (b.t === "break") { doc.addPage(); y = M; }
    else if (b.t === "cover") {
      y = 60;
      doc.setFont("helvetica", "bold").setFontSize(18);
      for (const l of doc.splitTextToSize(clean(b.title.toUpperCase()), CW) as string[]) { doc.text(l, W / 2, y, { align: "center" }); y += 9; }
      y += 20;
      doc.setFont("helvetica", "normal").setFontSize(13);
      for (const line of b.lines) for (const l of doc.splitTextToSize(clean(line), CW) as string[]) { doc.text(l, W / 2, y, { align: "center" }); y += 9; }
    } else if (b.t === "h") { need(20); y += 2; doc.setTextColor(77, 86, 38); text(b.text, 13, true, 2); doc.setTextColor(0); }
    else if (b.t === "p") text(b.text, 11, b.bold);
    else if (b.t === "item") { need(35); text(b.text, 11, false, 2); options(b.scale); }
    else {
      const total = (b.widths ?? b.head.map(() => 1)).reduce((a, c) => a + c, 0);
      autoTable(doc, {
        startY: y, head: [b.head.map(clean)],
        body: b.rows.map((r, n) => r.flatMap((c, i) => { const span = b.spans?.[n][i]; return span === 0 ? [] : [{ content: clean(c === "—" ? "-" : c), rowSpan: span ?? 1 }]; })), margin: { left: M, right: M }, theme: "grid",
        styles: { fontSize: b.head.length > 6 && !landscape ? 7 : 9, overflow: "linebreak", cellPadding: 1.5 }, headStyles: { fillColor: [100, 111, 46] },
        columnStyles: Object.fromEntries((b.widths ?? b.head.map(() => 1)).map((w, i) => [i, { cellWidth: (CW * w) / total }])),
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
    }
  }
  const pages = doc.getNumberOfPages();
  for (let i = 2; i <= pages; i++) { doc.setPage(i).setFontSize(8).setTextColor(120).text(String(i), W / 2, H - 8, { align: "center" }); }
  return Buffer.from(doc.output("arraybuffer"));
}
