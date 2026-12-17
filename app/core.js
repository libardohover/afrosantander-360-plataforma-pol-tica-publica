/* AFROSANTANDER 360° — núcleo del prototipo (estado, RBAC, datos demo, gráficos, mapa) */
"use strict";
/* localStorage puede no existir o fallar en un marco aislado: usar memoria como respaldo */
(() => { let ok = false; try { localStorage.setItem("__t", "1"); localStorage.removeItem("__t"); ok = true; } catch (e) {}
  if (!ok) { const m = {}; window.__mem = {getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, clear: () => { for (const k in m) delete m[k]; }}; } })();
const LS = window.__mem || {getItem: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, setItem: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, removeItem: k => { try { localStorage.removeItem(k); } catch (e) {} }, clear: () => { try { localStorage.clear(); } catch (e) {} }};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = (n, d = 0) => n == null || isNaN(n) ? "—" : Number(n).toLocaleString("es-CO", {maximumFractionDigits: d, minimumFractionDigits: d});
const money = n => n == null ? "—" : "$" + fmt(n / 1e6, 0) + " M";
const pct = (n, d = 1) => n == null || isNaN(n) ? "—" : fmt(n * 100, d) + " %";
const AÑOS = Array.from({length: 11}, (_, i) => 2026 + i);
const HOY = "2026-12-17";
const VIGENCIA = 2026;

/* ---------- Generador pseudoaleatorio con semilla (datos demo reproducibles) ---------- */
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/* ---------- Roles y permisos (RBAC + territorio) ---------- */
const MODULOS = [
 ["m01","Panel ejecutivo"],["m02","Caracterización"],["m03","Organizaciones"],["m04","Diagnóstico"],
 ["m05","Formulación"],["m06","Líneas estratégicas"],["m07","Plan de acción"],["m08","Banco de proyectos"],
 ["m09","Gestión financiera"],["m10","Indicadores"],["m11","Participación"],["m12","Observatorio"],
 ["m13","AFROIA"],["m14","Documental"],["m15","Transparencia"],["m16","Administración"],["m17","Normograma"]];
// 0 sin acceso · 1 lectura (agregada) · 2 edición · 3 administración
const ROLES = {
 superadmin:   {n:"Superadministrador",           p:"33333333333333333"},
 admindep:     {n:"Administrador departamental",  p:"33333333333333323"},
 gobernador:   {n:"Gobernador o directivo",       p:"10111111111111101"},
 secretario:   {n:"Secretario de despacho",       p:"10121222212112101"},
 enlace:       {n:"Enlace municipal",             p:"12210112221212101"},
 planeador:    {n:"Planeador",                    p:"11122222222212101"},
 analista:     {n:"Analista",                     p:"11011111121211101"},
 comunitario:  {n:"Representante comunitario",    p:"00212111121211101"},
 veedor:       {n:"Veedor ciudadano",             p:"00100111101111101"},
 ciudadano:    {n:"Ciudadano",                    p:"00000100001110101"},
 auditor:      {n:"Auditor",                      p:"11111111111111111"}
};
const perm = (rol, mod) => +ROLES[rol].p[MODULOS.findIndex(m => m[0] === mod)];

const S = {
  rol: LS.getItem("as_rol") || "planeador",
  municipioEnlace: LS.getItem("as_mun") || "68081",
  modo: "demo",            // demo | oficial
  semaforo: JSON.parse(LS.getItem("as_sem") || '{"verde":0.9,"amarillo":0.7}'),
  k: 10,                   // umbral de anonimización (celdas pequeñas)
  auditoria: JSON.parse(LS.getItem("as_audit") || "[]"),
  importados: JSON.parse(LS.getItem("as_imp") || "[]"),
  geo: null                // GeoJSON MGN cargado por el usuario
};
function audit(accion, detalle = "") {
  S.auditoria.unshift({t: new Date().toISOString(), rol: ROLES[S.rol].n, accion, detalle});
  S.auditoria = S.auditoria.slice(0, 400);
  LS.setItem("as_audit", JSON.stringify(S.auditoria));
}
const MUN = window.MUNICIPIOS;
const munBy = Object.fromEntries(MUN.map(m => [m.cod, m]));
const PROVINCIAS = [...new Set(MUN.map(m => m.prov))].sort();
/* Alcance territorial: el enlace municipal solo ve y edita su municipio */
const enAlcance = cod => S.rol !== "enlace" || cod === S.municipioEnlace;

