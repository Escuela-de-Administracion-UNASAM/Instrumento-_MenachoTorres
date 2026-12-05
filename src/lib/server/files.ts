import "server-only";

const TYPES = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv; charset=utf-8",
  html: "text/html; charset=utf-8",
};

export function fileResponse(body: Buffer | string, title: string, ext: keyof typeof TYPES) {
  const slug = title.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "instrumento";
  return new Response(typeof body === "string" ? body : new Uint8Array(body), {
    headers: { "content-type": TYPES[ext], "content-disposition": `attachment; filename="${slug}.${ext}"`, "cache-control": "no-store" },
  });
}
