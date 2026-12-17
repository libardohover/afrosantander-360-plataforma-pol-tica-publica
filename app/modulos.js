/* AFROSANTANDER 360° — vistas de los 16 módulos */
"use strict";
const V = {};
const card = (t, body, extra = "") => `<section class="card ${extra}"><h3>${t}</h3>${body}</section>`;
const tabla = (cab, filas, cls = "") => `<div class="tw"><table class="${cls}"><thead><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${cab.length}" class="vacio">Sin registros${S.modo === "oficial" ? " oficiales cargados" : ""}.</td></tr>`}</tbody></table></div>`;
const ro = mod => perm(S.rol, mod) < 2;
const lineaN = n => LINEAS.find(l => l.n === n)?.nombre || "";
const munsAlcance = () => MUN.filter(m => enAlcance(m.cod));
function finanzas(d = D()) {
  const vistos = new Set(); let dups = 0;
  const unicos = d.aportes.filter(a => { if (a.duplicadoDe) { dups++; return false; } if (vistos.has(a.id)) { dups++; return false; } vistos.add(a.id); return true; });
  const sum = (arr, k) => arr.reduce((s, a) => s + (a[k] || 0), 0);
  const ap = unicos.filter(a => a.etapa === "Aprobado");
  return {unicos, dups, proyectado: sum(unicos, "valor"), gestionado: sum(unicos.filter(a => a.etapa !== "Proyectado"), "valor"), aprobado: sum(ap, "valor"),
    inicial: sum(ap, "inicial"), definitiva: sum(ap, "definitiva"), compromisos: sum(ap, "compromisos"), obligaciones: sum(ap, "obligaciones"), pagos: sum(ap, "pagos")};
}

/* ===== M01 Panel ejecutivo ===== */
V.m01 = () => {
  const d = D(), f = finanzas(d);
  const pob = MUN.reduce((s, m) => s + (d.capas[m.cod]?.pobNARP || 0), 0);
  const conPres = MUN.filter(m => (d.capas[m.cod]?.pobNARP || 0) > 0).length;
  const cs = d.inds.map(i => cumplimiento(i)).filter(c => c != null);
  const cumpl = cs.length ? cs.reduce((a, b) => a + b, 0) / cs.length : null;
  const actsAv = d.acts.length ? d.acts.reduce((s, a) => s + a.real, 0) / d.acts.length : null;
  const benef = d.proyectos.reduce((s, p) => s + p.beneficiarios, 0);
  const alertas = d.inds.filter(i => semaforo(cumplimiento(i)).k === "rojo").length + d.acts.filter(a => a.real < a.programado * 0.7).length;
  const M = (fuente, formula, calidad = "Demostración — no oficial") => ({fuente: S.modo === "demo" ? "Datos sintéticos de demostración" : fuente, formula, resp: "Secretaría de Planeación", calidad: S.modo === "demo" ? calidad : "Según la ficha"});
  const kpi = (l, v, m, note = "") => `<div class="kpi"><div class="kpi-h"><span>${l}</span>${meta(m)}</div><strong>${v}</strong>${note ? `<small>${note}</small>` : ""}</div>`;
  const prov = $("#fprov")?.value || "";
  return `<div class="grid kpis">
    ${kpi("Población NARP identificada", pob ? fmt(pob) : "Sin dato oficial", M("DANE CNPV 2018 + caracterización departamental", "Σ personas autorreconocidas por municipio"), "El CNPV 2018 subestima a la población NARP (T-276/2022)")}
    ${kpi("Municipios con presencia registrada", `${conPres} / 87`, M("Caracterización", "Municipios con ≥1 persona autorreconocida"))}
    ${kpi("Organizaciones caracterizadas", fmt(d.orgs.length), M("Módulo 03 (registro interno)", "Conteo de registros activos"), "Registro interno; no equivale a reconocimiento oficial")}
    ${kpi("Presupuesto programado", money(f.definitiva), M("Ejecución presupuestal (SIIF territorial)", "Σ apropiación definitiva de aportes aprobados"))}
    ${kpi("Comprometido", money(f.compromisos), M("Ejecución presupuestal", "Σ compromisos"), pct(f.compromisos / f.definitiva) + " de lo programado")}
    ${kpi("Ejecutado (obligaciones)", money(f.obligaciones), M("Ejecución presupuestal", "Σ obligaciones"), pct(f.obligaciones / f.definitiva))}
    ${kpi("Avance físico del plan", pct(actsAv), M("Módulo 07", "Promedio del avance real de las actividades"))}
    ${kpi("Cumplimiento de metas", pct(cumpl), M("Módulo 10", "Promedio del cumplimiento ajustado al sentido de cada indicador"))}
    ${kpi("Proyectos en ejecución", fmt(d.proyectos.filter(p => p.estado === "En ejecución").length), M("Banco de proyectos", "Conteo de proyectos en estado 'En ejecución'"))}
    ${kpi("Beneficiarios únicos", fmt(benef), M("Registros de beneficiarios deduplicados", "Σ IDs seudonimizados distintos"), "Demo: suma por proyecto (no deduplicada)")}
    ${kpi("Brechas identificadas", fmt(MUN.filter(m => (d.capas[m.cod]?.brecha || 0) > 15).length), M("Observatorio", "Municipios con brecha > 15 p.p."))}
    ${kpi("Alertas de incumplimiento", `<span class="${alertas ? "rojo-t" : ""}" style="font-size:inherit">${alertas}</span>`, M("M07 + M10", "Indicadores en rojo + actividades con avance < 70 % de lo programado"))}
    ${kpi("Participación ciudadana", S.modo === "demo" ? "1.284 aportes" : "—", M("Módulo 11", "Aportes registrados en espacios presenciales y digitales"))}
  </div>
  <div class="grid g2">
    ${card("Mapa territorial", `<div class="row"><label>Capa <select id="dcapa">${Object.entries(CAPAS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join("")}</select></label>
      <label>Provincia <select id="fprov"><option value="">Todas</option>${PROVINCIAS.map(p => `<option ${p === prov ? "selected" : ""}>${p}</option>`).join("")}</select></label></div><div id="dmapa">${mapa("pobNARP", {prov})}</div><label class="nota">Polígonos oficiales (GeoJSON del MGN DANE, opcional) <input type="file" id="fgeo" accept=".json,.geojson"></label>`)}
    ${card("Semáforo por línea estratégica (" + VIGENCIA + ")", tabla(["Línea", "Indicador de resultado", "Estado"], LINEAS.map(L => { const i = d.inds.find(x => x.linea === L.n && x.tipo === "Resultado"); return [`${L.n}. ${esc(L.nombre)}`, esc(i.nombre), semBadge(cumplimiento(i))]; })))}
  </div>
  <div class="grid g2">
    ${card("Ejecución por línea estratégica", barras(LINEAS.map(L => { const ids = new Set(d.proyectos.filter(p => p.linea === L.n).map(p => p.id)); return {l: `${L.n}. ${L.nombre}`, v: f.unicos.filter(a => ids.has(a.proyecto)).reduce((s, a) => s + a.valor, 0)}; }), {valor: money}))}
    ${card("Proyección de metas a 2036 — " + esc(d.inds[0].nombre), lineas([{n: "Meta", c: "#666", dash: true, d: d.inds[0].metaAnual}, {n: "Observado", c: COL.s1, d: d.inds[0].serie}, {n: "Tendencia", c: COL.s2, dash: true, d: tendencia(d.inds[0])}], {xs: [2024, 2025, ...AÑOS], unidad: "%"}) + `<p class="nota">Tendencia lineal simple sobre la serie observada; no es un pronóstico oficial.</p>`)}
  </div>
  <div class="grid g2">
    ${card("Alertas tempranas", alertasHTML(d))}
    ${card("Resumen ejecutivo (generado por AFROIA)", `<div class="ia-box">${resumenIA(d, f, cumpl)}</div><p class="nota">Texto generado de forma automática a partir de los datos de la plataforma. Requiere revisión humana antes de publicarlo o usarlo para decidir.</p>`)}
  </div>`;
};
function tendencia(ind) {
  const ys = Object.keys(ind.serie).map(Number).sort(); if (ys.length < 2) return {};
  const n = ys.length, mx = ys.reduce((a, b) => a + b) / n, my = ys.reduce((a, y) => a + ind.serie[y], 0) / n;
  const b = ys.reduce((a, y) => a + (y - mx) * (ind.serie[y] - my), 0) / ys.reduce((a, y) => a + (y - mx) ** 2, 0);
  return Object.fromEntries(AÑOS.filter(y => y >= ys[n - 1]).map(y => [y, +(my + b * (y - mx)).toFixed(1)]));
}
function alertasHTML(d) {
  const a = [];
  d.inds.forEach(i => { const c = cumplimiento(i); if (c == null) a.push(["gris", `${i.cod} sin medición ${VIGENCIA}: solicitar el reporte a ${i.responsable}`]); else if (semaforo(c).k === "rojo") a.push(["rojo", `${i.cod} ${i.nombre}: cumplimiento ${pct(c, 0)}`]); });
  d.acts.filter(x => x.real < x.programado * 0.7).forEach(x => a.push(["amarillo", `Actividad ${x.id} (${x.nombre}) con retraso: ${pct(x.real, 0)} real frente a ${pct(x.programado, 0)} programado`]));
  if (finanzas(d).dups) a.push(["amarillo", `${finanzas(d).dups} aporte(s) de cofinanciación reportados dos veces; se excluyeron de los totales`]);
  return a.length ? `<ul class="alertas">${a.slice(0, 9).map(([k, t]) => `<li class="al-${k}">${semaforo(k === "rojo" ? 0 : k === "amarillo" ? .75 : null).i} ${esc(t)}</li>`).join("")}</ul>` : `<p class="vacio">Sin alertas.</p>`;
}
function resumenIA(d, f, cumpl) {
  if (S.modo === "oficial" && !d.proyectos.length) return "No dispongo de información suficiente: aún no se han cargado datos oficiales.";
  const res = d.inds.filter(i => i.tipo === "Resultado").map(i => ({i, c: cumplimiento(i)})).filter(x => x.c != null).sort((a, b) => a.c - b.c);
  return `<p>Con corte al ${HOY} (<b>datos de demostración</b>), la política registra un cumplimiento promedio de metas de <b>${pct(cumpl, 0)}</b> y una ejecución presupuestal (obligaciones sobre apropiación definitiva) de <b>${pct(f.obligaciones / f.definitiva, 0)}</b>.</p>
   <p>Las líneas con menor avance son: ${res.slice(0, 3).map(x => `<b>${esc(lineaN(x.i.linea))}</b> (${pct(x.c, 0)})`).join(", ")}. Se recomienda revisar sus planes de mejoramiento y la programación de recursos para ${VIGENCIA + 1}.</p>
   <p>Hay ${d.inds.filter(i => cumplimiento(i) == null).length} indicador(es) sin medición en la vigencia, lo que limita la evaluación. <span class="cita">[Fuentes: M07, M09, M10 · corte ${HOY}]</span></p>`;
}

/* ===== M02 Caracterización ===== */
V.m02 = () => {
  const regs = JSON.parse(LS.getItem("as_carac") || "[]");
  const agreg = {}; regs.forEach(r => { const k = r.municipio + "|" + r.autorreconocimiento; agreg[k] = (agreg[k] || 0) + 1; });
  const dims = ["Composición del hogar","Nivel educativo","Situación laboral","Ingresos (rango)","Condiciones de vivienda","Acceso a servicios públicos","Afiliación a salud","Discapacidad","Persona cuidadora","Víctima del conflicto armado","Desplazamiento forzado","Emprendimiento","Participación comunitaria","Acceso a tecnologías","Prácticas culturales y ancestrales"];
  return `<div class="aviso"><b>Datos personales sensibles (Ley 1581 de 2012).</b> El autorreconocimiento étnico es <b>voluntario</b> y lo declara la propia persona. La plataforma <b>nunca</b> infiere la pertenencia étnica a partir de fotografías, apellidos, ubicación ni algoritmos. Fuera de este módulo solo se muestran agregados, con supresión de celdas menores a ${S.k}.</div>
  <div class="grid g2">${card("Formulario de caracterización (prototipo)", ro("m02") ? `<p class="vacio">Su rol no permite registrar caracterizaciones.</p>` : `<form id="fcarac" class="form">
    <fieldset><legend>1. Autorización (obligatoria)</legend>
    <label class="chk"><input type="checkbox" name="consent" required> Autorizo el tratamiento de mis datos personales, incluidos los sensibles, con la finalidad exclusiva de caracterizar a la población para formular y hacer seguimiento a la política pública. Sé que no estoy obligado(a) a responder preguntas sobre datos sensibles y que puedo consultar, corregir o retirar mis datos.</label></fieldset>
    <fieldset><legend>2. Autorreconocimiento (voluntario)</legend>
    <label>De acuerdo con su cultura, pueblo o rasgos físicos, ¿usted se reconoce como…?<select name="autorreconocimiento"><option>Negro(a)</option><option>Afrocolombiano(a) / Afrodescendiente</option><option>Raizal</option><option>Palenquero(a)</option><option>Ninguno de los anteriores</option><option selected>Prefiero no responder</option></select></label></fieldset>
    <fieldset><legend>3. Datos básicos</legend><div class="row">
    <label>Municipio<select name="municipio">${munsAlcance().map(m => `<option value="${m.cod}">${esc(m.nom)}</option>`).join("")}</select></label>
    <label>Zona<select name="zona"><option>Urbana</option><option>Rural</option></select></label>
    <label>Rango de edad<select name="edad"><option>0-5</option><option>6-11</option><option>12-17</option><option>18-28</option><option>29-59</option><option>60+</option></select></label>
    <label>Sexo / identidad de género<select name="genero"><option>Mujer</option><option>Hombre</option><option>Intersexual</option><option>Otra identidad</option><option>Prefiero no responder</option></select></label></div></fieldset>
    <fieldset><legend>4. Dimensiones (respuesta opcional)</legend><div class="row">${dims.map(x => `<label>${x}<select name="${x}"><option value="">—</option><option>Sí / Adecuado</option><option>No / Inadecuado</option><option>Parcial</option><option>Prefiero no responder</option></select></label>`).join("")}</div></fieldset>
    <button class="btn">Registrar (seudonimizado)</button></form>`)}
  ${card("Resultados agregados", tabla(["Municipio", "Autorreconocimiento", "Registros"], Object.entries(agreg).filter(([k]) => enAlcance(k.split("|")[0])).map(([k, n]) => [esc(munBy[k.split("|")[0]].nom), esc(k.split("|")[1]), suprimir(n)])) +
   `<p class="nota">Los registros se guardan en este navegador con un identificador aleatorio y sin nombre ni documento (prototipo). En producción irían cifrados (AES-256) en una base separada y vinculados a la autorización.</p>`)}</div>`;
};

/* ===== M03 Organizaciones ===== */
V.m03 = () => {
  const d = D(); const q = ($("#qorg")?.value || "").toLowerCase(), t = $("#torg")?.value || "";
  const list = d.orgs.filter(o => enAlcance(o.municipio) && (!t || o.tipo === t) && (!q || (o.nombre + munBy[o.municipio].nom).toLowerCase().includes(q)));
  return `<div class="aviso">El directorio departamental es un <b>registro interno</b>. El reconocimiento oficial (por ejemplo, la inscripción ante la Dirección de Asuntos para Comunidades NARP del Ministerio del Interior) solo se marca como verificado con el número del acto y la fecha de consulta, mediante interoperabilidad autorizada o validación documental.</div>
  ${card("Directorio de organizaciones NARP", `<div class="row"><input id="qorg" placeholder="Buscar…" value="${esc(q)}"><select id="torg"><option value="">Todos los tipos</option>${d.tipos.map(x => `<option ${x === t ? "selected" : ""}>${x}</option>`).join("")}</select></div>
  ${tabla(["Código","Nombre","Tipo","Municipio","Estado","Registro interno","Reconocimiento oficial","Experiencia","Población vinculada","Capacidades","Necesidad de fortalecimiento","Espacios"], list.map(o => [o.id, esc(o.nombre), o.tipo, esc(munBy[o.municipio].nom), o.estado, "✔ Sí", `<span class="pill gris">${o.reconocimientoOficial}</span>`, o.anios + " años", suprimir(o.poblacion), o.capacidades, o.necesidades, o.espacios]))}`)}`;
};

/* ===== M04 Diagnóstico ===== */
const CRIT = {magnitud:"Magnitud",gravedad:"Gravedad",urgencia:"Urgencia",poblacion:"Población afectada",vulnerabilidad:"Vulnerabilidad",equidad:"Equidad territorial",vtecnica:"Viabilidad técnica",vfinanciera:"Viabilidad financiera",comunitaria:"Importancia comunitaria"};
const pesos = {inst: JSON.parse(LS.getItem("as_pi") || "null") || Object.fromEntries(Object.keys(CRIT).map(k => [k, 1])),
               com: JSON.parse(LS.getItem("as_pc") || "null") || Object.fromEntries(Object.keys(CRIT).map(k => [k, k === "comunitaria" || k === "vulnerabilidad" ? 2 : 1])), mezcla: 0.5};
V.m04 = () => {
  const d = D();
  const W = k => pesos.inst[k] * (1 - pesos.mezcla) + pesos.com[k] * pesos.mezcla;
  const tot = Object.keys(CRIT).reduce((s, k) => s + W(k), 0);
  const rank = d.problemas.map(p => ({...p, s: Object.keys(CRIT).reduce((s, k) => s + p.c[k] * W(k), 0) / tot})).sort((a, b) => b.s - a.s);
  const arbol = JSON.parse(LS.getItem("as_arbol") || '{"problema":"Persistencia de brechas socioeconómicas de la población NARP de Santander","causas":"Barreras de acceso a educación pertinente\\nBaja inclusión laboral y productiva\\nDiscriminación racial estructural\\nDébil información diferencial","efectos":"Menores ingresos y mayor pobreza\\nPérdida de identidad cultural\\nBaja incidencia en decisiones públicas"}');
  const dofa = JSON.parse(LS.getItem("as_dofa") || '{"D":"Subregistro estadístico","O":"Segundo Decenio Internacional 2025-2034","F":"Tejido organizativo en Barrancabermeja y el Magdalena Medio","A":"Restricciones fiscales"}');
  const pos = s => s.replace(/^(Barreras de|Baja|Débil|Discriminación)/i, m => ({"barreras de":"Acceso efectivo a","baja":"Mayor","débil":"Fortalecida","discriminación":"Prevención de la discriminación"}[m.toLowerCase()]));
  return `<div class="grid g2">
  ${card("Priorización multicriterio configurable", `<p class="nota">Pondere cada criterio (0 a 3). Las comunidades definen sus propios pesos y el control deslizante combina la ponderación institucional con la comunitaria.</p>
   ${tabla(["Criterio", "Peso institucional", "Peso comunitario"], Object.entries(CRIT).map(([k, n]) => [n, `<input type="range" min="0" max="3" step="0.5" value="${pesos.inst[k]}" data-p="inst" data-k="${k}" ${ro("m04") ? "disabled" : ""}> ${pesos.inst[k]}`, `<input type="range" min="0" max="3" step="0.5" value="${pesos.com[k]}" data-p="com" data-k="${k}" ${perm(S.rol, "m04") < 1 ? "disabled" : ""}> ${pesos.com[k]}`]))}
   <label>Peso de la voz comunitaria: <b>${pct(pesos.mezcla, 0)}</b> <input type="range" id="mezcla" min="0" max="1" step="0.1" value="${pesos.mezcla}"></label>`)}
  ${card("Ranking de problemáticas", barras(rank.map(p => ({l: p.n, v: p.s})), {valor: v => fmt(v, 2) + " / 5", max: 5}) + `<p class="nota">Puntaje = Σ(calificación × peso) / Σ pesos. Calificaciones de 1 a 5 (demostración).</p>`)}
  </div><div class="grid g2">
  ${card("Árbol de problemas → árbol de objetivos", `<form id="farbol" class="form"><label>Problema central<input name="problema" value="${esc(arbol.problema)}"></label><div class="row"><label>Causas (una por línea)<textarea name="causas" rows="4">${esc(arbol.causas)}</textarea></label><label>Efectos (uno por línea)<textarea name="efectos" rows="4">${esc(arbol.efectos)}</textarea></label></div>${ro("m04") ? "" : `<button class="btn sec">Actualizar árbol</button>`}</form>
   <div class="arbol"><div class="nivel">${arbol.efectos.split("\n").map(e => `<span class="nodo ef">${esc(e)}</span>`).join("")}</div><div class="nivel"><span class="nodo pc">${esc(arbol.problema)}</span></div><div class="nivel">${arbol.causas.split("\n").map(e => `<span class="nodo ca">${esc(e)}</span>`).join("")}</div></div>
   <p class="nota">Árbol de objetivos (propuesta automática que debe revisarse en el taller): ${arbol.causas.split("\n").map(c => `<i>${esc(pos(c))}</i>`).join(" · ")}</p>`)}
  ${card("Matriz DOFA", `<div class="dofa">${[["F","Fortalezas"],["O","Oportunidades"],["D","Debilidades"],["A","Amenazas"]].map(([k, n]) => `<label class="d-${k}">${n}<textarea data-dofa="${k}" rows="3" ${ro("m04") ? "disabled" : ""}>${esc(dofa[k])}</textarea></label>`).join("")}</div>`)}
  </div><div class="grid g2">
  ${card("Matriz de riesgos (probabilidad × impacto)", matrizRiesgos())}
  ${card("Escenarios prospectivos a 2036", escenarios(d))}
  </div>
  ${card("Otras herramientas del módulo", `<p>Diagrama de Ishikawa (6M adaptado: Instituciones, Normas, Recursos, Información, Territorio, Cultura), mapa de actores (poder × interés), análisis de brechas étnicas (NARP frente al resto de la población), análisis de alternativas y diagnóstico participativo. Se construyen con los mismos componentes editables y se versionan en el Módulo 05.</p>`)}`;
};
function matrizRiesgos() {
  const R = [["Recortes presupuestales",4,4],["Baja calidad del dato étnico",5,4],["Rotación de enlaces municipales",4,3],["Conflicto armado en zonas rurales",3,5],["Baja apropiación comunitaria",2,4]];
  let h = `<div class="riesgos">`;
  for (let i = 5; i >= 1; i--) for (let p = 1; p <= 5; p++) { const n = R.filter(r => r[1] === p && r[2] === i); const lv = p * i; h += `<div class="rc ${lv >= 15 ? "r-alto" : lv >= 8 ? "r-medio" : "r-bajo"}" title="P${p} × I${i}">${n.map(r => `<span>${esc(r[0])}</span>`).join("")}</div>`; }
  return h + `</div><p class="nota">Eje horizontal: probabilidad (1 a 5); eje vertical: impacto (1 a 5).</p>`;
}
function escenarios(d) {
  const i = d.inds[0], ult = Math.max(...Object.keys(i.serie).map(Number), 0); if (!ult) return `<p class="vacio">Sin datos.</p>`;
  const v0 = i.serie[ult], g = (i.meta2036 - i.base) / 12;
  const mk = f => Object.fromEntries(AÑOS.filter(y => y >= ult).map(y => [y, +(v0 + g * f * (y - ult)).toFixed(1)]));
  return lineas([{n: "Optimista", c: COL.s3, d: mk(1.3)}, {n: "Tendencial", c: COL.s1, d: mk(0.7)}, {n: "Pesimista", c: COL.s2, d: mk(0.25)}, {n: "Meta", c: "#666", dash: true, d: {2036: i.meta2036}}], {unidad: "%"}) + `<p class="nota">${esc(i.nombre)}. Supuestos: ritmos de 130 %, 70 % y 25 % del ritmo necesario para alcanzar la meta (demostración).</p>`;
}

/* ===== M05 Formulación ===== */
const COMPONENTES = ["Presentación","Introducción","Antecedentes","Justificación","Marco normativo","Marco conceptual","Marco teórico","Marco institucional","Marco territorial","Diagnóstico","Problema público","Población potencial","Población objetivo","Principios","Enfoques","Objetivo general","Objetivos específicos","Líneas estratégicas","Programas","Subprogramas","Proyectos","Plan de acción","Plan financiero","Modelo de gobernanza","Sistema de seguimiento","Evaluación de resultados","Estrategia de sostenibilidad","Proyecto de ordenanza departamental"];
const ESTADOS_DOC = ["Borrador","En revisión técnica","En concertación comunitaria","Concertado","Validado institucionalmente","Radicado ante la Asamblea"];
V.m05 = () => {
  const docs = JSON.parse(LS.getItem("as_form") || "{}");
  const sel = LS.getItem("as_fsel") || COMPONENTES[0]; const doc = docs[sel] || {versiones: []}; const ult = doc.versiones[0];
  return `<div class="aviso"><b>Estado de la política.</b> La política departamental vigente que publica la Gobernación es la adoptada por la <b>Ordenanza 065 de 2009</b>. Lo que se redacte aquí es una <b>propuesta de actualización/formulación 2026-2036</b> y no tiene carácter oficial hasta que la Asamblea Departamental expida la ordenanza correspondiente. Por eso el flujo de estados termina en "Radicado ante la Asamblea": la adopción solo se registra con el número de la ordenanza sancionada.</div>
  <div class="grid g13">${card("Componentes", `<ol class="comp">${COMPONENTES.map(c => { const v = docs[c]?.versiones?.[0]; return `<li><button class="lnk ${c === sel ? "act" : ""}" data-comp="${esc(c)}">${c}</button> ${v ? `<span class="pill">${v.estado}</span>` : ""}</li>`; }).join("")}</ol>`)}
  ${card(esc(sel), `<form id="fform" class="form"><textarea name="texto" rows="14" ${ro("m05") ? "disabled" : ""} placeholder="Redacte el componente…">${esc(ult?.texto || "")}</textarea>
   <div class="row"><label>Estado<select name="estado" ${ro("m05") ? "disabled" : ""}>${ESTADOS_DOC.map(e => `<option ${ult?.estado === e ? "selected" : ""}>${e}</option>`).join("")}</select></label><label>Responsable<input name="resp" value="${esc(ult?.resp || ROLES[S.rol].n)}"></label><label>Observación de la versión<input name="obs" placeholder="Motivo del cambio"></label></div>
   ${ro("m05") ? "" : `<button class="btn">Guardar nueva versión</button>`}</form>
   <h4>Historial de versiones</h4>${tabla(["Versión","Fecha","Responsable","Estado","Observación","Caracteres"], doc.versiones.map((v, i) => ["v" + (doc.versiones.length - i), v.fecha.slice(0, 16).replace("T", " "), esc(v.resp), v.estado, esc(v.obs), fmt(v.texto.length)]))}`)}</div>`;
};

/* ===== M06 Líneas estratégicas ===== */
V.m06 = () => {
  const d = D(), f = finanzas(d);
  return `<p class="nota">Las 12 líneas son una <b>propuesta inicial</b> y quedan sujetas al diagnóstico, a la concertación comunitaria y a la validación institucional.</p>
  <div class="grid g3">${LINEAS.map(L => {
    const ir = d.inds.find(i => i.linea === L.n && i.tipo === "Resultado"), ip = d.inds.find(i => i.linea === L.n && i.tipo === "Producto");
    const prys = d.proyectos.filter(p => p.linea === L.n), ids = new Set(prys.map(p => p.id));
    const pres = f.unicos.filter(a => ids.has(a.proyecto)).reduce((s, a) => s + a.valor, 0);
    const normas = NORMAS.filter(n => n.lineas.includes(L.n)).map(n => n.id).join(", ");
    return `<section class="card linea"><h3><span class="num">${L.n}</span> ${esc(L.nombre)}</h3>
      <p class="sub">${L.sub.map(esc).join(" · ")}</p>
      <dl class="mini"><dt>Resultado</dt><dd>${esc(ir.nombre)}</dd><dt>Línea base</dt><dd>${ir.base == null ? "Pendiente" : fmt(ir.base, 1) + " % (" + ir.anioBase + ")"}</dd>
      <dt>Meta 2036</dt><dd>${fmt(ir.meta2036, 1)} % (${ir.sentido})</dd><dt>Producto</dt><dd>${esc(ip.nombre)}</dd><dt>Proyectos</dt><dd>${prys.length}</dd>
      <dt>Presupuesto</dt><dd>${money(pres)}</dd><dt>Responsable</dt><dd>${esc(L.resp)}</dd><dt>Normas</dt><dd>${normas}</dd></dl>
      <div>${semBadge(cumplimiento(ir))}</div></section>`; }).join("")}</div>
  ${card("Campos de la ficha de cada línea", `<p class="nota">Problema asociado · objetivo estratégico · línea base · programas · productos · actividades · indicadores de producto y resultado · metas anuales · meta final 2036 · presupuesto · fuentes de financiación · responsables · corresponsables · población beneficiaria · cobertura territorial · evidencias · riesgos · estado de cumplimiento. Se diligencian en los módulos 07 a 10 y se consolidan aquí.</p>`)}`;
};

/* ===== M07 Plan de acción ===== */
V.m07 = () => {
  const d = D(); const per = $("#fper")?.value || "";
  const acts = d.acts.filter(a => !per || a.perspectiva === per);
  const W = 900, lw = 300, cw = (W - lw - 10) / 11, rh = 26, H = acts.length * rh + 40;
  const yOf = id => acts.findIndex(a => a.id === id);
  const g = `<svg viewBox="0 0 ${W} ${H}" class="chart gantt" role="img" aria-label="Cronograma tipo Gantt 2026-2036">
   ${AÑOS.map((y, i) => `<text x="${lw + i * cw + cw / 2}" y="14" text-anchor="middle" class="ax">${y}</text><line x1="${lw + i * cw}" x2="${lw + i * cw}" y1="20" y2="${H}" class="grid"/>`).join("")}
   <line x1="${lw + (VIGENCIA - 2026 + 0.96) * cw}" x2="${lw + (VIGENCIA - 2026 + 0.96) * cw}" y1="18" y2="${H}" stroke="#dc3c3d" stroke-dasharray="3 3"/>
   ${acts.map((a, i) => { const y = 26 + i * rh, x = lw + (a.inicio - 2026) * cw, w = (a.fin - a.inicio + 1) * cw - 4; const late = a.real < a.programado * 0.7;
     const dep = a.dep && yOf(a.dep) >= 0 ? (() => { const j = yOf(a.dep), pa = acts[j]; const x1 = lw + (pa.fin - 2026 + 1) * cw - 4, y1 = 26 + j * rh + 9; return `<path d="M${x1} ${y1} H${x1 + 6} V${y + 9} H${x}" fill="none" stroke="#9c9c9c" marker-end="url(#ar)"/>`; })() : "";
     return `${dep}<g tabindex="0" data-tip="<b>${a.id} ${esc(a.nombre)}</b><br>${a.inicio}-${a.fin} · ${esc(a.responsable)}<br>Programado ${pct(a.programado, 0)} · Real ${pct(a.real, 0)}${a.dep ? "<br>Depende de " + a.dep : ""}${a.reprog.length ? "<br>Reprogramada: " + esc(a.reprog[0].just) : ""}">
       <text x="${lw - 8}" y="${y + 13}" text-anchor="end" class="lbl">${late ? "⚠ " : ""}${a.id} · L${a.linea} ${esc(a.nombre.slice(0, 34))}</text>
       <rect x="${x}" y="${y}" width="${w}" height="18" rx="4" fill="#cce3fd"/><rect x="${x}" y="${y}" width="${Math.max(0, w * a.real)}" height="18" rx="4" fill="${late ? "#dc3c3d" : "#257de0"}"/></g>`; }).join("")}
   <defs><marker id="ar" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6z" fill="#9c9c9c"/></marker></defs></svg>`;
  return `${card("Cronograma 2026-2036", `<div class="row"><label>Perspectiva <select id="fper"><option value="">Todas</option>${["Estratégica","Institucional","Territorial","Financiera","Social","Comunitaria"].map(p => `<option ${p === per ? "selected" : ""}>${p}</option>`).join("")}</select></label><span class="nota">Barra clara: duración · barra oscura: avance real · rojo: avance menor al 70 % de lo programado · línea roja: corte ${HOY}</span></div><div class="scrollx">${g}</div>`)}
  <div class="grid g2">${card("Reprogramación justificada", ro("m07") ? `<p class="vacio">Su rol no permite reprogramar.</p>` : `<form id="freprog" class="form"><label>Actividad<select name="id">${d.acts.map(a => `<option>${a.id}</option>`).join("")}</select></label><div class="row"><label>Nuevo inicio<input type="number" name="ini" min="2026" max="2036" value="2027"></label><label>Nuevo fin<input type="number" name="fin" min="2026" max="2036" value="2030"></label></div><label>Justificación (obligatoria, mínimo 30 caracteres)<textarea name="just" required minlength="30"></textarea></label><button class="btn">Reprogramar</button></form>`)}
  ${card("Plan de mejoramiento sugerido", tabla(["Actividad","Brecha","Acción de mejora","Responsable","Plazo"], d.acts.filter(a => a.real < a.programado * 0.7).map(a => [a.id, pct(a.programado - a.real, 0), "Ajustar la ruta operativa y reforzar la contratación", esc(a.responsable), `${VIGENCIA + 1}-03-31`])))}</div>`;
};