/* ---------- Datos de DEMOSTRACIÓN (sintéticos) ----------
 * Ninguna cifra de este bloque es oficial. Sirven para probar flujos y visualizaciones.
 * En modo "oficial" estos campos aparecen vacíos hasta que se importan datos validados. */
const DEMO = (() => {
  const r = rng(20262036);
  const pick = a => a[Math.floor(r() * a.length)];
  const capas = {};
  MUN.forEach(m => {
    const grande = ["68081","68001","68575","68307","68276","68547","68655","68190","68573"].includes(m.cod);
    capas[m.cod] = {
      pobNARP: Math.round((grande ? 1500 : 20) + r() * (grande ? 9000 : 600)),
      nbi: +(8 + r() * 40).toFixed(1), ipm: +(10 + r() * 45).toFixed(1),
      educ: +(55 + r() * 40).toFixed(1), salud: +(75 + r() * 24).toFixed(1),
      empleo: +(35 + r() * 35).toFixed(1), vivienda: +(40 + r() * 55).toFixed(1),
      orgs: Math.round(r() * (grande ? 14 : 3)), consejos: r() < 0.08 ? 1 : 0,
      cultura: Math.round(r() * 3), riesgo: +(r() * 100).toFixed(0),
      oferta: Math.round(r() * 12), discrim: Math.round(r() * (grande ? 30 : 4)),
      brecha: +(r() * 30).toFixed(1)
    };
  });
  // Indicadores: 2 por línea (producto + resultado); algunos con sentido "reducir"
  const inds = [];
  LINEAS.forEach(L => {
    const reduce = [2,5,7,8].includes(L.n);
    const base = reduce ? +(20 + r() * 20).toFixed(1) : +(10 + r() * 30).toFixed(1);
    const meta = reduce ? +(base * (0.4 + r() * 0.2)).toFixed(1) : +(base + 20 + r() * 30).toFixed(1);
    const serieR = {2024: base};
    [2025, 2026].forEach(y => { serieR[y] = +(base + (meta - base) * (y - 2024) / 12 * (0.35 + r() * 0.95)).toFixed(1); });
    if (L.n === 11) delete serieR[2026];               // muestra el caso "gris"
    inds.push({cod:`R${String(L.n).padStart(2,"0")}.1`, linea:L.n, tipo:"Resultado",
      nombre: ["Tasa de graduación de educación media de jóvenes NARP","Brecha en afiliación efectiva al SGSSS","Tasa de ocupación de la población NARP","Personas NARP que participan en procesos culturales","Hogares NARP con déficit habitacional","Organizaciones NARP fortalecidas que inciden en instancias","Casos de discriminación racial sin respuesta institucional","Brecha de ingresos de mujeres afrodescendientes","Jóvenes NARP con proyecto de vida acompañado","Iniciativas comunitarias de adaptación climática","Hogares NARP con conectividad","Indicadores con desagregación étnica disponibles"][L.n-1],
      unidad: "%", sentido: reduce ? "reducir" : "aumentar", base, anioBase: 2024, meta2036: meta, serie: serieR,
      metaAnual: Object.fromEntries([2025, ...AÑOS].map(y => [y, +(base + (meta - base) * (y - 2024) / 12).toFixed(1)])),
      frecuencia: "Anual", fuente: "DEMO — sin fuente oficial", responsable: L.resp, desag: "Municipal; sexo; edad; zona",
      formula: reduce ? "(Casos/población con la condición) × 100; cumplimiento = (LB − valor)/(LB − meta)" : "(Numerador/Denominador) × 100; cumplimiento = (valor − LB)/(meta − LB)",
      numerador: "Personas/hogares NARP con la condición", denominador: "Total personas/hogares NARP de referencia", verificacion: "Reporte sectorial + soporte", calidad: pick(["Media","Baja","Media"]) });
    const metaP = 10 + Math.round(r() * 40);
    inds.push({cod:`P${String(L.n).padStart(2,"0")}.1`, linea:L.n, tipo:"Producto",
      nombre: `Beneficiarios atendidos — ${L.sub[0]}`, unidad: "personas", sentido: "aumentar", base: 0, anioBase: 2025,
      meta2036: metaP * 100, serie: {2026: Math.round(metaP * 100 / 11 * (0.4 + r() * 0.9))},
      metaAnual: Object.fromEntries(AÑOS.map((y, i) => [y, Math.round(metaP * 100 * (i + 1) / 11)])),
      frecuencia: "Semestral", fuente: "DEMO — registro administrativo simulado", responsable: L.resp, desag: "Municipal; sexo; edad",
      formula: "Suma de beneficiarios únicos (deduplicados por ID seudonimizado)", numerador: "Beneficiarios únicos", denominador: "N/A",
      verificacion: "Listados de asistencia, actas", calidad: pick(["Alta","Media"]) });
  });
  // Proyectos y financiación (aportes únicos con id → evita doble conteo de cofinanciación)
  const fuentes = ["Recursos propios departamentales","Recursos municipales","Presupuesto General de la Nación","Sistema General de Regalías","Sistema General de Participaciones","Cooperación internacional","Sector privado"];
  const estadosMGA = ["Idea","Perfil en formulación","Formulado MGA","Viabilizado","Registrado BPIN","En ejecución","Terminado"];
  const muns = MUN.map(m => m.cod);
  const proyectos = [], aportes = [];
  for (let i = 1; i <= 26; i++) {
    const L = LINEAS[(i - 1) % 12];
    const cod = pick(["68081","68575","68001","68655","68190","68573","68307","68276","68547", pick(muns)]);
    const est = pick(estadosMGA); const total = Math.round((150 + r() * 2400)) * 1e6;
    const p = {id:`PRY-${String(i).padStart(3,"0")}`, nombre:`${L.sub[i % L.sub.length]} en ${munBy[cod].nom}`, linea:L.n, municipio:cod, estado:est,
      bpin: ["Registrado BPIN","En ejecución","Terminado"].includes(est) ? `2026${String(68000000 + i * 137).slice(0,8)}` : "",
      enfoqueMujer: L.n === 8 || r() < 0.2, beneficiarios: Math.round(50 + r() * 1500), avanceFisico: est === "Terminado" ? 1 : est === "En ejecución" ? +(r() * 0.9).toFixed(2) : 0,
      inicio: 2026 + Math.floor(r() * 3), fin: 2028 + Math.floor(r() * 7), total};
    proyectos.push(p);
    let resto = total; const nf = 1 + Math.floor(r() * 3);
    for (let k = 0; k < nf; k++) {
      const v = k === nf - 1 ? resto : Math.round(resto * (0.3 + r() * 0.4) / 1e6) * 1e6; resto -= v;
      const etapa = ["En ejecución","Terminado"].includes(est) ? "Aprobado" : ["Viabilizado","Registrado BPIN"].includes(est) ? "Gestionado" : "Proyectado";
      const ap = {id:`AP-${i}-${k}`, proyecto:p.id, fuente:fuentes[k === 0 ? 0 : Math.floor(r() * fuentes.length)], valor:v, etapa, anio: p.inicio};
      if (etapa === "Aprobado") { ap.inicial = v; ap.definitiva = Math.round(v * (0.9 + r() * 0.2)); ap.compromisos = Math.round(ap.definitiva * (0.5 + r() * 0.5)); ap.obligaciones = Math.round(ap.compromisos * (0.5 + r() * 0.5)); ap.pagos = Math.round(ap.obligaciones * (0.6 + r() * 0.4)); }
      aportes.push(ap);
    }
  }
  // Registro duplicado deliberado: la misma cofinanciación reportada por dos dependencias
  const dup = aportes.find(a => a.etapa === "Aprobado" && a.fuente !== fuentes[0]);
  if (dup) aportes.push({...dup, reportadoPor: "Alcaldía (reporte duplicado)", duplicadoDe: dup.id});
  // Organizaciones
  const tipos = ["Organización de base","Consejo comunitario","Asociación","Fundación","Corporación","Red de mujeres afrodescendientes","Organización juvenil","Colectivo cultural","Asociación productiva","Org. de personas con discapacidad","Org. de personas cuidadoras"];
  const orgs = Array.from({length: 34}, (_, i) => {
    const cod = pick(["68081","68081","68575","68001","68655","68190","68307","68276", pick(muns)]);
    const t = tipos[i % tipos.length];
    return {id:`ORG-${String(i+1).padStart(3,"0")}`, nombre:`${t} demo ${i+1}`, tipo:t, municipio:cod,
      registroInterno: true, reconocimientoOficial: "No verificado", // nunca se presume
      estado: pick(["Activa","Activa","En actualización","Documentación incompleta"]), anios: 1 + Math.floor(r() * 25),
      poblacion: Math.round(10 + r() * 400), capacidades: pick(["Básicas","Intermedias","Avanzadas"]),
      necesidades: pick(["Formulación de proyectos","Gestión contable","Liderazgo","Comunicaciones","Personería jurídica"]),
      espacios: pick(["Comisión Consultiva","Mesa municipal","Ninguno","Subcomisión temática"])};
  });
  // Plan de acción
  const acts = []; let id = 1;
  LINEAS.forEach(L => {
    for (let k = 0; k < 2; k++) {
      const ini = 2026 + Math.floor(r() * 3) + k * 2, dur = 2 + Math.floor(r() * 5);
      const prog = ini <= VIGENCIA ? Math.min(1, (VIGENCIA - ini + 1) / dur) : 0;
      const real = prog ? +(prog * (0.5 + r() * 0.7)).toFixed(2) : 0;
      acts.push({id:`A${id}`, linea:L.n, nombre:`${L.sub[k]}: ${["implementación","fortalecimiento","ampliación de cobertura"][k % 3]}`, inicio:ini, fin:Math.min(2036, ini + dur - 1),
        responsable:L.resp, programado:+prog.toFixed(2), real:Math.min(1, real), dep: k === 1 ? `A${id - 1}` : "", perspectiva: pick(["Estratégica","Institucional","Territorial","Financiera","Social","Comunitaria"]), reprog: []});
      id++;
    }
  });
  const problemas = ["Baja permanencia escolar","Barreras de acceso a salud","Desempleo juvenil","Pérdida de saberes ancestrales","Déficit de vivienda","Débil incidencia organizativa","Discriminación racial","Violencias contra mujeres afro"].map((n, i) => ({n,
    c: {magnitud:1+Math.floor(r()*5), gravedad:1+Math.floor(r()*5), urgencia:1+Math.floor(r()*5), poblacion:1+Math.floor(r()*5), vulnerabilidad:1+Math.floor(r()*5), equidad:1+Math.floor(r()*5), vtecnica:1+Math.floor(r()*5), vfinanciera:1+Math.floor(r()*5), comunitaria:1+Math.floor(r()*5)}}));
  return {capas, inds, proyectos, aportes, orgs, acts, problemas, fuentes, estadosMGA, tipos};
})();

