// Presentazione per il prof. Giuseppi (10 slide, solo i temi del corso di Automazione).
// Scritta da Claude il 6 dicembre 2026. Numeri presi da: relazione/05-06, analisi/guadagni-platania.md,
// docs/protocollo.md, firmware/src/palombaro/principale.cpp, diario del 5 dicembre (4.4, 4.5, M4).
//
// Uso (pptxgenjs non è nel progetto: va installato in una cartella a parte, vedi README.md):
//   NODE_PATH=<cartella>/node_modules node docs/presentazione/crea-presentazione.cjs
// Scrive docs/presentazione/palombaro-presentazione.pptx e, se trova lo script del tema, applica i colori.
"use strict";
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");

const QUI = __dirname;
const RADICE = path.resolve(QUI, "..", "..");
const USCITA = path.join(QUI, "palombaro-presentazione.pptx");
const FIG_SCHIACCIA = path.join(RADICE, "analisi/gemello-f4/platania/senza-onoff/figure/scenario_schiaccia.png");
const DATI_M4 = path.join(QUI, "m4-pid.json"); // [t_s, quota_cm, quota_voluta_cm] a passi di 0,5 s

// ---------- tema: bordeaux delle slide del corso, crema, blu dell'acqua ----------
const THEME = {
  name: "Palombaro Automazione",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "231F20", lt1: "FFFFFF", dk2: "82232F", lt2: "F6F1EA",
    accent1: "82232F", accent2: "1F6F8B", accent3: "C08A2B", accent4: "6E6A67",
    accent5: "E4D8CA", accent6: "2F7D4E", hlink: "1F6F8B", folHlink: "6E6A67",
  },
};
const HEX = THEME.colors; // solo per le opzioni che accettano solo esadecimale (griglie, ombre)

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9"; // 10 × 5,625 pollici
pres.author = "Gabriele Caruso";
pres.title = "Palombaro di Cartesio controllato";
pres.subject = "Automazione, prof. Alessandro Giuseppi";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

// ---------- layout ----------
const PIEDE = "Automazione · prof. A. Giuseppi · Palombaro di Cartesio controllato";

pres.defineSlideMaster({
  title: "TITOLO",
  background: { color: C.accent1 },
  objects: [
    { placeholder: { options: { name: "titolo", type: "title", x: 0.6, y: 1.35, w: 5.6, h: 1.5, fontSize: 36, bold: true, align: "left", color: C.background1, valign: "bottom", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "sottotitolo", type: "body", x: 0.6, y: 2.95, w: 5.4, h: 0.9, fontSize: 16, color: C.background2, valign: "top", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "autore", type: "body", x: 0.6, y: 4.55, w: 5.6, h: 0.5, fontSize: 11, color: C.accent5, valign: "top", margin: 0 }, text: "" } },
  ],
});