/* ===== M08 Banco de proyectos (MGA) ===== */
const MGA = [["Identificación","Nombre, sector, programa del PDD, contribución a la política pública"],["Problema central","Árbol de problemas: causas directas e indirectas, efectos"],["Población afectada y objetivo","Cuantificación, fuente, desagregación (sin datos individuales)"],["Localización","Municipio(s), zona, coordenadas"],["Análisis de participantes","Actores, posición, intereses, contribución; concertación"],["Objetivos","Objetivo general, específicos, indicadores de objetivo"],["Alternativas de solución","Alternativas, análisis técnico y costo-eficiencia"],["Estudio de necesidades","Bien o servicio, oferta, demanda, déficit"],["Cadena de valor","Objetivo específico → producto (catálogo DNP) → actividades"],["Presupuesto y cronograma","Costos por actividad y vigencia"],["Indicadores","De producto y de gestión, metas"],["Riesgos","Matriz de riesgos por nivel"],["Beneficios e ingresos","Beneficios cuantificables"],["Sostenibilidad","Operación y mantenimiento"],["Fuentes de financiación","Por fuente, etapa y vigencia; cofinanciación"]];
V.m08 = () => {
  const d = D(); const sel = d.proyectos.find(p => p.id === ($("#psel")?.value)) || d.proyectos.filter(p => enAlcance(p.municipio))[0];
  const ap = sel ? d.aportes.filter(a => a.proyecto === sel.id) : [];
  const rev = sel ? revisarProyecto(sel, ap) : [];
  return `<div class="aviso">El banco y su asistente apoyan la formulación conforme a la estructura de la MGA del DNP, pero <b>no sustituyen</b> el registro en la MGA Web ni los procedimientos de viabilización, registro en el BPIN y aprobación. El código BPIN solo se muestra cuando existe.</div>
  ${card("Proyectos", tabla(["Código","Proyecto","Línea","Municipio","Estado MGA","BPIN","Valor total","Avance físico"], d.proyectos.filter(p => enAlcance(p.municipio)).map(p => [p.id, esc(p.nombre), p.linea, esc(munBy[p.municipio].nom), `<span class="pill">${p.estado}</span>`, p.bpin || "—", money(p.total), pct(p.avanceFisico, 0)])))}
  ${sel ? `<div class="grid g2">${card("Ficha MGA — " + sel.id, `<label>Proyecto <select id="psel">${d.proyectos.filter(p => enAlcance(p.municipio)).map(p => `<option ${p.id === sel.id ? "selected" : ""}>${p.id}</option>`).join("")}</select></label>
    <ol class="mga">${MGA.map(([t, s], i) => `<li><b>${t}</b><br><small>${s}</small> <span class="pill ${i < 3 || (i === 14 && ap.length) ? "ok" : "gris"}">${i < 3 || (i === 14 && ap.length) ? "Diligenciado" : "Pendiente"}</span></li>`).join("")}</ol>`)}
    ${card("Asistente de revisión (AFROIA)", `<ul class="alertas">${rev.map(r => `<li class="al-${r[0]}">${esc(r[1])}</li>`).join("")}</ul><p class="nota">Reglas de consistencia determinísticas. El asistente sugiere; quien formula decide y responde por el contenido.</p>
     <h4>Fuentes de financiación</h4>${tabla(["Aporte","Fuente","Etapa","Valor"], ap.map(a => [a.id + (a.duplicadoDe ? " ⚠ duplicado" : ""), esc(a.fuente), a.etapa, money(a.valor)]))}`)}</div>` : ""}`;
};
function revisarProyecto(p, ap) {
  const r = []; const unicos = ap.filter(a => !a.duplicadoDe); const s = unicos.reduce((x, a) => x + a.valor, 0);
  r.push(s === p.total ? ["verde", "✔ Las fuentes suman el valor total del proyecto."] : ["rojo", `✖ Las fuentes (${money(s)}) no coinciden con el valor total (${money(p.total)}).`]);
  if (ap.some(a => a.duplicadoDe)) r.push(["amarillo", "▲ Hay un aporte reportado dos veces; se excluye para evitar el doble conteo de la cofinanciación."]);
  if (!p.bpin && ["Registrado BPIN","En ejecución","Terminado"].includes(p.estado)) r.push(["rojo", "✖ El estado exige un código BPIN y no está registrado."]);
  if (p.fin < p.inicio) r.push(["rojo", "✖ El cronograma es incoherente: la fecha de fin es anterior a la de inicio."]);
  if (p.fin > 2036) r.push(["amarillo", "▲ El proyecto supera el horizonte de la política (2036)."]);
  r.push(["amarillo", "▲ Verifique que los productos correspondan al Catálogo de Productos vigente del DNP."]);
  r.push(["gris", "◌ Concertación comunitaria: adjunte el acta en el Módulo 14 para la trazabilidad."]);
  return r;
}