const D = () => S.modo === "demo" ? DEMO : {capas:{}, inds:DEMO.inds.map(i => ({...i, serie:{}, base:null, fuente:"Pendiente de carga oficial"})), proyectos:[], aportes:[], orgs:[], acts:[], problemas:DEMO.problemas, fuentes:DEMO.fuentes, estadosMGA:DEMO.estadosMGA, tipos:DEMO.tipos};

/* ---------- Cumplimiento según el sentido del indicador ---------- */
function cumplimiento(ind, anio = VIGENCIA) {
  const v = ind.serie?.[anio], meta = ind.metaAnual?.[anio], b = ind.base;
  if (v == null || meta == null || b == null) return null;
  let c;
  if (ind.sentido === "reducir") c = b === meta ? (v <= meta ? 1 : 0) : (b - v) / (b - meta);
  else if (ind.sentido === "mantener") c = v >= meta ? 1 : v / meta;
  else c = meta === b ? (v >= meta ? 1 : 0) : (v - b) / (meta - b);
  return Math.max(0, Math.min(1.5, c));
}
function semaforo(c) {
  if (c == null) return {k:"gris", t:"Información insuficiente", i:"◌"};
  if (c >= S.semaforo.verde) return {k:"verde", t:"Cumple", i:"●"};
  if (c >= S.semaforo.amarillo) return {k:"amarillo", t:"En riesgo", i:"▲"};
  return {k:"rojo", t:"Crítico", i:"■"};
}
const semBadge = c => { const s = semaforo(c); return `<span class="sem sem-${s.k}" title="${s.t}"><b aria-hidden="true">${s.i}</b> ${s.t}${c != null ? " · " + pct(c, 0) : ""}</span>`; };