pres.defineSlideMaster({
  title: "CONTENUTO",
  background: { color: C.background2 },
  margin: [0.4, 0.5, 0.45, 0.5],
  objects: [
    { line: { x: 0.5, y: 5.22, w: 9.0, h: 0, line: { color: C.accent5, width: 0.75 } } },
    { text: { text: PIEDE, options: { x: 0.5, y: 5.26, w: 7.5, h: 0.25, fontSize: 8, color: C.accent4, margin: 0 } } },
    { placeholder: { options: { name: "modulo", type: "body", x: 0.5, y: 0.22, w: 9.0, h: 0.25, fontSize: 9, bold: true, color: C.accent2, charSpacing: 1.5, margin: 0 }, text: "" } },
    { placeholder: { options: { name: "titolo", type: "title", x: 0.5, y: 0.45, w: 9.0, h: 0.6, fontSize: 24, bold: true, align: "left", color: C.accent1, valign: "top", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 9.05, y: 5.26, w: 0.45, h: 0.25, fontSize: 8, color: C.accent4, align: "right" },
});

pres.defineSlideMaster({
  title: "CHIUSURA",
  background: { color: C.accent1 },
  objects: [
    { placeholder: { options: { name: "titolo", type: "title", x: 0.6, y: 0.4, w: 8.8, h: 0.7, fontSize: 28, bold: true, align: "left", color: C.background1, valign: "top", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 9.05, y: 5.26, w: 0.45, h: 0.25, fontSize: 8, color: C.accent5, align: "right" },
});

// ---------- piccoli aiuti (ogni chiamata crea oggetti nuovi: pptxgenjs modifica le opzioni) ----------
function testo(slide, t, o) {
  slide.addText(t, { isTextBox: true, margin: 0, color: C.text1, fontSize: 12, valign: "top", ...o });
}
function riquadro(slide, nome, x, y, w, h, colore, bordo) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    objectName: nome, x, y, w, h, rectRadius: 0.06,
    fill: { color: colore }, line: bordo ? { color: bordo, width: 1 } : { type: "none" },
  });
}
function freccia(slide, x1, y1, x2, y2, colore = C.accent4, tratteggio) {
  const x = Math.min(x1, x2), y = Math.min(y1, y2);
  slide.addShape(pres.shapes.LINE, {
    x, y, w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
    flipH: x2 < x1, flipV: y2 < y1,
    line: { color: colore, width: 1.25, endArrowType: "triangle", dashType: tratteggio ? "dash" : "solid" },
  });
}
function numeroGrande(slide, x, y, w, valore, etichetta, colore = C.accent1) {
  testo(slide, valore, { x, y, w, h: 0.55, fontFace: THEME.headFontFace, fontSize: 30, bold: true, color: colore });
  testo(slide, etichetta, { x, y: y + 0.55, w, h: 0.45, fontSize: 10, color: C.accent4 });
}
function puntoElenco(righe, dimensione = 12) {
  return righe.map((r, i) => {
    const pezzi = Array.isArray(r) ? r : [{ text: r }];
    return pezzi.map((p, j) => ({
      text: p.text,
      options: {
        ...(p.options || {}),
        ...(j === 0 ? { bullet: { indent: 12 }, paraSpaceAfter: 5 } : {}),
        ...(j === pezzi.length - 1 && i < righe.length - 1 ? { breakLine: true } : {}),
        fontSize: dimensione,
      },
    }));
  }).flat();
}
const B = (t) => ({ text: t, options: { bold: true } });
const T = (t) => ({ text: t });

function dimensioniPng(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

// =====================================================================================
// 1 · Titolo
pres.addSection({ title: "Il progetto" });
{
  const s = pres.addSlide({ masterName: "TITOLO", sectionTitle: "Il progetto" });
  s.addText("Palombaro di Cartesio controllato", { placeholder: "titolo" });
  s.addText("Controllo in cascata su ESP32, quota da telecamera e supervisore a eventi discreti", { placeholder: "sottotitolo" });
  s.addText("Gabriele Caruso · Automazione, prof. Alessandro Giuseppi · dicembre 2026", { placeholder: "autore" });

  // bottiglia stilizzata: acqua, palombaro, quota voluta
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: "collo", x: 7.55, y: 0.75, w: 0.5, h: 0.45, rectRadius: 0.05, fill: { color: C.background1, transparency: 80 }, line: { color: C.background1, width: 1.5 } });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: "bottiglia", x: 6.9, y: 1.15, w: 1.8, h: 3.9, rectRadius: 0.3, fill: { color: C.background1, transparency: 88 }, line: { color: C.background1, width: 1.5 } });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: "acqua", x: 6.98, y: 1.6, w: 1.64, h: 3.37, rectRadius: 0.25, fill: { color: C.accent2, transparency: 25 }, line: { type: "none" } });
  s.addShape(pres.shapes.LINE, { objectName: "quota voluta", x: 6.6, y: 2.9, w: 2.4, h: 0, line: { color: C.accent3, width: 1.5, dashType: "dash" } });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { objectName: "palombaro", x: 7.6, y: 2.62, w: 0.4, h: 0.56, rectRadius: 0.18, fill: { color: C.background1 }, line: { type: "none" } });
  s.addShape(pres.shapes.RECTANGLE, { objectName: "bolla", x: 7.66, y: 2.68, w: 0.28, h: 0.2, fill: { color: C.accent5 }, line: { type: "none" } });
  testo(s, "quota voluta", { x: 8.75, y: 2.65, w: 1.1, h: 0.25, fontSize: 9, color: C.accent3, italic: true });
  testo(s, "pressione dalla siringa", { x: 6.7, y: 0.35, w: 2.4, h: 0.25, fontSize: 9, color: C.accent5, italic: true, align: "center" });
  s.addNotes("Un diavoletto di Cartesio in una bottiglia da 1,5 litri, tenuto a una quota scelta da un controllore in retroazione. La sola grandezza che posso comandare è la pressione nella bottiglia, con una siringa mossa da un servo. In questa presentazione porto solo le parti che riguardano il corso: architettura, real-time, PID digitali e supervisore a eventi discreti.");
}