/* ===== M09 Gestión financiera ===== */
V.m09 = () => {
  const d = D(), f = finanzas(d);
  const porFuente = d.fuentes.map(fu => ({l: fu, v: f.unicos.filter(a => a.fuente === fu).reduce((s, a) => s + a.valor, 0)})).filter(x => x.v);
  const necesidad = S.modo === "demo" ? 185000e6 : null;
  return `<div class="grid kpis">${[["Apropiación inicial", f.inicial],["Apropiación definitiva", f.definitiva],["Compromisos", f.compromisos],["Obligaciones", f.obligaciones],["Pagos", f.pagos],["Saldo por comprometer", f.definitiva - f.compromisos]].map(([l, v]) => `<div class="kpi"><span>${l}</span><strong>${money(v)}</strong></div>`).join("")}</div>
  <div class="grid g2">${card("Del recurso proyectado al ejecutado", barras([{l: "Proyectado (todas las etapas)", v: f.proyectado}, {l: "Gestionado", v: f.gestionado}, {l: "Aprobado", v: f.aprobado}, {l: "Comprometido", v: f.compromisos}, {l: "Ejecutado (obligaciones)", v: f.obligaciones}, {l: "Pagado", v: f.pagos}], {valor: money}) + `<p class="nota">Cada aporte se cuenta una sola vez, por su identificador único. Duplicados excluidos: <b>${f.dups}</b>.</p>`)}
   ${card("Inversión por fuente", barras(porFuente, {valor: money, color: COL.s1}))}</div>
  <div class="grid g2">${card("Inversión por municipio (top 10)", barras(Object.entries(f.unicos.reduce((o, a) => { const p = d.proyectos.find(x => x.id === a.proyecto); o[p.municipio] = (o[p.municipio] || 0) + a.valor; return o; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([c, v]) => ({l: munBy[c].nom, v})), {valor: money}))}
   ${card("Brecha de financiación a 2036", necesidad ? `<p>Necesidad estimada (demostración): <b>${money(necesidad)}</b><br>Recursos aprobados y gestionados: <b>${money(f.gestionado)}</b><br>Brecha: <b class="rojo-t">${money(necesidad - f.gestionado)}</b></p>${lineas([{n: "Necesidad acumulada", c: "#666", dash: true, d: Object.fromEntries(AÑOS.map((y, i) => [y, necesidad / 1e9 * (i + 1) / 11]))}, {n: "Proyección de recursos", c: COL.s1, d: Object.fromEntries(AÑOS.map((y, i) => [y, f.gestionado / 1e9 * (1 + i * 0.35) / 1.0 / 4]))}], {unidad: "mil M"})}<p class="nota">Proyección ilustrativa en miles de millones; reemplácela por el Marco Fiscal de Mediano Plazo y el plan plurianual.</p>` : `<p class="vacio">Pendiente: cargar el plan financiero plurianual.</p>`)}</div>
  ${card("Detalle de aportes", tabla(["Aporte","Proyecto","Fuente","Etapa","Valor","Comprometido","Obligado","Pagado","Observación"], d.aportes.map(a => [a.id, a.proyecto, esc(a.fuente), a.etapa, money(a.valor), money(a.compromisos), money(a.obligaciones), money(a.pagos), a.duplicadoDe ? `<span class="pill rojo">Duplicado de ${a.duplicadoDe}: excluido</span>` : ""])))}`;
};

