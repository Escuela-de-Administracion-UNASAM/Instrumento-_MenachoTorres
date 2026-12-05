import type { Project } from "../types";

const e = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const para = (s: string) => e(s).replace(/\n/g, "<br>");

export function toHtml(p: Project): string {
  const { config: c, design: d, consent: n } = p.core;
  const warn = "Archivo autónomo: este cuestionario NO envía ni guarda respuestas en ningún servidor.";
  const items = p.questions.map((q, i) => {
    const s = p.scales.find((x) => x.id === q.scaleId)!;
    const opts = s.options.map((o) => `<label><input type="radio" name="${e(q.id)}" value="${o.value}"${q.required ? " required" : ""}>${o.image ? `<img src="${o.image}" alt="" width="${s.imageSize}">` : `<b>${e(o.emoji || String(o.value))}</b>`}<span>${e(o.label)}</span></label>`).join("");
    return `<fieldset><p>${d.showNumbers ? `${i + 1}. ` : ""}${e(q.text)}${q.required ? " *" : ""}${q.aiGenerated && !q.reviewed ? " <em>(generado por IA, pendiente de revisión y validación)</em>" : ""}</p><div class="o ${d.layout}">${opts}</div></fieldset>`;
  }).join("\n");
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(c.title)}</title>
<style>body{font-family:system-ui,sans-serif;background:#f5f6f4;color:#1f2421;max-width:760px;margin:0 auto;padding:16px}section,fieldset{background:#fff;border:1px solid #e5e7e0;border-radius:16px;padding:16px;margin:0 0 12px}.w{background:#fffbeb;border-color:#fde68a}.o{display:flex;gap:8px;flex-wrap:wrap}.o.tarjetas{flex-direction:column}.o label{flex:1 1 100px;border:2px solid #e5e7e0;border-radius:12px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;cursor:pointer;font-size:14px}.o.tarjetas label{flex:none;flex-direction:row}.o.visual b{font-size:42px}.o b{font-size:22px}.o label:has(:checked){border-color:#7c3aed;background:#f5f3ff}img{max-width:100%}button{background:#646f2e;color:#fff;border:0;border-radius:12px;padding:12px 20px;font-size:16px;cursor:pointer}progress{width:100%;accent-color:#646f2e}footer{text-align:center;font-size:12px;color:#666;padding:16px}</style></head>
<body>
<section class="w"><strong>${warn}</strong></section>
<section><h1>${e(c.title)}</h1><p>${e([c.institution, c.author].filter(Boolean).join(" · "))}</p>${p.isDemo ? "<p><strong>Demostración con datos ficticios</strong></p>" : ""}<p>${para(d.presentation)}</p></section>
<section><h2>${e(n.title)}</h2>${n.sections.map((s) => `<h3>${e(s.heading)}</h3><p>${para(s.body)}</p>`).join("")}<p>Responsable: ${e(n.responsible)} · Contacto: ${e(n.contact)}</p><p>${para(n.privacyNotice)}</p></section>
<form id="f"><section><label><input type="checkbox" required> ${e(n.checkboxLabel)}</label></section>
<section>${para(d.instructions)}</section>
${d.showProgress ? '<progress id="bar" value="0" max="' + p.questions.length + '"></progress>' : ""}
${items}
<button>Finalizar (no se envía)</button></form>
<section id="done" hidden><p>${para(d.thanks)}</p><p><strong>${warn}</strong></p></section>
<footer>Desarrollado por Menacho Torres Zaida</footer>
<script>var f=document.getElementById("f"),b=document.getElementById("bar");f.addEventListener("change",function(){if(b)b.value=f.querySelectorAll("input[type=radio]:checked").length});f.addEventListener("submit",function(ev){ev.preventDefault();f.hidden=true;document.getElementById("done").hidden=false;scrollTo(0,0)})</script>
</body></html>`;
}