// 2 · Il problema
{
  const s = pres.addSlide({ masterName: "CONTENUTO", sectionTitle: "Il progetto" });
  s.addText("IL PROBLEMA", { placeholder: "modulo" });
  s.addText("Tenere fermo un oggetto che da solo non sta fermo", { placeholder: "titolo" });
  testo(s, puntoElenco([
    [B("Un solo ingresso: "), T("la pressione nella bottiglia (siringa da 20 ml mossa dal servo MG996R).")],
    [B("Equilibrio instabile: "), T("se il palombaro scende, la bolla si comprime e scende ancora. Polo reale a +0,35 rad/s.")],
    [B("Due misure, due velocità: "), T("pressione dal BMP280 a 100 Hz, quota dalla telecamera dell'iPhone a 30 fps con circa 175 ms di ritardo.")],
    [B("Confronto richiesto: "), T("On-Off, PID su un anello, PID in cascata.")],
  ], 13), { x: 0.5, y: 1.3, w: 4.6, h: 3.6 });

  testo(s, "Criteri di successo (fissati a inizio progetto)", { x: 5.5, y: 1.3, w: 4.0, h: 0.3, fontSize: 11, bold: true, color: C.accent4 });
  const criteri = [
    ["< 5 mm", "RMS della quota a regime, su 3 quote"],
    ["< 10 s", "assestamento dopo un gradino di 5 cm"],
    ["< 20 %", "sovraelongazione dello stesso gradino"],
    ["SAFE", "a ogni guasto: stantuffo spinto, P1 a fondo"],
  ];
  criteri.forEach(([v, e], i) => {
    const x = 5.5 + (i % 2) * 2.05, y = 1.7 + Math.floor(i / 2) * 1.55;
    riquadro(s, "criterio " + (i + 1), x, y, 1.9, 1.38, C.background1, C.accent5);
    numeroGrande(s, x + 0.15, y + 0.15, 1.65, v, e, i === 3 ? C.accent2 : C.accent1);
  });
  s.addNotes("L'impianto è instabile ad anello aperto: senza controllo il palombaro va a fondo o in superficie. I criteri sono quelli del foglio consegnato a inizio progetto; il disturbo (bottiglia schiacciata) va recuperato in meno di 10 secondi.");
}

// 3 · Architettura a livelli
pres.addSection({ title: "Architettura e real-time" });
{
  const s = pres.addSlide({ masterName: "CONTENUTO", sectionTitle: "Architettura e real-time" });
  s.addText("ARCHITETTURE DI CONTROLLO", { placeholder: "modulo" });
  s.addText("Tre livelli, come nella piramide dell'automazione", { placeholder: "titolo" });
  const livelli = [
    { nome: "SUPERVISIONE E HMI", dove: "Mac · Python/OpenCV", cosa: "visione della quota, dashboard, registrazione, campagna di prove", x: 1.45, w: 3.6, col: C.accent2 },
    { nome: "CONTROLLO", dove: "ESP32 · FreeRTOS", cosa: "PI della pressione, PID della quota, supervisore a stati", x: 0.95, w: 4.6, col: C.accent1 },
    { nome: "CAMPO", dove: "sensori e attuatori", cosa: "BMP280 (I²C) · servo MG996R (PWM) · siringa · iPhone 15 Pro", x: 0.5, w: 5.5, col: C.accent4 },
  ];
  livelli.forEach((l, i) => {
    const y = 1.3 + i * 1.25;
    riquadro(s, "livello " + l.nome, l.x, y, l.w, 1.08, l.col);
    testo(s, l.nome, { x: l.x + 0.2, y: y + 0.12, w: l.w - 0.4, h: 0.25, fontSize: 11, bold: true, color: C.background1, charSpacing: 1 });
    testo(s, l.dove, { x: l.x + 0.2, y: y + 0.38, w: l.w - 0.4, h: 0.25, fontSize: 10, italic: true, color: C.background2 });
    testo(s, l.cosa, { x: l.x + 0.2, y: y + 0.62, w: l.w - 0.4, h: 0.4, fontSize: 10.5, color: C.background1 });
  });
  testo(s, "Cosa passa fra i livelli", { x: 6.4, y: 1.3, w: 3.1, h: 0.3, fontSize: 12, bold: true, color: C.accent1 });
  testo(s, puntoElenco([
    [B("Mac → ESP32: "), T("la quota a ogni fotogramma, con la sua età in ms; comandi di stato e guadagni.")],
    [B("ESP32 → Mac: "), T("telemetria a 100 Hz (pressione, servo, stato) e ogni cambio di stato col motivo.")],
    [B("Seriale USB, "), T("righe con checksum: una riga rovinata si scarta, non si interpreta.")],
    [B("Il controllo sta sull'ESP32: "), T("se il Mac tace per 2 s la scheda va in SAFE da sola.")],
  ], 11), { x: 6.4, y: 1.65, w: 3.1, h: 3.4 });
  s.addNotes("Il Mac fa solo supervisione e interfaccia: se si blocca, il livello di controllo se ne accorge e porta l'impianto in sicurezza. Gli anelli girano sull'ESP32 perché lì il periodo è garantito; sul Mac il tempo di risposta non lo è.");
}