/* ===== M10 Indicadores ===== */
V.m10 = () => {
  const d = D(); const sel = d.inds.find(i => i.cod === $("#isel")?.value) || d.inds[0];
  return `${card("Semáforo configurable", `<form id="fsem" class="row"><label>Verde ≥ <input type="number" step="0.01" min="0" max="1.5" name="verde" value="${S.semaforo.verde}" ${ro("m10") ? "disabled" : ""}></label><label>Amarillo ≥ <input type="number" step="0.01" min="0" max="1.5" name="amarillo" value="${S.semaforo.amarillo}" ${ro("m10") ? "disabled" : ""}></label>${ro("m10") ? "" : `<button class="btn sec">Aplicar</button>`}<span class="nota">Por debajo del umbral amarillo el estado es rojo; sin medición, gris. En los indicadores que buscan reducir (brechas, déficit) el cumplimiento es (LB − valor)/(LB − meta).</span></form>`)}
  ${card("Batería de indicadores", tabla(["Código","Indicador","Tipo","Sentido","LB","Meta " + VIGENCIA,"Valor " + VIGENCIA,"Meta 2036","Estado"], d.inds.map(i => [`<button class="lnk" data-ind="${i.cod}">${i.cod}</button>`, esc(i.nombre), i.tipo, i.sentido, fmt(i.base, 1), fmt(i.metaAnual[VIGENCIA], 1), fmt(i.serie[VIGENCIA], 1), fmt(i.meta2036, 1), semBadge(cumplimiento(i))])))}
  <div class="grid g2">${card("Ficha técnica — " + sel.cod, `<input type="hidden" id="isel" value="${sel.cod}"><dl class="ficha">${[["Código",sel.cod],["Nombre",sel.nombre],["Descripción","Mide " + sel.nombre.toLowerCase() + " en la población NARP de Santander"],["Tipo",sel.tipo],["Unidad",sel.unidad],["Fórmula",sel.formula],["Numerador",sel.numerador],["Denominador",sel.denominador],["Sentido esperado",sel.sentido],["Línea base",fmt(sel.base, 1)],["Año base",sel.anioBase],["Meta anual " + VIGENCIA,fmt(sel.metaAnual[VIGENCIA], 1)],["Meta acumulada","Ver la serie"],["Meta 2036",fmt(sel.meta2036, 1)],["Frecuencia",sel.frecuencia],["Fuente",sel.fuente],["Responsable",sel.responsable],["Desagregación",sel.desag],["Medio de verificación",sel.verificacion],["Calidad del dato",sel.calidad]].map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`)}
   ${card("Serie y metas", lineas([{n: "Meta anual", c: "#666", dash: true, d: sel.metaAnual}, {n: "Observado", c: COL.s1, d: sel.serie}], {xs: [2024, 2025, ...AÑOS], unidad: sel.unidad}) + `<p class="nota">Tipos de evaluación previstos: seguimiento anual, evaluación intermedia (2031) y evaluación final (2036). Categorías: gestión, producto, resultado, impacto, eficiencia, eficacia, equidad, cobertura y calidad.</p>`)}</div>`;
};

/* ===== M11 Participación ===== */
V.m11 = () => {
  const sub = JSON.parse(LS.getItem("as_sub") || "null") || ["Educación y etnoeducación","Salud y cuidado","Desarrollo económico","Cultura e identidad","Territorio y ambiente","Derechos humanos, mujeres y juventud","Participación y gobernanza"].map((n, i) => ({n, rep: "Por designar", agenda: "", compromisos: i % 3}));
  const acuerdos = S.modo === "demo" ? [["AC-001","Mesa territorial Barrancabermeja","Incluir la línea de mujeres en el POAI " + (VIGENCIA + 1),"Sec. Mujer",`${VIGENCIA + 1}-02-28`,"En curso"],["AC-002","Comisión Consultiva","Socializar el borrador del diagnóstico","Planeación",`${VIGENCIA}-11-30`,"Cumplido"],["AC-003","Mesa Puerto Wilches","Respuesta sobre la ruta de vivienda rural","Sec. Vivienda",`${VIGENCIA}-10-15`,"Vencido"]] : [];
  return `<div class="aviso">La participación digital <b>complementa</b> los espacios presenciales y no reemplaza los procedimientos legalmente exigibles: la concertación con las instancias de representación ni, cuando proceda jurídicamente, la consulta previa.</div>
  <div class="aviso">Comisión Consultiva Departamental: el art. 2.5.1.1.11 del DUR 1066 de 2015 exige subcomisiones pero no fija cuántas. La elección para el período 2026-2030 en Santander está <b>suspendida</b> por la Resolución 0003 de 2026 del Ministerio del Interior, en cumplimiento de una orden judicial. Ver <a href="#m17">Normograma</a> (NG21, NG35, NG36).</div>
  ${card("Subcomisiones temáticas (estructura de ejemplo, configurable; el número no lo fija la norma)", tabla(["#","Subcomisión","Representantes","Compromisos abiertos","Agenda"], sub.map((s, i) => [i + 1, ro("m11") ? esc(s.n) : `<input data-sub="${i}" value="${esc(s.n)}">`, esc(s.rep), s.compromisos, s.agenda || "—"])))}
  <div class="grid g2">${card("Seguimiento de acuerdos", tabla(["Código","Espacio","Compromiso","Responsable","Fecha","Estado"], acuerdos.map(a => [...a.slice(0, 5), `<span class="pill ${a[5] === "Cumplido" ? "ok" : a[5] === "Vencido" ? "rojo" : ""}">${a[5]}</span>`])))}
   ${card("Propuesta comunitaria", perm(S.rol, "m11") < 1 ? "" : `<form id="fprop" class="form"><label>Línea<select name="linea">${LINEAS.map(l => `<option value="${l.n}">${l.n}. ${esc(l.nombre)}</option>`).join("")}</select></label><label>Propuesta<textarea name="txt" required></textarea></label><label>Municipio<select name="mun">${MUN.map(m => `<option value="${m.cod}">${esc(m.nom)}</option>`).join("")}</select></label><button class="btn">Enviar propuesta</button></form>
     ${tabla(["Fecha","Línea","Municipio","Propuesta","Respuesta institucional"], JSON.parse(LS.getItem("as_props") || "[]").map(p => [p.f.slice(0, 10), p.linea, esc(munBy[p.mun].nom), esc(p.txt), "Pendiente (plazo de 15 días hábiles)"]))}`)}</div>
  ${card("Otras funcionalidades", `<p>Mesas de trabajo territoriales, encuestas, consultas ciudadanas, foros moderados (con normas de convivencia y moderación antirracista), priorización participativa (enlazada con la ponderación comunitaria del Módulo 04), agenda de reuniones, actas, rendición de cuentas y veeduría ciudadana con respuestas institucionales trazables.</p>`)}`;
};

/* ===== M12 Observatorio ===== */
V.m12 = () => {
  const d = D(); const capa = $("#ocapa")?.value || "educ";
  const filas = PROVINCIAS.map(p => { const ms = MUN.filter(m => m.prov === p); const vs = ms.map(m => valorCapa(m.cod, capa)).filter(v => v != null); return {l: p, v: vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null, extra: `${vs.length} de ${ms.length} municipios con dato`}; });
  const vs = MUN.map(m => ({m, v: valorCapa(m.cod, capa)})).filter(x => x.v != null); const mn = Math.min(...vs.map(x => x.v)), mx = Math.max(...vs.map(x => x.v));
  return `<div class="aviso">El observatorio <b>no inventa conexiones ni estadísticas</b>. Las integraciones con DANE, DNP/TerriData, Sisbén, SISPRO, MEN, MinInterior, la Unidad para las Víctimas y Datos Abiertos funcionan por importación validada (CSV o Excel convertido) mientras no existan convenios o API autorizadas. Fuente verificada en este prototipo: la DIVIPOLA (datos.gov.co, dataset gdxc-w37w) para los códigos y coordenadas de los 87 municipios.</div>
  <div class="grid g2">${card("Comparación por provincia (promedio simple)", `<label>Indicador <select id="ocapa">${Object.entries(CAPAS).map(([k, v]) => `<option value="${k}" ${k === capa ? "selected" : ""}>${v[0]}</option>`).join("")}</select></label>${barras(filas.filter(f => f.v != null), {valor: v => fmt(v, 1) + " " + CAPAS[capa][1]})}<p class="nota">Limitaciones: promedio no ponderado por población; municipios sin dato excluidos; 10 municipios con provincia por validar.</p>`)}
   ${card("Índice normalizado (0 = mínimo, 1 = máximo)", tabla(["Municipio","Provincia","Valor","Índice normalizado"], vs.sort((a, b) => b.v - a.v).slice(0, 12).map(x => [esc(x.m.nom), x.m.prov + (x.m.porValidar ? " ⚠" : ""), fmt(x.v, 1), fmt((x.v - mn) / (mx - mn || 1), 2)])))}</div>
  <div class="grid g2">${card("Importación validada de datos oficiales", perm(S.rol, "m12") < 2 ? `<p class="vacio">Su rol no permite importar datos.</p>` : `<p class="nota">Formato CSV con las columnas: <code>cod_mpio,indicador,anio,valor,fuente,fecha_corte</code>. El indicador debe ser una de las claves de capa: ${Object.keys(CAPAS).join(", ")}.</p><input type="file" id="fcsv" accept=".csv,text/csv"><div id="rcsv"></div>
     ${tabla(["Municipio","Indicador","Año","Valor","Fuente","Corte"], S.importados.slice(0, 20).map(x => [esc(munBy[x.cod]?.nom), x.indicador, x.anio, fmt(x.valor, 2), esc(x.fuente), x.fecha_corte]))}`)}
   ${card("Datos abiertos agregados", `<p>Descarga por municipio con supresión de celdas menores a ${S.k} y sin microdatos.</p><button class="btn" id="dlagg">Descargar CSV agregado</button><p class="nota">Series históricas, mapas de calor, tendencias, boletines estadísticos e informes de investigación se publican desde aquí cuando hay datos oficiales cargados.</p>`)}</div>`;
};
function importarCSV(text) {
  const lines = text.trim().split(/\r?\n/); const cab = lines.shift().split(",").map(s => s.trim().toLowerCase());
  const req = ["cod_mpio","indicador","anio","valor","fuente","fecha_corte"]; const falt = req.filter(c => !cab.includes(c));
  if (falt.length) return {ok: 0, err: [`Faltan columnas: ${falt.join(", ")}`]};
  const err = [], ok = [];
  lines.forEach((l, i) => { const v = l.split(","); const o = Object.fromEntries(cab.map((c, j) => [c, (v[j] || "").trim()]));
    const n = i + 2; o.cod = o.cod_mpio.padStart(5, "0");
    if (!munBy[o.cod]) return err.push(`Fila ${n}: código DIVIPOLA ${o.cod_mpio} no corresponde a un municipio de Santander`);
    if (!CAPAS[o.indicador]) return err.push(`Fila ${n}: indicador '${o.indicador}' no reconocido`);
    if (!/^\d{4}$/.test(o.anio) || +o.anio < 2005 || +o.anio > 2036) return err.push(`Fila ${n}: año inválido`);
    if (o.valor === "" || isNaN(+o.valor)) return err.push(`Fila ${n}: valor no numérico`);
    if (!o.fuente) return err.push(`Fila ${n}: la fuente es obligatoria`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(o.fecha_corte)) return err.push(`Fila ${n}: fecha_corte debe tener el formato AAAA-MM-DD`);
    ok.push({cod: o.cod, indicador: o.indicador, anio: +o.anio, valor: +o.valor, fuente: o.fuente, fecha_corte: o.fecha_corte}); });
  if (!err.length) { S.importados = [...ok, ...S.importados.filter(x => !ok.some(y => y.cod === x.cod && y.indicador === x.indicador))]; LS.setItem("as_imp", JSON.stringify(S.importados)); }
  return {ok: err.length ? 0 : ok.length, err};
}

/* ===== M13 AFROIA (RAG local) ===== */
function corpus() {
  const d = D(); const docs = [];
  NORMAS.forEach(n => docs.push({id: n.id, tit: n.norma, fuente: n.fuente, fecha: n.estado === "verificada" ? "verificada " + HOY : "pendiente de verificación", txt: `${n.norma}. ${n.articulos}. Derecho: ${n.derecho}. Obligación: ${n.obligacion}. ${n.nota}`, pub: true}));
  (window.NORMOGRAMA || []).forEach(n => docs.push({id: n.id, tit: n.norma, fuente: n.fuente, fecha: `${n.verif} ${n.fechaVerif}`, txt: `${n.norma}. ${n.titulo}. ${n.objeto} Vigencia: ${n.vigencia}. ${n.cambios.map(c => `${c.t}: ${c.n}${c.d ? " (" + c.d + ")" : ""}`).join(". ")}. ${n.santander || ""} ${n.nota || ""}`, pub: true}));
  LINEAS.forEach(L => docs.push({id: "L" + L.n, tit: "Línea estratégica " + L.n + ": " + L.nombre, fuente: "Propuesta AFROSANTANDER 360° (no adoptada)", fecha: HOY, txt: `${L.nombre}. Sublíneas: ${L.sub.join(", ")}. Responsable: ${L.resp}.`, pub: true}));
  d.inds.forEach(i => docs.push({id: i.cod, tit: "Indicador " + i.cod, fuente: i.fuente, fecha: "corte " + HOY, txt: `${i.nombre}. Línea ${i.linea} ${lineaN(i.linea)}. Sentido ${i.sentido}. Línea base ${i.base}. Meta 2036 ${i.meta2036}. Cumplimiento ${pct(cumplimiento(i), 0)}.`, pub: true}));
  docs.push({id: "PLAT-1", tit: "Reglas de uso de AFROIA", fuente: "Lineamientos de la plataforma", fecha: HOY, txt: "AFROIA no adopta decisiones administrativas vinculantes, no asigna beneficios ni califica a personas por su origen étnico. El autorreconocimiento es voluntario. La consulta previa la determina la autoridad competente.", pub: true});
  docs.push({id: "PLAT-2", tit: "Estado de la política pública departamental", fuente: "santander.gov.co (verificado " + HOY + ")", fecha: HOY, txt: "La Gobernación de Santander publica como acto de adopción de la política pública afrodescendiente la Ordenanza 065 de 2009, expedida el 28 de diciembre de 2009. La política 2026-2036 de esta plataforma es una propuesta de actualización sin adopción oficial. Ordenanza vigente política pública adoptada estado.", pub: true});
  return docs;
}
const tok = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]{3,}/g) || [];
const STOP = new Set("que cual cuales como cuanto cuantos para por los las del una con sus son esta este mas hay donde sobre entre".split(" "));
function buscar(q, k = 4) {
  const docs = corpus(), N = docs.length, df = {}; const toks = docs.map(d => tok(d.tit + " " + d.txt)); toks.forEach(t => new Set(t).forEach(w => df[w] = (df[w] || 0) + 1));
  const avg = toks.reduce((s, t) => s + t.length, 0) / N; const qt = tok(q).filter(w => !STOP.has(w));
  return docs.map((d, i) => { let s = 0; qt.forEach(w => { const f = toks[i].filter(x => x === w || (w.length > 5 && x.startsWith(w.slice(0, 6)))).length; if (f) s += Math.log(1 + (N - (df[w] || 0) + .5) / ((df[w] || 0) + .5)) * f * 2.2 / (f + 1.2 * (.25 + .75 * toks[i].length / avg)); }); return {d, s}; }).filter(x => x.s > 1.2).sort((a, b) => b.s - a.s).slice(0, k);
}
function afroia(q) {
  const ql = q.toLowerCase(), d = D(), f = finanzas(d);
  if (/(apellido|foto|rostro|inferir|adivinar|predecir).*(etni|afro|negr)|es afro|(clasific|calific|puntu).*(persona|ciudadan)|asignar? (el )?beneficio|otorg(ar|ue) (el )?subsidio/.test(ql))
    return {r: "No puedo hacer eso. AFROIA no infiere la pertenencia étnica de ninguna persona, no la califica por su origen étnico y no asigna beneficios: esas decisiones corresponden a la autoridad competente, mediante procedimientos reglados. Puedo explicarle los criterios normativos o los datos agregados.", c: [{id: "PLAT-1", tit: "Reglas de uso de AFROIA", fecha: HOY}]};
  const demo = S.modo === "demo" ? " (datos de demostración, no oficiales)" : "";
  if (S.modo === "demo" || d.proyectos.length) {
    if (/menor cumplimiento|menos avance|peor/.test(ql)) { const x = d.inds.filter(i => i.tipo === "Resultado").map(i => ({i, c: cumplimiento(i)})).filter(x => x.c != null).sort((a, b) => a.c - b.c).slice(0, 3);
      return {r: `Las líneas con menor cumplimiento en ${VIGENCIA}${demo} son: ${x.map(y => `${y.i.linea}. ${lineaN(y.i.linea)} (${pct(y.c, 0)})`).join("; ")}. La línea 11 no tiene medición ${VIGENCIA} y no entra en la comparación.`, c: x.map(y => ({id: y.i.cod, tit: y.i.nombre, fecha: "corte " + HOY}))}; }
    if (/mujer/.test(ql) && /invert|inversi|recurso/.test(ql)) { const ids = new Set(d.proyectos.filter(p => p.enfoqueMujer).map(p => p.id)); const v = f.unicos.filter(a => ids.has(a.proyecto)); const ej = v.reduce((s, a) => s + (a.obligaciones || 0), 0);
      return {r: `Los proyectos marcados con enfoque de mujeres afrodescendientes suman ${money(v.reduce((s, a) => s + a.valor, 0))} en todas las etapas, de los cuales ${money(ej)} están ejecutados (obligaciones)${demo}. La cifra depende de que cada proyecto se haya marcado correctamente; no se trata de un trazador presupuestal oficial.`, c: [{id: "M09", tit: "Gestión financiera, aportes deduplicados", fecha: HOY}]}; }
    if (/brecha/.test(ql) && /educa/.test(ql)) { const x = MUN.map(m => ({m, v: valorCapa(m.cod, "educ")})).filter(y => y.v != null).sort((a, b) => a.v - b.v).slice(0, 5);
      return {r: `Municipios con menor acceso a educación${demo}: ${x.map(y => `${y.m.nom} (${fmt(y.v, 1)} %)`).join(", ")}. Advertencia: sin desagregación étnica oficial por municipio, esta comparación no mide la brecha NARP frente a la población no NARP.`, c: [{id: "M12", tit: "Observatorio, capa 'Acceso a educación'", fecha: HOY}]}; }
    if (/barrancabermeja|priorizar/.test(ql)) { const pr = d.proyectos.filter(p => p.municipio === "68081");
      return {r: `En Barrancabermeja hay ${pr.length} proyecto(s) en el banco${demo}: ${pr.map(p => `${p.id} ${p.nombre} (${p.estado})`).join("; ") || "ninguno"}. Para priorizar, use el ranking multicriterio del Módulo 04 con la ponderación comunitaria. AFROIA ofrece insumos, pero la priorización la deciden las instancias de concertación.`, c: [{id: "M08", tit: "Banco de proyectos", fecha: HOY}, {id: "M04", tit: "Priorización multicriterio", fecha: HOY}]}; }
    if (/cuidador/.test(ql)) return {r: "No dispongo de información suficiente: la caracterización de personas cuidadoras (Módulo 02) no tiene registros oficiales cargados. En cuanto los haya, podré dar cifras agregadas con supresión de celdas pequeñas.", c: []};
    if (/recursos adicionales|2036|brecha de financ/.test(ql)) return {r: `Con los supuestos de demostración, la necesidad estimada a 2036 es de $185.000 M y los recursos gestionados o aprobados suman ${money(f.gestionado)}, de modo que faltarían ${money(185000e6 - f.gestionado)}. Es un ejercicio ilustrativo: debe recalcularse con los costos del plan de acción y el Marco Fiscal de Mediano Plazo.`, c: [{id: "M09", tit: "Brecha de financiación", fecha: HOY}]};
  }
  const hits = buscar(q);
  if (!hits.length) return {r: "No dispongo de información suficiente en la base documental autorizada para responder. Puede reformular la pregunta o cargar el documento correspondiente en el Módulo 14.", c: []};
  return {r: "Esto es lo que encontré en la base documental autorizada:<ul>" + hits.map(h => `<li><b>${esc(h.d.tit)}</b>: ${esc(h.d.txt.slice(0, 260))}${h.d.txt.length > 260 ? "…" : ""}</li>`).join("") + "</ul>Las normas marcadas como «pendiente de verificación» deben confirmarse en la fuente oficial.", c: hits.map(h => ({id: h.d.id, tit: h.d.tit, fecha: h.d.fecha, fuente: h.d.fuente}))};
}
V.m13 = () => {
  const ej = ["¿Cuáles son los municipios con mayores brechas educativas?","¿Qué líneas estratégicas presentan menor cumplimiento?","¿Cuánto se ha invertido en mujeres afrodescendientes?","¿Qué proyectos podrían priorizarse en Barrancabermeja?","¿Cuántas personas cuidadoras requieren atención?","¿Qué recursos adicionales se requieren para alcanzar las metas del año 2036?","¿Qué dice la Ley 70 sobre etnoeducación?","¿La política está adoptada por ordenanza?"];
  return `<div class="aviso"><b>AFROIA</b> recupera información de la base documental y estadística autorizada (RAG) y cita sus fuentes. En este prototipo la recuperación es local (BM25) y las respuestas se arman con plantillas; en producción, un modelo de lenguaje redacta la respuesta solo a partir de los fragmentos recuperados (ver docs/ARQUITECTURA.md). No toma decisiones vinculantes.</div>
  ${card("Pregunte en lenguaje natural", `<form id="fia" class="row"><input name="q" id="qia" placeholder="Escriba su pregunta…" style="flex:1" required><button class="btn">Consultar</button></form>
   <div class="chips">${ej.map(e => `<button class="chip" data-q="${esc(e)}">${esc(e)}</button>`).join("")}</div><div id="ria" aria-live="polite"></div>`)}`;
};