/* ---------- Anonimización: supresión de celdas pequeñas ---------- */
const suprimir = n => n == null ? "—" : n > 0 && n < S.k ? `<${S.k}` : fmt(n);

/* ---------- Gráficos SVG accesibles ---------- */
const COL = {s1:"#257de0", s2:"#f47230", s3:"#00b894", seq:["#cce3fd","#9dc8f7","#6aabf1","#338ced","#2370cd","#1757ac","#0e3d7e"]};
let tipEl;
function tip(e, html) { tipEl ||= Object.assign(document.createElement("div"), {className:"tooltip", role:"status"}); document.body.appendChild(tipEl);
  if (!html) { tipEl.style.display = "none"; return; } tipEl.innerHTML = html; tipEl.style.display = "block";
  const x = Math.min(e.clientX + 14, innerWidth - tipEl.offsetWidth - 8); tipEl.style.left = x + "px"; tipEl.style.top = (e.clientY + 14) + "px"; }
function bindTips(root) { $$("[data-tip]", root).forEach(el => { el.addEventListener("mousemove", e => tip(e, el.dataset.tip)); el.addEventListener("mouseleave", e => tip(e, null)); el.addEventListener("focus", e => { const b = el.getBoundingClientRect(); tip({clientX:b.right, clientY:b.top}, el.dataset.tip); }); el.addEventListener("blur", e => tip(e, null)); }); }