// 4 · Task real-time
{
  const s = pres.addSlide({ masterName: "CONTENUTO", sectionTitle: "Architettura e real-time" });
  s.addText("SISTEMI REAL-TIME E SCHEDULING", { placeholder: "modulo" });
  s.addText("Due task periodici armonici in un solo ciclo da 10 ms", { placeholder: "titolo" });
  const intest = { bold: true, color: C.background1, fill: { color: C.accent1 }, fontSize: 10.5 };
  const riga = (cells) => cells.map((c) => ({ text: c, options: { fontSize: 10.5, color: C.text1 } }));
  s.addTable([
    [{ text: "Task", options: intest }, { text: "Periodo", options: intest }, { text: "Classe", options: intest }, { text: "Se manca il dato", options: intest }],
    riga(["τ1 anello della pressione: BMP280, PI, rampa del servo, telemetria", "10 ms", "hard", "sensore muto → SAFE"]),
    riga(["τ2 anello della quota: PID + equilibrio p0 + ρg·h", "30 ms (1 ciclo su 3)", "soft", "quota vecchia 2,5 s → SAFE"]),
    riga(["comandi dal Mac", "a evento, letti nel ciclo", "soft", "Mac muto 2 s → SAFE"]),
  ], { x: 0.5, y: 1.3, w: 5.6, colW: [2.75, 1.05, 0.6, 1.2], border: { type: "solid", color: HEX.accent5, pt: 0.75 }, fill: { color: C.background1 }, valign: "middle", margin: 0.06 });

  riquadro(s, "utilizzazione", 6.45, 1.3, 3.05, 3.65, C.background1, C.accent5);
  testo(s, "Fattore di utilizzazione", { x: 6.65, y: 1.42, w: 2.7, h: 0.3, fontSize: 11, bold: true, color: C.accent4 });
  testo(s, "U ≤ 0,185", { x: 6.65, y: 1.75, w: 2.7, h: 0.6, fontFace: THEME.headFontFace, fontSize: 32, bold: true, color: C.accent1 });
  testo(s, "tempo di calcolo del ciclo misurato sulla scheda: massimo 1,85 ms, medio 1,25 ms su 10 ms", { x: 6.65, y: 2.4, w: 2.7, h: 0.6, fontSize: 10, color: C.accent4 });
  testo(s, puntoElenco([
    [T("Periodi 10 e 30 ms: "), B("relazione armonica"), T(", con RMPO schedulabile fino a U = 1.")],
    [T("Anche senza armonia: U ≤ 0,185 < "), B("U"), { text: "lsm", options: { subscript: true } }, T(" = 2(√2 − 1) ≈ 0,83.")],
    [T("Ritardo della quota: "), B("l'età viaggia col dato"), T(", la scheda sa quanto è vecchia.")],
  ], 10.5), { x: 6.65, y: 3.05, w: 2.75, h: 1.85 });

  testo(s, "Realizzazione: un task FreeRTOS risvegliato ogni 10 ms (vTaskDelayUntil), cioè un esecutivo ciclico; τ2 gira nei cicli multipli di 3. Il tempo di calcolo e lo scarto del periodo arrivano al Mac nella riga A, una volta al secondo.", { x: 0.5, y: 3.1, w: 5.6, h: 1.0, fontSize: 10.5, color: C.accent4, italic: true });
  s.addNotes("Il ciclo da 10 ms contiene tutto: lettura dei messaggi, sensore, controllori, regole di sicurezza e telemetria. Il tempo di calcolo è misurato dal firmware stesso, non stimato. Con periodi 10 e 30 ms i task sono armonici, quindi con Rate Monotonic il limite è U = 1; anche usando il limite generale per due task siamo molto sotto. L'anello della quota è soft: un fotogramma perso non è un guasto, lo diventa solo se la quota resta vecchia per 2,5 secondi.");
}