/* ===== M14 Documental ===== */
V.m14 = () => {
  const base = [["DOC-001","Ordenanza No. 065 de 2009","Ordenanza","política; adopción","Público","v1","santander.gov.co"],["DOC-002","Ordenanza No. 009 de 2019 (provincias)","Ordenanza","territorio","Público","v1","santander.gov.co"],["DOC-003","DIVIPOLA Santander (gdxc-w37w)","Documento técnico","territorio; códigos","Público","v1","datos.gov.co"]];
  const extra = JSON.parse(LS.getItem("as_docs") || "[]"); const q = ($("#qdoc")?.value || "").toLowerCase();
  const all = [...base, ...extra].filter(r => !q || r.join(" ").toLowerCase().includes(q));
  return `${card("Repositorio documental", `<div class="row"><input id="qdoc" placeholder="Buscar por título, tipo o etiqueta…" value="${esc(q)}"></div>${tabla(["Código","Título","Tipo","Etiquetas","Acceso","Versión","Origen"], all.map(r => r.map(esc)))}`)}
  ${perm(S.rol, "m14") >= 2 ? card("Registrar documento", `<form id="fdoc" class="form"><div class="row"><label>Título<input name="t" required></label><label>Tipo<select name="tipo">${["Ordenanza","Decreto","Resolución","Acta","Documento técnico","Informe","Convenio","Estudio","Evidencia","Fotografía autorizada","Documento presupuestal","Plan de acción","Informe de seguimiento","Documento de concertación"].map(x => `<option>${x}</option>`).join("")}</select></label><label>Etiquetas<input name="tags"></label><label>Acceso<select name="acc"><option>Público</option><option>Interno</option><option>Reservado (datos personales)</option></select></label></div><label class="chk"><input type="checkbox" name="autfoto"> Si contiene fotografías de personas, confirmo que cuento con su autorización de uso.</label><button class="btn">Registrar</button></form>`) : ""}`;
};

