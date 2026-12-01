/* ===== Anticipa: predicción de demanda =====
   Estructura: 1) datos y LocalStorage  2) predicción  3) vistas  4) eventos */
const KEY = "anticipa_v2";
const CATS = ["Platos fuertes", "Entradas", "Postres", "Cocteles", "Cervezas", "Licores", "Bebidas sin alcohol", "Insumos de cocina", "Otros"];
const PER = { dia: "día", semana: "semana", mes: "mes" };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let idCounter=0; const uid = () => Date.now().toString(36) + "-" + (++idCounter).toString(36) + "-" + Math.random().toString(36).slice(2, 8); // solo para IDs, no para predecir
let charts = {};

/* ---------- 1. DATOS ---------- */
function demoData() {
  // Datos fijos (no aleatorios): 8 semanas de ventas diarias, del lunes 5 de octubre al domingo 29 de noviembre de 2026
  const factor = [0.5, 0.6, 0.7, 0.9, 1.5, 1.8, 1.3]; // lunes a domingo: el fin de semana se vende más
  const menu = [ // nombre, categoría, inventario, venta base diaria, perecedero
    ["Hamburguesa de la casa", "Platos fuertes", 220, 30, false],
    ["Mojito clásico", "Cocteles", 300, 40, false],
    ["Cerveza artesanal", "Cervezas", 500, 60, false],
    ["Brownie con helado", "Postres", 60, 15, true]
  ];
  const s = { products: [], sales: [], predictions: [], origin: "demo" };
  menu.forEach(([name, category, stock, base, perishable]) => {
    const id = uid();
    s.products.push({ id, name, category, stock, perishable, description: "Producto de demostración" });
    for (let i = 0; i < 56; i++) {
      const qty = Math.round(base * factor[i % 7] * (1 + Math.floor(i / 7) * 0.01) + ((i * 7) % 5) - 2);
      s.sales.push({ id: uid(), productId: id, period: "dia", date: addPeriod("2026-10-05", "dia", i), qty });
    }
  });
  return s;
}
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.products) return d; } catch (e) {}
  return demoData();
}
let state = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch(e) { alert("No se pudo guardar. Exporta tus ventas antes de cerrar; los cambios están solo en memoria."); } };
const prodName = id => (state.products.find(p => p.id === id) || { name: "(eliminado)" }).name;

/* ---------- 2. PREDICCIÓN ---------- */
// Suma las ventas del producto por fecha, para un tipo de periodo, ordenadas de antigua a reciente
function series(productId, period) {
  const map = {};
  state.sales.filter(s => s.productId === productId && s.period === period)
    .forEach(s => map[s.date] = (map[s.date] || 0) + s.qty);
  return Object.keys(map).sort().map(d => ({ date: d, qty: map[d] }));
}
// Avanza una fecha n periodos (día, semana o mes)
function addPeriod(iso, period, n) {
  const d = new Date(iso + "T00:00:00Z");
  if (period === "mes") { const day=d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth()+n); const end=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate(); d.setUTCDate(Math.min(day,end)); }
  else d.setUTCDate(d.getUTCDate() + n * (period === "semana" ? 7 : 1));
  return d.toISOString().slice(0, 10);
}
// Promedio móvil (últimos k) o histórico. Cada valor predicho se usa para predecir el siguiente.
function predict(values, n, method, k = 3) {
  const hist = [...values], out = [];
  for (let i = 0; i < n; i++) {
    const base = method === "historico" ? hist : hist.slice(-k);
    const avg = base.reduce((a, b) => a + b, 0) / base.length;
    out.push(avg); hist.push(avg);
  }
  return out;
}

// Cada día futuro se predice con el promedio de los últimos 4 mismos días de la semana (ej. los últimos 4 viernes)
function predictWeekday(hist, n) {
  const all = hist.reduce((a, h) => a + h.qty, 0) / hist.length;
  const out = [];
  for (let i = 1; i <= n; i++) {
    const wd = new Date(addPeriod(hist[hist.length - 1].date, "dia", i) + "T00:00:00Z").getUTCDay();
    const same = hist.filter(h => new Date(h.date + "T00:00:00Z").getUTCDay() === wd).slice(-4);
    out.push(same.length ? same.reduce((a, h) => a + h.qty, 0) / same.length : all);
  }
  return out;
}
// Margen de seguridad: 5 % si el producto es perecedero (evita merma), 10 % si no
const margin = p => (p.perishable ? 0.05 : 0.1);
// Estimación de los próximos 7 días para las alertas del panel (necesita 14 días de datos)
function weekForecast(p) {
  const h = series(p.id, "dia");
  return h.length < 14 ? null : Math.round(predictWeekday(h, 7).reduce((a, b) => a + b, 0));
}