// 5 · Latenza
{
  const s = pres.addSlide({ masterName: "CONTENUTO", sectionTitle: "Architettura e real-time" });
  s.addText("SISTEMI REAL-TIME · RITARDI", { placeholder: "modulo" });
  s.addText("Il ritardo della telecamera pesa più della frequenza", { placeholder: "titolo" });
  const catena = ["iPhone", "Wi-Fi (Continuity)", "OpenCV sul Mac", "seriale USB", "ESP32"];
  catena.forEach((c, i) => {
    const x = 0.5 + i * 1.12;
    riquadro(s, "catena " + c, x, 1.35, 0.98, 0.62, i === 4 ? C.accent1 : C.background1, C.accent5);
    testo(s, c, { x: x + 0.05, y: 1.35, w: 0.88, h: 0.62, fontSize: 9.5, align: "center", valign: "middle", bold: i === 4, color: i === 4 ? C.background1 : C.text1 });
    if (i < 4) freccia(s, x + 0.98, 1.66, x + 1.12, 1.66);
  });
  testo(s, [{ text: "≈ 175 ms", options: { bold: true, color: C.accent1, fontSize: 20, fontFace: THEME.headFontFace } }, { text: "  dal fotogramma al controllore a 30 fps (156 ms a 60 fps)", options: { fontSize: 11, color: C.accent4 } }], { x: 0.5, y: 2.15, w: 5.5, h: 0.45, valign: "middle" });
  testo(s, puntoElenco([
    [T("Il ritardo puro toglie fase: "), B("da 60 a 30 fps si perdono 2–3° di margine"), T(" e circa 1 dB.")],
    [T("Con 39° la cascata resta stabile a 30 fps: "), B("si lavora a 30 fps"), T(" finché l'iPhone non torna a 60.")],
    [T("Il valore di 175 ms è stimato: la prova 5.6 lo misura. Ogni 25 ms in più costano circa 2°.")],
  ], 11.5), { x: 0.5, y: 2.75, w: 5.4, h: 2.3 });

  s.addChart(pres.charts.BAR, [
    { name: "60 fps", labels: ["Cascata", "PID su un anello"], values: [41, 41] },
    { name: "30 fps", labels: ["Cascata", "PID su un anello"], values: [39, 38] },
  ], {
    objectName: "margini di fase", x: 6.2, y: 1.3, w: 3.3, h: 3.75, barDir: "col", barGapWidthPct: 60,
    chartColors: [HEX.accent5, HEX.accent1],
    showTitle: true, title: "Margine di fase (°), modello lineare", titleFontSize: 11, titleColor: HEX.dk1, titleFontFace: "+mn-lt",
    showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 10, dataLabelColor: HEX.dk1, dataLabelFontFace: "+mn-lt",
    showLegend: true, legendPos: "b", legendFontSize: 10, legendFontFace: "+mn-lt", legendColor: HEX.accent4,
    valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 50, valGridLine: { style: "none" },
    catAxisLabelColor: HEX.accent4, catAxisLabelFontSize: 10, catAxisLabelFontFace: "+mn-lt", catGridLine: { style: "none" },
  });
  s.addNotes("La catena della misura della quota passa per il Wi-Fi e per il Mac: è la parte lenta e non deterministica del sistema. Il margine di fase viene dal modello lineare linearizzato a Platania, con il polo instabile a 0,35 rad/s. Il ritardo vero sarà misurato nella prova 5.6.");
}