/* ===== M15 Transparencia ===== */
V.m15 = () => {
  const d = D(), f = finanzas(d);
  const res = d.inds.filter(i => i.tipo === "Resultado");
  return `<div class="publico"><h2>Portal público de la política pública NARP de Santander</h2>
  <p class="lead">La política vigente se adoptó mediante la <b>Ordenanza 065 de 2009</b>. Este portal también muestra la propuesta de actualización 2026-2036, que <b>aún no ha sido adoptada</b>.${S.modo === "demo" ? " <span class='pill amarillo'>Las cifras de esta vista son de demostración</span>" : ""}</p>
  <div class="grid kpis">${[["Metas en verde", res.filter(i => semaforo(cumplimiento(i)).k === "verde").length + " de " + res.length],["Recursos ejecutados", money(f.obligaciones)],["Proyectos", d.proyectos.length],["Compromisos institucionales", S.modo === "demo" ? 3 : 0]].map(([l, v]) => `<div class="kpi"><span>${l}</span><strong>${v}</strong></div>`).join("")}</div>
  ${card("Informe en lenguaje claro", `<button class="btn" id="genclaro">Generar informe</button><div id="claro"></div>`)}
  ${card("Avance por línea", tabla(["Línea","¿Cómo vamos?"], res.map(i => [esc(lineaN(i.linea)), semBadge(cumplimiento(i))])))}
  ${card("Atención ciudadana", `<p>Use los canales oficiales de PQRSD de la Gobernación de Santander. Esta plataforma no reemplaza esos mecanismos.</p>`)}
  <p class="nota">Protección de la identidad: solo se publican agregados; las celdas con menos de ${S.k} personas se suprimen; no se publican cruces que permitan reidentificar a nadie (por ejemplo, municipio × edad × discapacidad con conteos pequeños).</p></div>`;
};