/* ---------- 3. VISTAS ---------- */
function fillSelects() {
  $("p-cat").innerHTML = CATS.map(c => `<option>${c}</option>`).join("");
  const opts = state.products.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join("");
  ["s-prod", "d-prod"].forEach(id => { const v = $(id).value; $(id).innerHTML = opts; if (v) $(id).value = v; });
  $("s-filter").innerHTML = `<option value="">Todos</option>` + opts;
}
// Gráficos locales sin librerías ni conexión; etiquetas y tabla complementan el gráfico.
function drawChart(id, config) {
  const canvas=$(id), ctx=canvas.getContext("2d"), W=900,H=320; canvas.width=W; canvas.height=H;
  canvas.setAttribute("role","img"); canvas.setAttribute("aria-label",config.data.datasets.map(d=>d.label).join(" / "));
  const labels=config.data.labels, sets=config.data.datasets, all=sets.flatMap(d=>d.data).filter(v=>v!==null && Number.isFinite(v));
  const max=all.reduce((m,v)=>Math.max(m,v),1), L=62,R=20,T=30,B=65, w=W-L-R,h=H-T-B;
  ctx.font="15px system-ui"; ctx.textAlign="right"; ctx.fillStyle="#52666a";
  for(let i=0;i<=4;i++){const y=T+h*(1-i/4);ctx.strokeStyle="#d8ded8";ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(W-R,y);ctx.stroke();ctx.fillText((max*i/4).toFixed(0),L-8,y+5);}
  const x=i=>L+w*(labels.length<=1?.5:i/(labels.length-1)); const y=v=>T+h*(1-v/max);
  sets.forEach((d,j)=>{ctx.strokeStyle=d.borderColor||"#1F6F5C";ctx.fillStyle=d.backgroundColor||ctx.strokeStyle;ctx.lineWidth=3;ctx.setLineDash(d.borderDash||[]); if(config.type==="bar"){const bw=Math.min(55,w/Math.max(1,labels.length)*.5);d.data.forEach((v,i)=>{if(v!==null)ctx.fillRect(Math.max(L,x(i)-bw/2),y(v),bw,T+h-y(v));});}else{ctx.beginPath();let open=false;d.data.forEach((v,i)=>{if(v===null){open=false;return;}if(!open){ctx.moveTo(x(i),y(v));open=true;}else ctx.lineTo(x(i),y(v));});ctx.stroke();}ctx.setLineDash([]);});
  ctx.fillStyle="#52666a";ctx.textAlign="center";const step=Math.max(1,Math.ceil(labels.length/5));labels.forEach((v,i)=>{if(i%step===0||i===labels.length-1)ctx.fillText(String(v).slice(0,17),Math.max(L+15,Math.min(W-R-45,x(i))),H-42);});
  ctx.textAlign="left";sets.forEach((d,i)=>{ctx.fillStyle=d.borderColor||d.backgroundColor||"#1F6F5C";ctx.fillText(d.label,L+i*270,H-10);});
}
function renderDashboard() {
  $("data-origin").textContent=state.origin === "demo" ? "Datos de demostración (pueden incluir cambios manuales)." : state.origin === "mixed" ? "Datos importados; pueden coexistir con datos demo." : "Origen histórico no verificado.";
  const ranks=state.products.map(p=>({name:p.name,n:series(p.id,"dia").reduce((a,b)=>a+b.qty,0)})).filter(p=>p.n>0).sort((a,b)=>b.n-a.n);
  $("insights").textContent=ranks.length?`Ventas diarias acumuladas (no incluye series semanales/mensuales): mayor volumen ${ranks[0].name} (${ranks[0].n} u.); menor volumen ${ranks.at(-1).name} (${ranks.at(-1).n} u.).` : "No hay ventas diarias para comparar productos.";
  $("k-prod").textContent = state.products.length;
  $("k-units").textContent = state.sales.filter(s=>s.period==="dia").reduce((a, s) => a + s.qty, 0);
  $("k-sales").textContent = state.sales.length;
  $("k-pred").textContent = state.predictions.length;
  drawChart("ch-dash", { type: "bar",
    data: { labels: state.products.map(p => p.name),
      datasets: [{ label: "Unidades", backgroundColor: "#1F6F5C", borderRadius: 6,
        data: state.products.map(p => state.sales.filter(s => s.productId === p.id && s.period === "dia").reduce((a, s) => a + s.qty, 0)) }] },
    options: { maintainAspectRatio: false, plugins: { legend: { display: false } } } });
  $("pred-list").innerHTML = state.predictions.length
    ? `<table><tr><th>Producto</th><th>Horizonte</th><th>Estimado</th></tr>` + state.predictions.slice(0, 6).map(p =>
      `<tr><td>${esc(prodName(p.productId))}</td><td>${p.n} ${PER[p.period]}(s)</td><td><b>${p.total}</b> u.</td></tr>`).join("") + `</table>`
    : `<p class="empty">Aún no hay predicciones. Ve a Predicción y calcula la primera.</p>`;
}
function renderProducts() {
  $("t-prod").innerHTML = state.products.length
    ? `<tr><th>Producto</th><th>Categoría</th><th>Stock</th><th></th></tr>` + state.products.map(p =>
      `<tr><td>${esc(p.name)}<br><small>${esc(p.description || "")}</small></td><td>${p.category}</td><td>${p.stock}${p.perishable ? "<br><small>perecedero</small>" : ""}</td>
       <td><button data-edit="${p.id}">Editar</button><button class="del" data-del="${p.id}">Eliminar</button></td></tr>`).join("")
    : `<tr><td class="empty">Agrega tu primer producto con el formulario.</td></tr>`;
}
function renderSales() {
  const f = $("s-filter").value;
  const rows = state.sales.filter(s => !f || s.productId === f).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 100);
  $("t-sale").innerHTML = rows.length
    ? `<tr><th>Fecha</th><th>Producto</th><th>Periodo</th><th>Unidades</th><th></th></tr>` + rows.map(s =>
      `<tr><td>${s.date}</td><td>${esc(prodName(s.productId))}</td><td>${PER[s.period]}</td><td>${s.qty}</td><td><button class="del" data-delsale="${s.id}">Eliminar</button></td></tr>`).join("")
    : `<tr><td class="empty">Sin ventas registradas.</td></tr>`;
}
function renderAlerts() {
  const rows = state.products.map(p => ({ p, need: weekForecast(p) })).filter(r => r.need !== null);
  $("alerts").innerHTML = rows.length ? rows.map(({ p, need }) =>
    p.stock < need ? `<div class="alert bad"><b>${esc(p.name)}</b>: inventario ${p.stock}, demanda estimada ${need} en 7 días desde ${addPeriod(series(p.id,"dia").at(-1).date,"dia",1)}. Faltan ${need - p.stock}.</div>`
    : `<div class="alert good"><b>${esc(p.name)}</b>: inventario ${p.stock} cubre la demanda estimada (${need}) desde ${addPeriod(series(p.id,"dia").at(-1).date,"dia",1)}.</div>`).join("")
    : `<p class="empty">Registra al menos 14 días de ventas diarias de un producto para ver alertas.</p>`;
}
const renderAll = () => { $("result").hidden=true; fillSelects(); renderDashboard(); renderProducts(); renderSales(); renderAlerts(); };
function say(id, text, ok) { $(id).textContent = text; $(id).className = "msg" + (ok ? " ok" : ""); }