// 6 · PID digitale in cascata
pres.addSection({ title: "Controllo" });
{
  const s = pres.addSlide({ masterName: "CONTENUTO", sectionTitle: "Controllo" });
  s.addText("CONTROLLO A LIVELLO DI CAMPO · PID DIGITALI", { placeholder: "modulo" });
  s.addText("Cascata: il PID della quota sceglie la pressione, il PI la insegue", { placeholder: "titolo" });

  // schema a blocchi
  const yb = 1.55, hb = 0.55;
  const blocco = (nome, x, w, col = C.background1, colTesto = C.text1) => {
    riquadro(s, "blocco " + nome, x, yb, w, hb, col, C.accent5);
    testo(s, nome, { x, y: yb, w, h: hb, fontSize: 9.5, align: "center", valign: "middle", color: colTesto, bold: col !== C.background1 });
  };
  const somma = (x) => {
    s.addShape(pres.shapes.OVAL, { objectName: "nodo", x, y: yb + 0.15, w: 0.25, h: 0.25, fill: { color: C.background1 }, line: { color: C.accent4, width: 1 } });
    testo(s, "Σ", { x, y: yb + 0.15, w: 0.25, h: 0.25, fontSize: 9, align: "center", valign: "middle" });
  };
  const ym = yb + hb / 2;
  testo(s, "h voluta", { x: 0.45, y: ym - 0.3, w: 0.7, h: 0.22, fontSize: 9, color: C.accent4 });
  freccia(s, 0.45, ym, 0.75, ym);
  somma(0.75);
  freccia(s, 1.0, ym, 1.15, ym);
  blocco("PID quota · 30 Hz", 1.15, 1.35, C.accent1, C.background1);
  freccia(s, 2.5, ym, 2.75, ym);
  testo(s, "+ p0 + ρg·h", { x: 2.25, y: yb - 0.42, w: 1.0, h: 0.22, fontSize: 9, color: C.accent3, bold: true, align: "center" });
  freccia(s, 2.87, yb - 0.2, 2.87, yb + 0.15, C.accent3);
  somma(2.75);
  testo(s, "p voluta", { x: 3.0, y: ym - 0.3, w: 0.6, h: 0.22, fontSize: 9, color: C.accent4 });
  freccia(s, 3.0, ym, 3.45, ym);
  somma(3.45);
  freccia(s, 3.7, ym, 3.85, ym);
  blocco("PI pressione · 100 Hz", 3.85, 1.4, C.accent1, C.background1);
  freccia(s, 5.25, ym, 5.4, ym);
  blocco("servo + siringa", 5.4, 1.1);
  freccia(s, 6.5, ym, 6.65, ym);
  blocco("bottiglia", 6.65, 0.9);
  freccia(s, 7.55, ym, 7.7, ym);
  blocco("palombaro", 7.7, 0.95);
  freccia(s, 8.65, ym, 9.45, ym);
  testo(s, "h", { x: 9.25, y: ym - 0.3, w: 0.2, h: 0.22, fontSize: 9, color: C.accent4 });
  // anello interno: dalla bottiglia (BMP280) al nodo della pressione
  s.addShape(pres.shapes.LINE, { x: 7.1, y: yb + hb, w: 0, h: 0.35, line: { color: C.accent2, width: 1.25 } });
  s.addShape(pres.shapes.LINE, { x: 3.575, y: yb + hb + 0.35, w: 3.525, h: 0, line: { color: C.accent2, width: 1.25 } });
  freccia(s, 3.575, yb + hb + 0.35, 3.575, yb + 0.4, C.accent2);
  testo(s, "BMP280 · 10 ms", { x: 4.7, y: yb + hb + 0.38, w: 1.4, h: 0.22, fontSize: 9, color: C.accent2, bold: true, align: "center" });
  // anello esterno: dal palombaro (telecamera) al primo nodo
  s.addShape(pres.shapes.LINE, { x: 9.0, y: ym, w: 0, h: 0.95, line: { color: C.accent2, width: 1.25, dashType: "dash" } });
  s.addShape(pres.shapes.LINE, { x: 0.875, y: ym + 0.95, w: 8.125, h: 0, line: { color: C.accent2, width: 1.25, dashType: "dash" } });
  freccia(s, 0.875, ym + 0.95, 0.875, yb + 0.4, C.accent2, true);
  testo(s, "telecamera · 30 fps · ≈ 175 ms", { x: 1.6, y: ym + 0.98, w: 2.4, h: 0.22, fontSize: 9, color: C.accent2, bold: true });

  // quattro scelte di realizzazione
  const scelte = [
    ["Discretizzazione", "Tustin sulla derivata filtrata (N = 10 s⁻¹), rettangoli sull'integrale."],
    ["Derivata della misura", "non dell'errore: un gradino del riferimento non dà il «calcio» al servo."],
    ["Anti-windup", "a clamping: l'integrale si ferma quando il servo è ai limiti 26–156°."],
    ["Taratura al banco", "PI 0,03 / 0,2: gradini di ±391 Pa assestati in 0,17–0,20 s, 5–9 % di sovraelongazione."],
  ];
  scelte.forEach(([t, d], i) => {
    const x = 0.5 + i * 2.27;
    riquadro(s, "scelta " + t, x, 3.4, 2.12, 1.6, C.background1, C.accent5);
    testo(s, t, { x: x + 0.15, y: 3.52, w: 1.85, h: 0.28, fontSize: 11, bold: true, color: C.accent1 });
    testo(s, d, { x: x + 0.15, y: 3.85, w: 1.85, h: 1.1, fontSize: 10, color: C.text1 });
  });
  s.addNotes("La quota è una grandezza lenta e misurata male, la pressione è veloce e misurata bene: la cascata separa i due tempi. Il feedforward p0 + rho g h porta subito la pressione vicino all'equilibrio della quota voluta, così il PID corregge solo lo scarto. Guadagni della quota: Kp 475 Pa/cm, Ki 11,9, Kd 400, N = 10.");
}

// 7 · Reiezione del disturbo
{
  const s = pres.addSlide({ masterName: "CONTENUTO", sectionTitle: "Controllo" });
  s.addText("CONTROLLO A LIVELLO DI CAMPO · REIEZIONE DEI DISTURBI", { placeholder: "modulo" });
  s.addText("Perché la cascata: il disturbo si ferma nell'anello interno", { placeholder: "titolo" });
  const dim = dimensioniPng(FIG_SCHIACCIA);
  const w = 5.9, h = w * dim.h / dim.w;
  s.addImage({ path: FIG_SCHIACCIA, x: 0.5, y: 1.3, w, h, altText: "Simulazione: bottiglia schiacciata a 20 s. La cascata scende di 3 mm, il PID su un anello di 15 mm." });
  testo(s, "Gemello Simulink alle condizioni di Platania: bottiglia schiacciata a t = 20 s.", { x: 0.5, y: 1.3 + h + 0.05, w, h: 0.25, fontSize: 9, italic: true, color: C.accent4 });
  numeroGrande(s, 6.75, 1.35, 2.7, "3,2 mm", "spostamento massimo di P1 con la cascata", C.accent2);
  numeroGrande(s, 6.75, 2.4, 2.7, "15,2 mm", "con il PID su un anello, a pari guadagno d'anello", C.accent3);
  testo(s, "Lo schiacciamento alza subito la pressione. Il PI lo vede dal BMP280 in 10 ms e lo compensa; il PID su un anello lo scopre solo dalla telecamera, 175 ms dopo, quando P1 è già partito.", { x: 6.75, y: 3.5, w: 2.75, h: 1.5, fontSize: 11 });
  s.addNotes("È la tesi della prova 5.2: a parità di guadagno d'anello sulla quota, la cascata rigetta i disturbi di pressione cinque volte meglio. Il gemello è ottimista sull'anello della quota, quindi conta il confronto fra controllori, non il numero assoluto. La prova al banco è nella campagna finale.");
}