/* ===== M16 Administración ===== */
V.m16 = () => `<div class="aviso">El prototipo <b>simula</b> los roles en el navegador. La autenticación real (OIDC, MFA con TOTP/WebAuthn), el cifrado, las copias de seguridad y la gestión de incidentes se implementan en el backend descrito en docs/ARQUITECTURA.md y db/schema.sql.</div>
  ${card("Matriz de permisos por rol (0 sin acceso · 1 lectura · 2 edición · 3 administración)", tabla(["Rol", ...MODULOS.map(m => `<abbr title="${m[1]}">${m[0].toUpperCase()}</abbr>`)], Object.entries(ROLES).map(([k, r]) => [r.n, ...r.p.split("").map(c => `<span class="lv lv${c}">${c}</span>`)])), "")}
  <div class="grid g2">${card("Políticas de seguridad y datos", `<ul>
   <li><b>Autenticación:</b> OIDC con doble factor obligatorio para los roles con escritura o acceso a datos sensibles.</li>
   <li><b>Control de acceso:</b> RBAC + ABAC territorial (Row-Level Security en PostgreSQL por municipio y provincia).</li>
   <li><b>Cifrado:</b> TLS 1.3 en tránsito; AES-256 en reposo; cifrado de columna para el dato étnico y la condición de víctima.</li>
   <li><b>Seudonimización:</b> HMAC del documento con una llave en HSM/KMS; microdatos separados de los agregados.</li>
   <li><b>Conservación:</b> microdatos de caracterización durante la vigencia de la finalidad o hasta que se retire la autorización; agregados de forma permanente; registro de auditoría ≥ 5 años (se ajusta a las TRD).</li>
   <li><b>Copias de seguridad:</b> diarias e incrementales, semanales completas, réplica en otra zona; pruebas trimestrales de restauración (RPO 24 h, RTO 8 h).</li>
   <li><b>Incidentes:</b> procedimiento de respuesta y reporte a la SIC cuando haya incidentes de datos personales.</li></ul>`)}
   ${card("Registro de auditoría", tabla(["Fecha (UTC)","Rol","Acción","Detalle"], S.auditoria.slice(0, 25).map(a => [a.t.slice(0, 19).replace("T", " "), esc(a.rol), esc(a.accion), esc(a.detalle)])))}</div>`;