/* ---------- 4. EVENTOS ---------- */
// Navegación por hash (#dashboard, #productos, ...)
function route() {
  const v = ["dashboard","productos","ventas","prediccion","aprende"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "dashboard";
  document.querySelectorAll(".view").forEach(s => s.classList.toggle("on", s.id === v));
  document.querySelectorAll(".side a").forEach(a => a.classList.toggle("on", a.dataset.view === v));
  if (v === "dashboard") renderDashboard();
}
window.addEventListener("hashchange", route);

// Productos: crear / editar
$("f-prod").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("p-name").value.trim(), stock = Number($("p-stock").value), id = $("p-id").value;
  if (name.length < 2) return say("m-prod", "El nombre debe tener al menos 2 caracteres.");
  if (!Number.isInteger(stock) || stock < 0) return say("m-prod", "El inventario debe ser un entero de 0 o más.");
  if (state.products.some(p => p.id !== id && p.name.toLowerCase() === name.toLowerCase())) return say("m-prod", "Ya existe un producto con ese nombre.");
  const data = { name, category: $("p-cat").value, stock, perishable: $("p-per").checked, description: $("p-desc").value.trim() };
  if (id) Object.assign(state.products.find(p => p.id === id), data);
  else state.products.push({ id: uid(), ...data });
  save(); resetProdForm(); renderAll(); say("m-prod", "Producto guardado.", true);
});
function resetProdForm() {
  $("f-prod").reset(); $("p-id").value = ""; $("f-prod-title").textContent = "Nuevo producto"; $("p-cancel").hidden = true;
}
$("p-cancel").onclick = () => { resetProdForm(); say("m-prod", ""); };
$("t-prod").addEventListener("click", e => {
  const ed = e.target.dataset.edit, del = e.target.dataset.del;
  if (ed) {
    const p = state.products.find(x => x.id === ed);
    $("p-id").value = p.id; $("p-name").value = p.name; $("p-cat").value = p.category; $("p-stock").value = p.stock; $("p-per").checked = !!p.perishable; $("p-desc").value = p.description || "";
    $("f-prod-title").textContent = "Editar producto"; $("p-cancel").hidden = false;
  }
  if (del && confirm("¿Eliminar el producto y todas sus ventas?")) {
    state.products = state.products.filter(p => p.id !== del);
    state.sales = state.sales.filter(s => s.productId !== del);
    state.predictions = state.predictions.filter(p => p.productId !== del);
    save(); renderAll();
  }
});