// 8 · Supervisore
pres.addSection({ title: "Supervisore" });
{
  const s = pres.addSlide({ masterName: "CONTENUTO", sectionTitle: "Supervisore" });
  s.addText("SISTEMI A EVENTI DISCRETI · AUTOMI E RETI DI PETRI", { placeholder: "modulo" });
  s.addText("Un supervisore che porta sempre in SAFE", { placeholder: "titolo" });
  const stato = (nome, x, y, w, col = C.background1, colTesto = C.text1) => {
    riquadro(s, "stato " + nome, x, y, w, 0.5, col, col === C.background1 ? C.accent1 : undefined);
    testo(s, nome, { x, y, w, h: 0.5, fontSize: 10.5, bold: true, align: "center", valign: "middle", color: colTesto });
  };
  stato("MANUALE", 0.5, 2.3, 1.3);
  stato("CALIBRAZIONE", 2.35, 1.4, 1.55);
  stato("HOLD", 4.45, 2.3, 1.1, C.accent1, C.background1);
  stato("TRACKING", 4.3, 1.4, 1.4);
  stato("SAFE", 2.4, 4.15, 1.45, C.accent3, C.background1);
  // transizioni principali
  freccia(s, 1.5, 2.3, 2.35, 1.75); testo(s, "M,CALIBRAZIONE", { x: 0.6, y: 1.9, w: 1.2, h: 0.2, fontSize: 8, color: C.accent4 });
  freccia(s, 3.9, 1.8, 4.45, 2.4); testo(s, "p0 trovato", { x: 3.55, y: 2.15, w: 0.9, h: 0.2, fontSize: 8, color: C.accent4 });
  freccia(s, 4.85, 2.3, 4.85, 1.9); freccia(s, 5.2, 1.9, 5.2, 2.3);
  testo(s, "P · fine profilo", { x: 5.75, y: 1.95, w: 1.0, h: 0.2, fontSize: 8, color: C.accent4 });
  freccia(s, 1.8, 2.55, 4.45, 2.55); testo(s, "M,HOLD (p0 noto)", { x: 1.85, y: 2.6, w: 1.2, h: 0.2, fontSize: 8, color: C.accent4 });
  freccia(s, 4.7, 2.8, 3.6, 4.15, C.accent3); freccia(s, 1.2, 2.8, 2.55, 4.15, C.accent3);
  freccia(s, 3.1, 2.05, 3.1, 4.15, C.accent3);
  freccia(s, 2.4, 4.5, 0.9, 2.8, C.accent1, true);
  testo(s, "M,MANUALE: decide una persona", { x: 0.35, y: 3.75, w: 1.6, h: 0.35, fontSize: 8, color: C.accent1, italic: true });
  testo(s, "guasti: sensore · sovrapressione · Mac muto 2 s · quota vecchia 2,5 s · P1 perso · errore > 6 cm per 5 s", { x: 4.45, y: 3.35, w: 2.0, h: 0.9, fontSize: 9, color: C.accent3, bold: true });

  riquadro(s, "proprietà", 6.6, 1.3, 2.9, 3.75, C.background1, C.accent5);
  testo(s, "Grafo di raggiungibilità della rete di Petri (48 marcature)", { x: 6.78, y: 1.4, w: 2.6, h: 0.45, fontSize: 10.5, bold: true, color: C.accent1 });
  testo(s, puntoElenco([
    "rete 1-limitata, un solo stato marcato",
    "nessun blocco: sempre una transizione abilitata",
    "SAFE raggiungibile da ogni marcatura, in un passo",
    "da SAFE si esce solo verso MANUALE",
    "stati automatici solo con servo attivo; HOLD e TRACKING solo con p0 noto",
    "ogni stato è raggiungibile",
    "da ogni marcatura si torna a MANUALE",
  ], 9.5), { x: 6.78, y: 1.9, w: 2.6, h: 3.1 });
  s.addNotes("L'automa ricopia le regole del firmware. Nella rete di Petri ogni stato è un posto con un solo token e ogni condizione (sensore ok, servo attivo, quota fresca, p0 noto) è una coppia di posti complementari. Le sette proprietà sono verificate in Python sul grafo di raggiungibilità, con test automatici. Dal SAFE si esce solo per decisione di una persona.");
}

