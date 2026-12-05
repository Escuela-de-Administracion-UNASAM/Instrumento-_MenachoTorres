// Simulador local: ejecuta los MISMOS JSON de /n8n con un intérprete mínimo y tablas en memoria.
// Sirve para desarrollo y pruebas. NO sustituye la verificación en un n8n real.
import { createServer } from "node:http";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

export function createSimulator({ dir = "n8n", file = null, openai = fakeOpenAI } = {}) {
  const flows = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(`${dir}/${f}`, "utf8")));
  const db = file && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { tables: {}, seq: 0 };

  function createTables() {
    const setup = flows.find((f) => f.nodes.some((n) => n.type.endsWith("manualTrigger")));
    for (const n of setup.nodes.filter((n) => n.parameters.operation === "create"))
      db.tables[n.parameters.tableName] ??= { columns: Object.fromEntries(n.parameters.columns.column.map((c) => [c.name, c.type])), rows: [] };
  }
  createTables();

  async function run(path, body) {
    const wf = flows.find((f) => f.nodes.some((n) => n.type.endsWith(".webhook") && n.parameters.path === path));
    if (!wf) return null;
    const outputs = {};
    const $ = (name) => {
      if (!outputs[name]) throw new Error(`El nodo "${name}" no se ha ejecutado`);
      return { all: () => outputs[name], first: () => outputs[name][0] };
    };
    const evaluate = (value, item) => (typeof value === "string" && value.startsWith("={{") ? new Function("$json", "$", `return (${value.slice(3, -2)})`)(item?.json, $) : value);
    let response;
    let node = wf.nodes.find((n) => n.type.endsWith(".webhook") && n.parameters.path === path);
    let items = [{ json: { body } }];
    while (node) {
      const p = node.parameters;
      const type = node.type.split(".")[1];
      let output = 0;
      const input = node.executeOnce ? items.slice(0, 1) : items;
      if (type === "code") items = new Function("$input", "$", p.jsCode)({ all: () => input, first: () => input[0] }, $);
      else if (type === "switch") {
        output = p.rules.values.findIndex((r) => r.conditions.conditions.every((c) => evaluate(c.leftValue, input[0]) === c.rightValue));
        if (output < 0) return { ok: false, error: "Acción desconocida", status: 400 };
      } else if (type === "if") output = p.conditions.conditions.every((c) => !!evaluate(c.leftValue, input[0])) ? 0 : 1;
      else if (type === "dataTable") {
        const table = db.tables[p.dataTableId.value];
        if (!table) throw new Error(`No existe la tabla ${p.dataTableId.value}`);
        const filters = (p.filters?.conditions ?? []).map((f) => {
          if (!(f.keyName in table.columns)) throw new Error(`Columna desconocida ${f.keyName}`);
          return [f.keyName, evaluate(f.keyValue, input[0])];
        });
        const match = (row) => filters.every(([k, val]) => row[k] === val);
        const values = () => Object.fromEntries(Object.entries(p.columns.value).map(([k, raw]) => {
          if (!(k in table.columns)) throw new Error(`Columna desconocida ${k}`);
          const val = evaluate(raw, input[0]);
          const expected = table.columns[k];
          if (val != null && typeof val !== expected) throw new Error(`Tipo incorrecto en ${p.dataTableId.value}.${k}: ${typeof val}`);
          return [k, val];
        }));
        let result = [];
        const insert = () => { const row = { id: ++db.seq, ...values() }; table.rows.push(row); return [row]; };
        const update = () => { const v = values(); return table.rows.filter(match).map((r) => Object.assign(r, v)); };
        if (p.operation === "get") result = table.rows.filter(match);
        else if (p.operation === "insert") result = insert();
        else if (p.operation === "update") result = update();
        else if (p.operation === "upsert") result = table.rows.some(match) ? update() : insert();
        else if (p.operation === "deleteRows") { if (!filters.length) throw new Error("Borrado sin filtro"); result = table.rows.filter(match); table.rows = table.rows.filter((r) => !match(r)); }
        items = result.map((r) => ({ json: structuredClone(r) }));
        if (!items.length && node.alwaysOutputData) items = [{ json: {} }];
        if (p.operation !== "get" && file) writeFileSync(file, JSON.stringify(db));
      } else if (type === "openAi") {
        const res = await openai({
          model: p.modelId.value,
          messages: p.responses.values.map((m) => ({ role: m.role, content: evaluate(m.content, input[0]) })),
          response_format: { type: "json_schema", json_schema: { name: p.options.textFormat.textOptions.name } },
        });
        items = [{ json: { output: [{ type: "message", content: [{ type: "output_text", text: JSON.parse(res.choices[0].message.content) }] }] } }];
      }
      else if (type === "respondToWebhook") response = JSON.parse(evaluate(p.responseBody, input[0]));
      outputs[node.name] = items;
      if (response !== undefined || !items.length) break;
      const next = wf.connections[node.name]?.main?.[output]?.[0]?.node;
      node = wf.nodes.find((n) => n.name === next);
    }
    return response ?? { ok: false, error: "El flujo terminó sin responder", status: 500 };
  }
  return { run, db };
}

/** Respuesta de IA simulada, claramente rotulada. */
export async function fakeOpenAI(request) {
  const input = JSON.parse(request.messages[1].content);
  const content = request.response_format.json_schema.name === "items"
    ? { items: Array.from({ length: input.cantidad }, (_, i) => ({ indicatorId: input.indicatorId, texto: `[SIMULADO] Ítem ${i + 1} sobre ${input.indicador}.`, escalaSugerida: "Likert de acuerdo", justificacion: "Texto del simulador local; no proviene de OpenAI." })) }
    : { tieneProblemas: / y /.test(input.item), problemas: / y /.test(input.item) ? [{ tipo: "doble", explicacion: "[SIMULADO] Parece preguntar dos cosas." }] : [], propuesta: / y /.test(input.item) ? input.item.split(" y ")[0] + "." : "" };
  return { choices: [{ message: { content: JSON.stringify(content) } }] };
}

export function serve(sim, { port, secret }) {
  const server = createServer(async (req, res) => {
    const send = (status, data) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(data)); };
    if (req.headers["x-webhook-secret"] !== secret) return send(403, { message: "Authorization data is wrong!" });
    let text = "";
    for await (const chunk of req) text += chunk;
    try {
      const out = await sim.run(req.url.replace("/webhook/", ""), JSON.parse(text));
      if (out) send(200, out);
      else send(404, { message: "Webhook no registrado" });
    } catch (e) {
      console.error(req.url, e.message);
      send(500, { message: "Error en el flujo" });
    }
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

if (process.argv[1]?.endsWith("n8n-sim.mjs")) {
  const secret = process.env.N8N_WEBHOOK_SECRET ?? "secreto-local";
  const port = Number(process.env.SIM_PORT ?? 5678);
  await serve(createSimulator({ file: ".n8n-sim.json" }), { port, secret });
  console.log(`Simulador de n8n en http://localhost:${port} (IA simulada)`);
}