function barras(items, {w = 560, h = null, valor = v => fmt(v), color = COL.s1, max = null} = {}) {
  const bh = 22, gap = 8, lw = 210; h ||= items.length * (bh + gap) + 10;
  const M = max ?? Math.max(...items.map(i => i.v || 0), 1);
  const plot = w - lw - 70;
  return `<svg viewBox="0 0 ${w} ${h}" class="chart" role="img" aria-label="Gráfico de barras">${items.map((it, i) => {
    const y = i * (bh + gap) + 4, bw = Math.max(2, (it.v || 0) / M * plot);
    return `<g tabindex="0" data-tip="<b>${esc(it.l)}</b><br>${valor(it.v)}${it.extra ? "<br>" + esc(it.extra) : ""}">
      <text x="${lw - 8}" y="${y + 15}" text-anchor="end" class="lbl">${esc(it.l.length > 32 ? it.l.slice(0, 31) + "…" : it.l)}</text>
      <rect x="${lw}" y="${y}" width="${bw}" height="${bh}" rx="4" fill="${it.c || color}"/>
      <text x="${lw + bw + 6}" y="${y + 15}" class="val">${valor(it.v)}</text>
      <rect x="0" y="${y - 3}" width="${w}" height="${bh + 6}" fill="transparent"/></g>`; }).join("")}</svg>`;
}
function lineas(series, {w = 620, h = 240, xs = AÑOS, unidad = ""} = {}) {
  const P = {l: 44, r: 90, t: 14, b: 28}, pw = w - P.l - P.r, ph = h - P.t - P.b;
  const vals = series.flatMap(s => xs.map(x => s.d[x]).filter(v => v != null)); if (!vals.length) return `<p class="vacio">Sin datos para graficar.</p>`;
  let lo = Math.min(...vals), hi = Math.max(...vals); if (lo === hi) { lo -= 1; hi += 1; } lo = Math.min(0, lo);
  const X = i => P.l + i / (xs.length - 1) * pw, Y = v => P.t + ph - (v - lo) / (hi - lo) * ph;
  const grid = [0, .25, .5, .75, 1].map(f => { const v = lo + (hi - lo) * f; return `<line x1="${P.l}" x2="${P.l + pw}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${P.l - 6}" y="${Y(v) + 4}" text-anchor="end" class="ax">${fmt(v, hi - lo < 10 ? 1 : 0)}</text>`; }).join("");
  const xl = xs.map((x, i) => i % 2 === 0 || xs.length < 8 ? `<text x="${X(i)}" y="${h - 8}" text-anchor="middle" class="ax">${x}</text>` : "").join("");
  const paths = series.map(s => { const pts = xs.map((x, i) => s.d[x] != null ? [X(i), Y(s.d[x]), x, s.d[x]] : null).filter(Boolean); if (!pts.length) return "";
    const last = pts[pts.length - 1];
    return `<path d="${pts.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join("")}" fill="none" stroke="${s.c}" stroke-width="2" ${s.dash ? 'stroke-dasharray="5 4"' : ""}/>
      ${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${s.c}" stroke="#fff" stroke-width="2" tabindex="0" data-tip="<b>${esc(s.n)}</b><br>${p[2]}: ${fmt(p[3], 1)} ${unidad}"/>`).join("")}
      <text x="${last[0] + 8}" y="${last[1] + 4}" class="lbl">${esc(s.n)}</text>`; }).join("");
  return `<svg viewBox="0 0 ${w} ${h}" class="chart" role="img" aria-label="Serie temporal">${grid}${xl}${paths}</svg>`;
}

/* ---------- Mapa territorial (puntos DIVIPOLA o polígonos MGN cargados) ---------- */
const CAPAS = {
  pobNARP:["Distribución de la población NARP","personas"], nbi:["Necesidades básicas insatisfechas","%"], ipm:["Pobreza multidimensional","%"],
  educ:["Acceso a educación","%"], salud:["Cobertura de salud","%"], empleo:["Empleo y emprendimiento","%"], vivienda:["Vivienda y servicios públicos","%"],
  orgs:["Organizaciones de base","n.º"], consejos:["Consejos comunitarios","n.º"], cultura:["Infraestructura cultural","n.º"],
  proyectos:["Proyectos de inversión","n.º"], recursos:["Recursos presupuestales","$ M"], brecha:["Brechas sociales","p.p."],
  riesgo:["Riesgos ambientales","índice"], oferta:["Oferta institucional","n.º"], discrim:["Discriminación racial (agregada)","casos"]
};
function valorCapa(cod, capa) {
  const d = D();
  if (capa === "proyectos") return d.proyectos.filter(p => p.municipio === cod).length || (S.modo === "demo" ? 0 : null);
  if (capa === "recursos") { const ids = new Set(d.proyectos.filter(p => p.municipio === cod).map(p => p.id)); const v = d.aportes.filter(a => ids.has(a.proyecto) && !a.duplicadoDe).reduce((s, a) => s + a.valor, 0); return S.modo === "demo" ? v / 1e6 : null; }
  const imp = S.importados.find(x => x.cod === cod && x.indicador === capa);
  if (imp) return imp.valor;
  return d.capas[cod]?.[capa] ?? null;
}
const BB = (() => { const la = MUN.map(m => m.lat), lo = MUN.map(m => m.lon); return {la0: Math.min(...la) - .12, la1: Math.max(...la) + .12, lo0: Math.min(...lo) - .12, lo1: Math.max(...lo) + .12}; })();
function proyectar(lat, lon, w, h) {
  const b = BB, k = Math.cos(7 * Math.PI / 180), H = h - 44;            // reserva 44 px para la leyenda
  const s = Math.min(w / ((b.lo1 - b.lo0) * k), H / (b.la1 - b.la0));
  return [(lon - b.lo0) * k * s + (w - (b.lo1 - b.lo0) * k * s) / 2, (b.la1 - lat) * s + (H - (b.la1 - b.la0) * s) / 2];
}
function mapa(capa = "pobNARP", {w = 520, h = 560, prov = "", sel = ""} = {}) {
  const muns = MUN.filter(m => !prov || m.prov === prov);
  const vals = muns.map(m => valorCapa(m.cod, capa)).filter(v => v != null);
  const max = Math.max(...vals, 1), min = Math.min(...vals, 0);
  const color = v => v == null ? "#d9d9d9" : COL.seq[Math.min(6, Math.floor((v - min) / (max - min + 1e-9) * 6.999))];
  let polys = "";
  if (S.geo) {
    polys = S.geo.features.map(f => {
      const pr = f.properties || {}; const cod = String(pr.MPIO_CDPMP || pr.MPIO_CCNCT || pr.cod_mpio || pr.CODIGO || "").padStart(5, "0");
      const m = munBy[cod]; if (!m || (prov && m.prov !== prov)) return "";
      const rings = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
      const d = rings.map(poly => poly.map(ring => ring.map((c, i) => (i ? "L" : "M") + proyectar(c[1], c[0], w, h).map(n => n.toFixed(1)).join(" ")).join("") + "Z").join("")).join("");
      const v = valorCapa(cod, capa);
      return `<path d="${d}" fill="${color(v)}" stroke="#fff" stroke-width="0.8" class="mun" data-cod="${cod}" tabindex="0" data-tip="<b>${esc(m.nom)}</b> (${cod})<br>${esc(m.prov)}<br>${CAPAS[capa][0]}: ${v == null ? "sin dato" : fmt(v, 1) + " " + CAPAS[capa][1]}"/>`;
    }).join("");
  }
  const pts = muns.map(m => {
    const [x, y] = proyectar(m.lat, m.lon, w, h); const v = valorCapa(m.cod, capa);
    const r = S.geo ? 2.5 : 5 + (v == null ? 0 : Math.sqrt((v - min) / (max - min + 1e-9)) * 9);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${S.geo ? "#191919" : color(v)}" stroke="${m.cod === sel ? "#191919" : "#fff"}" stroke-width="${m.cod === sel ? 3 : 1.5}" class="mun" data-cod="${m.cod}" tabindex="0"
      data-tip="<b>${esc(m.nom)}</b> (DIVIPOLA ${m.cod})<br>Provincia: ${esc(m.prov)}${m.porValidar ? " ⚠ por validar" : ""}<br>${CAPAS[capa][0]}: ${v == null ? "sin dato" : fmt(v, 1) + " " + CAPAS[capa][1]}${S.modo === "demo" ? "<br><i>Dato de demostración</i>" : ""}"/>`;
  }).join("");
  const ley = COL.seq.map((c, i) => `<rect x="${10 + i * 26}" y="${h - 22}" width="24" height="10" fill="${c}"/>`).join("");
  return `<svg viewBox="0 0 ${w} ${h}" class="chart mapa" role="img" aria-label="Mapa de Santander: ${CAPAS[capa][0]}">${polys}${pts}
    ${ley}<text x="10" y="${h - 28}" class="ax">${fmt(min, 0)}</text><text x="${10 + 7 * 26}" y="${h - 28}" text-anchor="end" class="ax">${fmt(max, 0)} ${CAPAS[capa][1]}</text>
    <rect x="${10 + 7 * 26 + 10}" y="${h - 22}" width="10" height="10" fill="#d9d9d9"/><text x="${10 + 7 * 26 + 24}" y="${h - 13}" class="ax">sin dato</text></svg>`;
}