// 9 · Risultati al banco
pres.addSection({ title: "Risultati" });
{
  const s = pres.addSlide({ masterName: "CONTENUTO", sectionTitle: "Risultati" });
  s.addText("RISULTATI AL BANCO · 5 DICEMBRE", { placeholder: "modulo" });
  s.addText("Cascata al banco: gradino di 5 cm in 5,5 s, RMS 2,8 mm", { placeholder: "titolo" });
  const dati = JSON.parse(fs.readFileSync(DATI_M4, "utf8"));
  const etichette = dati.map((d) => String(Math.round(d[0])));
  s.addChart(pres.charts.LINE, [
    { name: "quota di P1", labels: etichette, values: dati.map((d) => d[1]) },
    { name: "quota voluta", labels: etichette, values: dati.map((d) => d[2]) },
  ], {
    objectName: "prova M4 PID", x: 0.4, y: 1.25, w: 5.9, h: 3.85,
    chartColors: [HEX.accent2, HEX.accent3], lineSize: 2, lineDataSymbol: "none",
    showTitle: true, title: "Quota (cm) nel tempo (s), PID in cascata", titleFontSize: 11, titleColor: HEX.dk1, titleFontFace: "+mn-lt",
    showLegend: true, legendPos: "b", legendFontSize: 10, legendFontFace: "+mn-lt", legendColor: HEX.accent4,
    valAxisMinVal: 4, valAxisMaxVal: 12, valAxisMajorUnit: 2, valAxisLabelColor: HEX.accent4, valAxisLabelFontSize: 9, valAxisLabelFontFace: "+mn-lt",
    valGridLine: { color: HEX.accent5, size: 0.5 }, catGridLine: { style: "none" },
    catAxisLabelColor: HEX.accent4, catAxisLabelFontSize: 9, catAxisLabelFontFace: "+mn-lt", catAxisLabelFrequency: 20,
  });
  const esiti = [
    ["5,5 s", "assestamento del gradino 5 → 10 cm (criterio < 10 s)"],
    ["17 %", "sovraelongazione (criterio < 20 %)"],
    ["2,8 mm", "RMS a regime (criterio < 5 mm); 86,9 s di fila entro ±1 cm"],
  ];
  esiti.forEach(([v, e], i) => numeroGrande(s, 6.7, 1.3 + i * 1.08, 2.8, v, e, C.accent1));
  testo(s, "Limite: oscillazione lenta di ±4 mm con periodo di 8 s, coerente con il margine più basso a 750 m di quota. Il PD dà 5,2 s, 21 %, 2,2 mm.", { x: 6.7, y: 4.5, w: 2.8, h: 0.65, fontSize: 9, italic: true, color: C.accent4 });
  s.addNotes("Prova della milestone M4, al banco con il supporto stampato del servo, telecamera a 30 fps, firmware 0.3.1. Un solo gradino e una sola quota: la campagna finale ripete tutto su tre quote con tre ripetizioni per controllore.");
}

// 10 · Chiusura
{
  const s = pres.addSlide({ masterName: "CHIUSURA", sectionTitle: "Risultati" });
  s.addText("Cosa c'è e cosa manca alla consegna del 13 dicembre", { placeholder: "titolo" });
  const colonna = (x, titolo, righe, colTitolo) => {
    testo(s, titolo, { x, y: 1.35, w: 4.1, h: 0.35, fontSize: 14, bold: true, color: colTitolo });
    righe.forEach((r, i) => {
      const y = 1.9 + i * 0.78;
      s.addShape(pres.shapes.OVAL, { objectName: titolo + " " + (i + 1), x, y: y + 0.06, w: 0.22, h: 0.22, fill: { color: colTitolo }, line: { type: "none" } });
      testo(s, r, { x: x + 0.38, y, w: 3.75, h: 0.62, fontSize: 13, color: C.background1 });
    });
  };
  colonna(0.6, "Fatto", [
    "architettura a tre livelli, firmware a 100 Hz con U ≤ 0,185",
    "PI della pressione e PID della quota tarati al banco (M4)",
    "supervisore verificato su automa e rete di Petri",
    "gemello Simulink per confrontare gli schemi",
  ], C.accent5);
  colonna(5.2, "Da fare", [
    "campagna finale: On-Off, PID su un anello, cascata, 45 prove",
    "disturbi al banco (bottiglia schiacciata) e inseguimento di un profilo",
    "misura del ritardo della telecamera (prova 5.6)",
    "relazione e video",
  ], C.accent3);
  s.addNotes("Chiudo con lo stato del lavoro. La campagna è pronta come script: alterna i controllori a ogni ripetizione, così la deriva del banco pesa allo stesso modo su tutti.");
}

// ---------- scrittura e tema ----------
(async () => {
  await pres.writeFile({ fileName: USCITA });
  const tema = process.env.APPLY_THEME;
  if (tema) {
    const { applyTheme } = require(tema);
    await applyTheme(USCITA, THEME);
    console.log("tema applicato");
  } else {
    console.log("ATTENZIONE: tema non applicato (manca APPLY_THEME): i colori restano quelli di Office");
  }
  console.log("scritto", USCITA);
})().catch((e) => { console.error(e); process.exit(1); });