// Ventas
$("f-sale").addEventListener("submit", e => {
  e.preventDefault();
  const productId = $("s-prod").value, date = $("s-date").value, qty = Number($("s-qty").value);
  if (!productId) return say("m-sale", "Primero registra un producto.");
  if (!date) return say("m-sale", "Elige una fecha.");
  if (!Number.isInteger(qty) || qty < 0 || $("s-qty").value === "") return say("m-sale", "Las unidades deben ser un entero de 0 o más.");
  state.sales.push({ id: uid(), productId, date, qty, period: $("s-per").value });
  save(); renderAll(); $("s-qty").value = ""; say("m-sale", "Venta agregada.", true);
});
$("s-filter").onchange = renderSales;
$("t-sale").addEventListener("click", e => {
  if (e.target.dataset.delsale) { state.sales = state.sales.filter(s => s.id !== e.target.dataset.delsale); save(); renderAll(); }
});

// CSV: importación atómica y exportación del historial completo.
function parseCSV(raw) {
  raw = raw.replace(/^\uFEFF/, "");
  const first = raw.split(/\r?\n/, 1)[0];
  const sep = first.includes(";") ? ";" : ",";
  const rows = []; let row = [], cell = "", quoted = false, closed = false;
  function endCell() { row.push(cell); cell = ""; closed = false; }
  function endRow() { endCell(); if (row.some(v => v.trim())) rows.push(row); row = []; }
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (quoted) {
      if (c === '"' && raw[i+1] === '"') { cell += '"'; i++; }
      else if (c === '"') { quoted = false; closed = true; }
      else cell += c;
    } else if (c === sep) endCell();
    else if (c === "\r" || c === "\n") { if (c === "\r" && raw[i+1] === "\n") i++; endRow(); }
    else if (closed) throw new Error("Texto inesperado después de comillas.");
    else if (c === '"') { if (cell) throw new Error("Comillas inválidas."); quoted = true; }
    else cell += c;
  }
  if (quoted) throw new Error("Hay comillas sin cerrar.");
  endRow(); return rows;
}
const csvNorm = s => s.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
function importCSV(raw, preview = false) {
  const rows = parseCSV(raw);
  if (!rows.length) throw new Error("El archivo está vacío.");
  const head = rows.shift().map(csvNorm), required = ["producto", "fecha", "periodo", "unidades"];
  if (head.length !== 4 || !required.every(k => head.includes(k))) throw new Error("Encabezados requeridos: producto,fecha,periodo,unidades.");
  if (!rows.length) throw new Error("No hay ventas para importar.");
  const pending = [], key = s => JSON.stringify([s.productId,s.date,s.period,s.qty]);
  const seen = new Set(state.sales.map(key)); let skipped = 0;
  rows.forEach((r,i) => {
    const fail = msg => { throw new Error(`Registro ${i+2}: ${msg}`); };
    if (r.length !== 4) fail("se requieren cuatro columnas.");
    const get = k => r[head.indexOf(k)].trim();
    const p = state.products.find(p => p.name.trim().toLowerCase() === get("producto").toLowerCase());
    if (!p) fail(`producto no registrado: ${get("producto")}.`);
    const date = get("fecha"), d = new Date(date + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(d.getTime()) || d.toISOString().slice(0,10) !== date) fail("fecha inválida (AAAA-MM-DD).");
    const period = csvNorm(get("periodo")), q = get("unidades"), qty = Number(q);
    if (!Object.hasOwn(PER, period)) fail("periodo inválido.");
    if (!/^\d+$/.test(q) || !Number.isSafeInteger(qty) || qty < 0) fail("unidades debe ser un entero no negativo.");
    const sale = {id: uid(), productId: p.id, date, period, qty};
    if (seen.has(key(sale))) skipped++; else { seen.add(key(sale)); pending.push(sale); }
  });
  if (preview) return {added:pending.length,skipped,sample:pending.slice(0,5)};
  const next = {...state, origin:"mixed", sales: [...state.sales, ...pending]};
  localStorage.setItem(KEY, JSON.stringify(next)); state = next;
  return {added: pending.length, skipped};
}
function downloadCSV(name, rows) {
  const body = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", body], {type:"text/csv;charset=utf-8"}));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const csvHeader = ["producto","fecha","periodo","unidades"];
$("csv-template").onclick = () => downloadCSV("plantilla_ventas.csv", [csvHeader]);
$("csv-export").onclick = () => downloadCSV("ventas_anticipa.csv", [csvHeader, ...state.sales.map(s => [prodName(s.productId),s.date,s.period,s.qty])]);
$("csv-import").onclick = async () => {
  const f = $("csv-file").files[0];
  if (!f) return say("m-csv", "Selecciona un archivo CSV.");
  const btn = $("csv-import"); btn.disabled = true;
  try { if(f.size>4*1024*1024) throw new Error("Archivo mayor a 4 MB; divide los datos o usa una base de datos externa."); const result = importCSV(await f.text()); renderAll(); $("csv-file").value = ""; $("csv-detail").innerHTML=""; say("m-csv", `Importadas: ${result.added}. Duplicados exactos omitidos: ${result.skipped}.`, true); }
  catch(e) { say("m-csv", e.message); } finally { btn.disabled = false; }
};

// Predicción
$("f-pred").addEventListener("submit", e => {
  e.preventDefault();
  const productId = $("d-prod").value, period = $("d-per").value, n = Number($("d-n").value);
  let method = $("d-method").value;
  $("result").hidden = true;
  if (!productId) return say("m-pred", "Registra un producto primero.");
  if (!Number.isInteger(n) || n < 1 || n > 30) return say("m-pred", "Los periodos a predecir deben ser entre 1 y 30.");
  if (method === "diasemana" && period !== "dia") return say("m-pred", "El método por día de la semana solo funciona con datos diarios.");
  const hist = series(productId, period);
  const minRec = method === "diasemana" ? 14 : method === "auto" ? 10 : 3;
  if (hist.length < minRec) return say("m-pred", `Se necesitan al menos ${minRec} registros de este producto con periodo de ${PER[period]}. Tiene ${hist.length}.`);
  say("m-pred", "");
  const evaluation = evaluateModels(hist, period, n);
  if (method === "auto") { if (!evaluation.length) return say("m-pred", "No hay suficientes periodos consecutivos para comparar modelos. Elige un método manual o completa el historial."); method=evaluation[0].method; }
  const values = hist.map(h => h.qty), forecast = modelForecast(hist,n,method,period);
  const total = Math.round(forecast.reduce((a, b) => a + b, 0));
  const prod = state.products.find(p => p.id === productId);
  const m = margin(prod), reco = Math.ceil(forecast.reduce((a,b)=>a+b,0) * (1 + m)); // demanda estimada + margen de seguridad

  $("r-total").textContent = total;
  $("r-unit").textContent = `unidades en ${n} ${PER[period]}(s) desde ${addPeriod(hist.at(-1).date,period,1)} · ${prod.name}`;
  const gap = total - prod.stock;
  $("r-reco").innerHTML =
    `<p>Inventario sugerido: <b>${reco} unidades</b> (demanda + ${Math.round(m * 100)} % de seguridad${prod.perishable ? ", producto perecedero" : ""}). Inventario actual: <b>${prod.stock}</b>.</p>` +
    (gap > 0 ? `<div class="alert bad">Advertencia: el inventario actual es menor que la demanda estimada. Faltan al menos ${gap} unidades.</div>`
      : prod.stock < reco ? `<div class="alert warn">Alcanza para la demanda estimada, pero queda sin margen de seguridad (faltan ${reco - prod.stock} u.).</div>`
      : prod.stock > reco * 1.5 ? `<div class="alert warn">Posible exceso: tienes más de 1,5 veces lo sugerido.</div>`
      : `<div class="alert good">Inventario adecuado para la demanda estimada.</div>`);
  const k = Math.min(3, values.length);
  $("r-how").textContent = method === "diasemana"
    ? `Cada día futuro se calculó con el promedio de hasta los últimos 4 mismos días de la semana (por ejemplo, los últimos 4 viernes), porque en restaurantes y bares las ventas cambian mucho entre semana y fin de semana. Si falta ese día, se usa el promedio histórico. El total de los ${n} día(s) es ${total}.`
    : method === "movil"
    ? `Se promediaron las últimas ${k} ventas (${values.slice(-k).join(", ")}) y eso dio ${forecast[0].toFixed(1)} para el primer periodo. Ese valor se agregó a la serie para calcular el siguiente, y así hasta ${n} periodo(s). El total es la suma de los valores predichos (${total}). Este método sigue el nivel reciente, pero no proyecta tendencias de crecimiento.`
    : `Se promediaron las ${values.length} ventas históricas (${forecast[0].toFixed(1)} por ${PER[period]}) y se multiplicó por ${n} periodo(s). El total estimado es ${total}. Es el método más simple: trata todos los periodos pasados con el mismo peso.`;

  if(method === "lineal") {const fit=linearFit(hist,period); $("r-how").textContent=`Regresión lineal ajustada a ${hist.length} observaciones: y = ${fit.a.toFixed(2)} + (${fit.b.toFixed(2)}) × x. x cuenta periodos desde ${hist[0].date}. Primer pronóstico: ${forecast[0].toFixed(1)} unidades. No se permiten valores negativos.`;}
  if ($("d-method").value === "auto") $("r-how").textContent=`Selección automática: ${MODEL_NAMES[method]} obtuvo el menor MAE de los modelos evaluados. `+$("r-how").textContent;
  renderLab(evaluation,method,hist,period,forecast,prod);
  // Gráfica: histórico (verde) + predicción (ámbar punteada) unida al último dato real
  const labels = hist.map(h => h.date);
  for (let i = 1; i <= n; i++) labels.push(addPeriod(hist[hist.length - 1].date, period, i));
  const pad = new Array(hist.length - 1).fill(null);
  drawChart("ch-pred", { type: "line",
    data: { labels, datasets: [
      { label: "Ventas históricas", data: values, borderColor: "#1F6F5C", backgroundColor: "#1F6F5C", tension: .25 },
      { label: "Demanda predicha", data: [...pad, values[values.length - 1], ...forecast.map(f => +f.toFixed(1))], borderColor: "#E0A526", backgroundColor: "#E0A526", borderDash: [6, 5], tension: .25 }] },
    options: { maintainAspectRatio: false, interaction: { mode: "index", intersect: false } } });
  $("result").hidden = false;

  // Guardar en el historial de predicciones (máximo 20)
  state.predictions.unshift({ productId, period, n, method, total, at: new Date().toISOString() });
  state.predictions = state.predictions.slice(0, 20);
  save(); renderDashboard();
});

$("csv-preview").onclick=async()=>{const f=$("csv-file").files[0]; $("csv-detail").innerHTML=""; try{if(!f)throw new Error("Selecciona un CSV.");if(f.size>4*1024*1024)throw new Error("Archivo mayor a 4 MB.");const r=importCSV(await f.text(),true);$("csv-detail").innerHTML=`<p>Vista previa: ${r.added} nuevos, ${r.skipped} duplicados exactos. No se han guardado datos.</p><table><tr><th>Producto</th><th>Fecha</th><th>Periodo</th><th>Unidades</th></tr>${r.sample.map(v=>`<tr><td>${esc(prodName(v.productId))}</td><td>${v.date}</td><td>${v.period}</td><td>${v.qty}</td></tr>`).join("")}</table>`;say("m-csv","Validación correcta.",true);}catch(e){say("m-csv",e.message);}};
$("csv-file").onchange=()=>{$("csv-detail").innerHTML="";say("m-csv","");};
$("btn-reset").onclick = () => {
  if (confirm("Se borrarán tus datos y se cargarán los de demostración. ¿Continuar?")) { state = demoData(); save(); renderAll(); }
};

// Inicio
$("s-date").value = new Date().toISOString().slice(0, 10);
renderAll(); route();