/* ---------- Ficha de metadatos de indicador (fuente, fecha, fórmula, responsable, calidad) ---------- */
function meta(m) {
  return `<details class="meta"><summary aria-label="Metadatos">ⓘ</summary><dl>
    <dt>Fuente</dt><dd>${esc(m.fuente)}</dd><dt>Actualización</dt><dd>${esc(m.fecha || HOY)}</dd>
    <dt>Fórmula</dt><dd>${esc(m.formula)}</dd><dt>Responsable</dt><dd>${esc(m.resp)}</dd>
    <dt>Calidad</dt><dd>${esc(m.calidad)}</dd></dl></details>`;
}
function descargarCSV(nombre, filas) {
  const csv = filas.map(f => f.map(c => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  audit("Exportación", nombre);
  dialogo(`<h3>${esc(nombre)}</h3><p class="nota">El visor no permite descargas: copie el contenido y péguelo en un archivo .csv o en una hoja de cálculo.</p><textarea id="csvtxt" rows="12" readonly style="width:100%;font-size:12px">${esc(csv)}</textarea><div class="row"><button class="btn" id="csvcopy">Copiar</button><span id="csvok" class="nota" role="status"></span></div>`);
  $("#csvcopy").onclick = () => navigator.clipboard.writeText(csv).then(() => $("#csvok").textContent = "Copiado.", () => { $("#csvtxt").select(); $("#csvok").textContent = "Seleccionado: use Ctrl+C."; });
}

/* Diálogo y avisos dentro de la página (alert/confirm no funcionan en el visor) */
function dialogo(html) {
  let d = $("#dlg"); if (!d) { d = document.createElement("dialog"); d.id = "dlg"; document.body.appendChild(d); }
  d.innerHTML = `<div class="dlg-in">${html}<div class="row" style="justify-content:flex-end"><button class="btn sec" id="dlgclose">Cerrar</button></div></div>`;
  $("#dlgclose").onclick = () => d.close(); if (d.showModal) d.showModal(); else d.setAttribute("open", "");
}
function notificar(msg, tipo = "info") {
  let t = $("#toast"); if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.className = "toast t-" + tipo; t.textContent = msg; t.style.display = "block"; clearTimeout(window._toast); window._toast = setTimeout(() => t.style.display = "none", 4500);
}