/* ---------- M17 Normograma NARP: consulta de normas vigentes y sus modificaciones ---------- */
const vigGrupo = v => /sin efectos|subrogad|inexequ/i.test(v) ? "Sin efectos o subrogada" : /suspend/i.test(v) ? "Suspendida" : /precedente/i.test(v) ? "Precedente judicial" : /documento de política/i.test(v) ? "Documento de política" : /por confirmar|verificar/i.test(v) ? "Vigencia por confirmar" : /modific|reformas|compilad|incorporad/i.test(v) ? "Vigente con modificaciones o compilada" : "Vigente";
const NIVELES = ["Internacional","Constitucional","Legal","Reglamentario","Acto administrativo","CONPES","Jurisprudencia","Departamental"];
const nomLinea = n => (LINEAS.find(l => l.n === n) || {}).nombre || "Línea " + n;
function filtrarNorm() {
  const q = ($("#nq")?.value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const f = {niv: $("#nniv").value, tema: $("#ntema").value, lin: $("#nlin").value, ver: $("#nver").value, vig: $("#nvig").value};
  let k = 0;
  $$("#nlista details.nrm").forEach(d => {
    const ok = (!q || d.dataset.txt.includes(q)) && (!f.niv || d.dataset.niv === f.niv) && (!f.tema || d.dataset.tema.split("|").includes(f.tema)) &&
      (!f.lin || d.dataset.lin.split(",").includes(f.lin)) && (!f.ver || d.dataset.ver === f.ver) && (!f.vig || d.dataset.vig === f.vig);
    d.hidden = !ok; if (ok) k++;
  });
  $$("#nlista .ngrupo").forEach(g => g.hidden = !g.querySelector("details.nrm:not([hidden])"));
  $("#ncount").textContent = `${k} de ${NORMOGRAMA.length} registros`;
}
function exportarNormograma() {
  descargarCSV("normograma_narp_santander.csv", [["id","nivel","tipo","norma","fecha","titulo","vigencia","modificaciones_y_relaciones","relevancia_santander","lineas","verificacion","fecha_verificacion","fuente"],
    ...NORMOGRAMA.map(n => [n.id, n.nivel, n.tipo, n.norma, n.fecha, n.titulo, n.vigencia, n.cambios.map(c => `${c.t}: ${c.n}${c.d ? " (" + c.d + ")" : ""}`).join(" | "), n.santander, n.lineas.join(" "), n.verif, n.fechaVerif, n.fuente])]);
}
V.m17 = () => {
  const NG = window.NORMOGRAMA || [];
  const temas = [...new Set(NG.flatMap(n => n.temas))].sort();
  const vigs = [...new Set(NG.map(n => vigGrupo(n.vigencia)))];
  const norm = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const conCambios = NG.filter(n => n.cambios.some(c => /modific|sustitu|subrog|adicion|derog|inexequ|suspend/i.test(c.t))).length;
  const sel = (id, lbl, ops, fmtOp = o => o) => `<label>${lbl}<select id="${id}"><option value="">Todos</option>${ops.map(o => `<option value="${esc(String(o))}">${esc(fmtOp(o))}</option>`).join("")}</select></label>`;
  const verPill = v => v === "verificada" ? `<span class="pill ok" title="Título, fecha y notas leídos en la fuente oficial enlazada">✔ verificada</span>` : v === "identificada" ? `<span class="pill amarillo" title="La fuente oficial confirma que existe; texto no leído">◐ identificada</span>` : `<span class="pill rojo">pendiente</span>`;
  const vigCls = g => ({"Vigente": "sem-verde", "Vigente con modificaciones o compilada": "sem-verde", "Precedente judicial": "sem-gris", "Documento de política": "sem-gris", "Vigencia por confirmar": "sem-amarillo", "Suspendida": "sem-amarillo", "Sin efectos o subrogada": "sem-rojo"})[g] || "sem-gris";
  const item = n => { const g = vigGrupo(n.vigencia);
    return `<details class="nrm" id="${n.id}" data-niv="${esc(n.nivel)}" data-tema="${esc(n.temas.join("|"))}" data-lin="${n.lineas.join(",")}" data-ver="${n.verif}" data-vig="${esc(g)}"
      data-txt="${esc(norm([n.norma, n.tipo, n.titulo, n.objeto, n.vigencia, n.santander, n.nota, ...n.cambios.map(c => c.t + " " + c.n + " " + (c.d || ""))].join(" ")))}">
      <summary><span class="nid">${n.id}</span><span class="ntit"><b>${esc(n.norma)}</b><br><span class="nota">${esc(n.titulo)}</span></span>
        <span class="nmeta"><span class="sem ${vigCls(g)}">${esc(g)}</span>${n.cambios.length ? `<span class="pill" title="Modificaciones, reglamentaciones y relaciones">${n.cambios.length} relación${n.cambios.length > 1 ? "es" : ""}</span>` : ""}</span></summary>
      <div class="nbody">
        <dl class="ficha"><dt>Tipo</dt><dd>${esc(n.tipo)} · ${esc(n.nivel)}</dd>
        <dt>Fecha</dt><dd>${esc(n.fecha)}${n.publicacion ? " · " + esc(n.publicacion) : ""}</dd>
        <dt>Contenido relevante</dt><dd>${esc(n.objeto)}</dd>
        <dt>Estado de vigencia</dt><dd>${esc(n.vigencia)}</dd>
        ${n.santander ? `<dt>Aplicación en Santander</dt><dd>${esc(n.santander)}</dd>` : ""}
        <dt>Líneas de la política</dt><dd>${n.lineas.map(l => `<span class="chip">${l}. ${esc(nomLinea(l))}</span>`).join(" ") || "—"}</dd>
        <dt>Temas</dt><dd>${n.temas.map(esc).join(" · ")}</dd></dl>
        ${n.cambios.length ? `<h4>Modificaciones, reglamentaciones y relaciones</h4><ol class="cadena">${n.cambios.map(c => `<li><span class="ctipo">${esc(c.t)}</span> <b>${esc(c.n)}</b>${c.d ? `<br><span class="nota">${esc(c.d)}</span>` : ""}</li>`).join("")}</ol>` : `<p class="nota">La fuente consultada no registra modificaciones.</p>`}
        ${n.nota ? `<p class="aviso">${esc(n.nota)}</p>` : ""}
        <p class="fuentes">${verPill(n.verif)} · corte ${esc(n.fechaVerif)} · Fuente: <a href="${esc(n.fuente)}" target="_blank" rel="noopener noreferrer">${esc(n.fuenteN)}</a></p>
      </div></details>`; };
  const novedades = NG.filter(n => n.fecha >= "2026");
  return `<div class="aviso">Compilación de normas, documentos CONPES y jurisprudencia sobre los derechos de las comunidades negras, afrocolombianas, raizales y palenqueras, con su cadena de modificaciones. Corte: <b>17 de diciembre de 2026</b>. Cada registro enlaza su fuente oficial. Es un instrumento de consulta: antes de fundamentar un acto administrativo, confirme el texto vigente en SUIN-Juriscol o en el Diario Oficial.</div>
  <div class="grid kpis">${[["Registros", NG.length], ["Verificados en fuente oficial", NG.filter(n => n.verif === "verificada").length], ["Con modificaciones registradas", conCambios], ["Departamentales (Santander)", NG.filter(n => n.nivel === "Departamental").length]].map(([l, v]) => `<div class="kpi"><span>${l}</span><strong>${v}</strong></div>`).join("")}</div>
  ${card("Novedades 2026 que afectan a Santander", `<ul class="alertas">${novedades.map(n => `<li class="${/suspend/i.test(n.vigencia + n.objeto) ? "al-rojo" : "al-amarillo"}"><a href="#${n.id}" class="lnk" data-nrm="${n.id}">${esc(n.norma)}</a>: ${esc(n.santander || n.titulo)}</li>`).join("")}</ul>`)}
  <section class="card"><h3>Consultar</h3>
    <div class="row nfil"><label class="nq">Buscar<input id="nq" type="search" placeholder="Ej.: consulta previa, Ley 70, cátedra, consultiva…" autocomplete="off"></label>
      ${sel("nniv", "Nivel", NIVELES.filter(x => NG.some(n => n.nivel === x)))}${sel("ntema", "Tema", temas)}${sel("nlin", "Línea", LINEAS.map(l => l.n), o => o + ". " + nomLinea(o))}
      ${sel("nvig", "Vigencia", vigs)}${sel("nver", "Verificación", ["verificada", "identificada"])}</div>
    <div class="row"><span id="ncount" class="nota">${NG.length} de ${NG.length} registros</span><button class="btn sec" id="nabrir">Expandir todo</button><button class="btn sec" id="ncerrar">Contraer todo</button><button class="btn sec" id="nexp">Exportar CSV</button></div>
  </section>
  <div id="nlista">${NIVELES.map(nv => { const xs = NG.filter(n => n.nivel === nv); return xs.length ? `<section class="ngrupo"><h3>${nv} <span class="nota">(${xs.length})</span></h3>${xs.map(item).join("")}</section>` : ""; }).join("")}</div>
  ${card("Fuentes oficiales consultadas", `<ul>${(window.NORMOGRAMA_FUENTES || []).map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a></li>`).join("")}</ul>
    <p class="nota">Pendientes de verificar en fuente oficial: texto completo de la Ordenanza 065 de 2009 y del Decreto departamental 166 de 2018; número de la ordenanza del PDD 2024-2027; Decreto 627 de 2026; ficha oficial de la Ley 22 de 1981; Ordenanzas 036 de 2014 y 023 de 2019, que solo aparecen en fuentes secundarias y cuyo objeto no se ha confirmado, por lo que no se incluyen.</p>`)}`;
};
