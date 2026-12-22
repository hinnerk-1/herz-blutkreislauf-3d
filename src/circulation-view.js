// Station 3: Animiertes, vereinfachtes Gefäßsystem über der Ganzkörperillustration
// (assets/koerper-kreislauf.jpg – Version mit kurzer Hose) im 2000×1333-Bildkoordinatenraum
// (Ausschnitt viewBox="360 30 1280 1280").
//
// Funktionen:
// - Vollständiger geschlossener Doppelkreislauf (Lungen- + Körperkreislauf mit verzweigten Regionen:
//   Kopf/Gehirn, beide Arme, Rumpf/Organe, beide Beine).
// - Verfolgen eines einzelnen roten Blutkörperchens entlang aller Stationen (wählbare Körperregion).
// - Umschaltbare Farbcodierung: Merkfarben (Rot/Blau) vs. realistische Rottöne (Hell-/Dunkelrot).
// - Gekoppelter Gasaustausch-Detailblick (Lungenkapillare ↔ Lungenbläschen, Körperkapillare ↔ Muskelzelle).

import { CIRCULATION_STATIONS, evaluateCirculationPosition } from './physiology.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, parent = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  if (parent) parent.append(node);
  return node;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixColor(hexA, hexB, t) {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(lerp(r1, r2, t));
  const g = Math.round(lerp(g1, g2, t));
  const b = Math.round(lerp(b1, b2, t));
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Interpoliert entlang einer offenen Punktliste mit fester Parameterverteilung u in [0, 1].
 */
function samplePoints(points, rawU) {
  const u = Math.max(0, Math.min(1, rawU));
  if (points.length === 1) return points[0];
  let total = 0;
  const lens = [];
  for (let i = 0; i < points.length - 1; i++) {
    const d = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
    lens.push(d);
    total += d;
  }
  let target = u * total;
  for (let i = 0; i < lens.length; i++) {
    if (target <= lens[i] || i === lens.length - 1) {
      const f = lens[i] > 0 ? target / lens[i] : 0;
      return [
        lerp(points[i][0], points[i + 1][0], f),
        lerp(points[i][1], points[i + 1][1], f),
      ];
    }
    target -= lens[i];
  }
  return points[points.length - 1];
}

// Die sichtbaren Gefäße und die Bewegung nutzen dieselben Stützpunkte.
const lungRight = [
  [[1006,354],[956,339],[925,356]],
  [[925,356],[915,368],[914,390],[926,405],[942,402]],
  [[942,402],[976,383],[1022,382]],
];
const lungLeft = [
  [[1006,354],[1048,343],[1076,360]],
  [[1076,360],[1086,376],[1086,396],[1074,408],[1058,404]],
  [[1058,404],[1036,392],[1022,382]],
];
const upper = [[982,318],[980,392]];
const lower = [[984,562],[982,476],[980,392]];
const descending = [[1012,336],[1034,316],[1050,324],[1054,364],[1014,466],[1014,550]];

function route(vein, cava, lung, artery, capillaries) {
  const paths = [
    vein, cava, [[980,392],[988,398],[996,412]], [[996,412],[1004,422],[1006,354]],
    ...lung, [[1022,382],[1032,394],[1034,410]], [[1034,410],[1032,422],[1012,336]],
    artery, capillaries,
  ];
  return CIRCULATION_STATIONS.map(({ tStart, tEnd }, i) => ({ tStart, tEnd, pts: paths[i] }));
}

// Runde Richtungswechsel mit denselben Punkten für Gefäß und Blutkörperchen ab.
function rounded(points) {
  const result = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [x,y] = points[i];
    for (const neighbor of [points[i-1], points[i+1]]) {
      result.push([lerp(x,neighbor[0],.22), lerp(y,neighbor[1],.22)]);
    }
  }
  return [...result, points.at(-1)];
}

const legBranch = [1014,658];
const armBranch = [1014,304];

export const BODY_ROUTES = {
  beine: route(rounded([[944,1130],[940,1040],[943,938],[940,845],[944,748],[984,658]]), [[984,658],...lower], lungRight,
    [...descending,...rounded([legBranch,[928,748],[924,845],[927,938],[924,1040],[928,1114]])],
    rounded([[928,1114],[924,1130],[930,1145],[942,1144],[944,1130]])),
  kopf: route([[986,146],[986,226],[982,318]], upper, lungLeft,
    [[1012,336],[1014,304],[1014,226],[1014,142]],
    [[1014,142],[1019,115],[1012,99],[1000,94],[986,99],[980,115],[986,146]]),
  arme: route(rounded([[1220,714],[1188,633],[1167,560],[1150,486],[1141,368],[1106,330],[982,318]]), upper, lungRight,
    [[1012,336],...rounded([armBranch,[1114,307],[1158,352],[1166,482],[1183,556],[1204,629],[1235,708]])],
    rounded([[1235,708],[1245,731],[1237,749],[1223,742],[1220,714]])),
  rumpf: route([[946,566],[984,562]], lower, lungLeft,
    [...descending,[1054,558]], [[1054,558],[1052,574],[1032,585],[1000,590],[968,584],[948,576],[946,566]]),
};

function pointOnRoute(routeKey, u) {
  const segments = BODY_ROUTES[routeKey] || BODY_ROUTES.beine;
  const seg = segments.find(s => u >= s.tStart && u < s.tEnd);
  return samplePoints(seg.pts, (u - seg.tStart) / (seg.tEnd - seg.tStart));
}

/**
 * Erstellt die Ganzkörper-Kreislauf-Ansicht + den gekoppelten Gasaustausch-Detailblick.
 */
export function createCirculationView(bodySvg, gasSvg) {
  bodySvg.setAttribute('viewBox', '360 30 1280 1280');
  bodySvg.replaceChildren();

  const defs = el('defs', {}, bodySvg);
  // Dezente Pfeilmarker für Fließrichtung (sichert Lesbarkeit unabhängig von der Farbe!)
  const mRich = el('marker', {
    id: 'circ-arr-rich', viewBox: '0 0 10 10', refX: '6', refY: '5',
    markerWidth: '4.5', markerHeight: '4.5', orient: 'auto',
  }, defs);
  el('path', { d: 'M1 1.5 L8.5 5 L1 8.5 Z', fill: '#c2362b' }, mRich);

  const mPoor = el('marker', {
    id: 'circ-arr-poor', viewBox: '0 0 10 10', refX: '6', refY: '5',
    markerWidth: '4.5', markerHeight: '4.5', orient: 'auto',
  }, defs);
  const mPoorPath = el('path', { d: 'M1 1.5 L8.5 5 L1 8.5 Z', fill: '#2f5f87' }, mPoor);

  // --- GRUPPE 1: KÖRPERKREISLAUF (Arterien, Kapillarnetze, Venen) ---
  const systemicGroup = el('g', { id: 'circ-systemic' }, bodySvg);
  const poorPaths = [];
  const richPaths = [];
  const capNetPaths = [];

  function addVessel(parent, d, kind, strokeWidth = 7.5) {
    // Feine helle Kontur darunter, damit Gefäße über dem Körperpräparat klar lesbar bleiben
    el('path', {
      d, fill: 'none', stroke: '#fffaf4', 'stroke-width': strokeWidth + 3.2,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: '0.62',
    }, parent);
    const p = el('path', {
      d, fill: 'none',
      stroke: kind === 'rich' ? '#c2362b' : '#2f5f87',
      'stroke-width': strokeWidth,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, parent);
    if (kind === 'rich') richPaths.push(p);
    else poorPaths.push(p);
    return p;
  }

  const pulmonaryGroup = el('g', { id: 'circ-pulmonary' }, bodySvg);
  const heartCoreGroup = el('g', { id: 'circ-heart-core' }, bodySvg);
  const path = pts => 'M' + pts.map(point => point.join(' ')).join(' L');
  const mirror = pts => pts.map(([x,y]) => [2000 - x,y]);

  function capillary(group, pts) {
    // Kleine Querverbindungen innerhalb der Kapillarschlinge.
    const branch = (a,b) => path([samplePoints(pts,a),samplePoints(pts,b)]);
    const d = path(pts) + branch(.12,.88) + branch(.31,.69)
      + path([samplePoints(pts,.18), samplePoints(pts,.51), samplePoints(pts,.81)]);
    capNetPaths.push(el('path', {
      d, fill: 'none', stroke: '#804c63', 'stroke-width': 3.6,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, group));
  }

  function vessel(group, pts, kind, width, arrowIndex) {
    // Nur ein Richtungspfeil je Ast, auch bei vielen Kurvenpunkten.
    addVessel(group, path(pts), kind, width);
    if (arrowIndex) {
      const segment = pts.slice(arrowIndex - 1, arrowIndex + 1);
      const mid = samplePoints(segment, 0.5);
      el('path', {
        d: path([segment[0], mid, segment[1]]), stroke: 'transparent',
        'stroke-width': width, 'marker-mid': 'url(#circ-arr-' + kind + ')',
      }, group);
    }
  }

  for (const [region, segments] of Object.entries(BODY_ROUTES)) {
    const vein = segments[0].pts;
    const artery = segments[9].pts;
    const cap = segments[10].pts;
    const limb = region === 'arme' || region === 'beine';
    const arrow = limb ? 3 : 1;
    vessel(systemicGroup, vein, 'poor', 7, region === 'rumpf' ? null : arrow);
    vessel(systemicGroup, artery, 'rich', 7, region === 'rumpf' ? null : artery.length - arrow);
    capillary(systemicGroup, cap);
    if (limb) {
      const arm = region === 'arme';
      vessel(systemicGroup, [...mirror(vein.slice(0,-1)),vein.at(-1)], 'poor', 7, arrow);
      const fork = arm ? armBranch : legBranch;
      const other = [fork, ...mirror(artery.slice(artery.indexOf(fork) + 1))];
      vessel(systemicGroup, other, 'rich', 7, other.length - arrow);
      capillary(systemicGroup, mirror(cap));
    }
  }
  vessel(systemicGroup, upper, 'poor', 8);
  vessel(systemicGroup, BODY_ROUTES.beine[1].pts, 'poor', 8, 2);
  for (const [artery, cap, vein] of [lungRight, lungLeft]) {
    vessel(pulmonaryGroup, artery, 'poor', 6, 1);
    capillary(pulmonaryGroup, cap);
    vessel(pulmonaryGroup, vein, 'rich', 6, 1);
  }
  for (const i of [2,3,7,8]) {
    vessel(heartCoreGroup, BODY_ROUTES.beine[i].pts, i < 7 ? 'poor' : 'rich', 7);
  }

  // --- GRUPPE 4: RUHIGE BESCHRIFTUNGEN AM RAND (nie über dem Körper, reichlich Rand im 360..1640-Feld) ---
  const labelGroup = el('g', { id: 'circ-labels' }, bodySvg);
  const sideLabels = [
    { x: 684, y: 122, tx: 974, ty: 122, text: 'Kopfkapillaren', sub: 'O₂-Abgabe', anchor: 'end' },
    { x: 684, y: 316, tx: 908, ty: 368, text: 'Lungenkapillaren', sub: 'O₂-Aufnahme', anchor: 'end' },
    { x: 684, y: 424, tx: 976, ty: 396, text: 'Rechte Herzhälfte', sub: 'pumpt zur Lunge', anchor: 'end' },
    { x: 684, y: 572, tx: 940, ty: 572, text: 'Rumpf & Organe', sub: 'Körperkapillaren', anchor: 'end' },
    { x: 684, y: 928, tx: 927, ty: 938, text: 'Körperarterie', sub: 'vom Herzen weg', anchor: 'end' },
    { x: 684, y: 1134, tx: 926, ty: 1134, text: 'Beinkapillaren', sub: 'O₂ an Muskeln', anchor: 'end' },

    { x: 1316, y: 266, tx: 1048, ty: 324, text: 'Aorta', sub: 'Hauptschlagader', anchor: 'start' },
    { x: 1316, y: 374, tx: 1094, ty: 380, text: 'Lungenkreislauf', sub: 'O₂-Aufnahme', anchor: 'start' },
    { x: 1316, y: 470, tx: 1036, ty: 414, text: 'Linke Herzhälfte', sub: 'pumpt in den Körper', anchor: 'start' },
    { x: 1316, y: 730, tx: 1243, ty: 730, text: 'Armkapillaren', sub: 'O₂-Abgabe', anchor: 'start' },
  ];

  for (const lb of sideLabels) {
    const startX = lb.anchor === 'end' ? lb.x + 10 : lb.x - 10;
    el('path', {
      d: `M${startX} ${lb.y - 4} L${lb.tx} ${lb.ty}`,
      fill: 'none', stroke: '#533e2a', 'stroke-width': '1.8', 'stroke-dasharray': '5 4', opacity: '0.78',
    }, labelGroup);
    el('circle', { cx: lb.tx, cy: lb.ty, r: '4.5', fill: '#533e2a', stroke: '#fffaf4', 'stroke-width': '2' }, labelGroup);
    const t = el('text', {
      x: lb.x, y: lb.y, 'text-anchor': lb.anchor, fill: '#282725',
      'font-family': 'Georgia, serif', 'font-size': '31', 'font-weight': '700',
    }, labelGroup);
    t.textContent = lb.text;
    const s = el('text', {
      x: lb.x, y: lb.y + 34, 'text-anchor': lb.anchor, fill: '#6d625a',
      'font-family': 'system-ui, sans-serif', 'font-size': '25', 'font-weight': '600',
    }, labelGroup);
    s.textContent = lb.sub;
  }

  // --- GRUPPE 5: SCHWIMMENDER BLUTSTROM + VERFOLGTES ROTES BLUTKÖRPERCHEN ---
  const flowLayer = el('g', { id: 'circ-cells' }, bodySvg);
  // Begleitende kleine Blutkörperchen entlang aller Hauptäste (zeigen gleichzeitige Versorgung aller Regionen!)
  const ambientCells = [
    { route: 'kopf', offset: 0.12 },
    { route: 'kopf', offset: 0.52 },
    { route: 'kopf', offset: 0.85 },
    { route: 'arme', offset: 0.28 },
    { route: 'arme', offset: 0.76 },
    { route: 'rumpf', offset: 0.42 },
    { route: 'rumpf', offset: 0.90 },
    { route: 'beine', offset: 0.34 },
    { route: 'beine', offset: 0.72 },
  ].map((meta) => ({
    ...meta,
    node: el('circle', { r: '7.5', fill: '#c2362b', stroke: '#fffaf4', 'stroke-width': '2', opacity: '0.82' }, flowLayer),
  }));

  // Das EINZELNE hervorgehobene verfolgte rote Blutkörperchen (klar erkennbarer Fokus-Ring!)
  const trackedGroup = el('g', { id: 'tracked-rbc' }, flowLayer);
  const trackedHalo = el('circle', { r: '26', fill: '#086c68', 'fill-opacity': '0.18', stroke: '#086c68', 'stroke-width': '3.5' }, trackedGroup);
  const trackedBody = el('circle', { r: '14', fill: '#c2362b', stroke: '#fffaf4', 'stroke-width': '3.5' }, trackedGroup);
  const trackedO2 = el('text', {
    x: '0', y: '5', 'text-anchor': 'middle', fill: '#ffffff',
    'font-family': 'system-ui, sans-serif', 'font-size': '11.5', 'font-weight': '800',
  }, trackedGroup);
  trackedO2.textContent = 'O₂';

  // --- GEKOPPELTER GASAUSTAUSCH-DETAILBLICK (Lungenkapillare & Körperkapillare) ---
  gasSvg.setAttribute('viewBox', '0 0 640 164');
  gasSvg.replaceChildren();

  const gDefs = el('defs', {}, gasSvg);
  const gArrO2 = el('marker', { id: 'gas-o2', viewBox: '0 0 10 10', refX: '7', refY: '5', markerWidth: '5', markerHeight: '5', orient: 'auto' }, gDefs);
  el('path', { d: 'M1 1.5 L8.5 5 L1 8.5 Z', fill: '#086c68' }, gArrO2);
  const gArrCO2 = el('marker', { id: 'gas-co2', viewBox: '0 0 10 10', refX: '7', refY: '5', markerWidth: '5', markerHeight: '5', orient: 'auto' }, gDefs);
  el('path', { d: 'M1 1.5 L8.5 5 L1 8.5 Z', fill: '#6d625a' }, gArrCO2);

  // Links: Lungenkapillare ↔ Lungenbläschen
  const lungPanel = el('g', { transform: 'translate(8, 8)' }, gasSvg);
  const lungBox = el('rect', { x: '0', y: '0', width: '304', height: '148', rx: '10', fill: '#fffaf4', stroke: '#c5b7a5', 'stroke-width': '1.5' }, lungPanel);
  el('text', { x: '14', y: '24', fill: '#282725', 'font-family': 'Georgia, serif', 'font-size': '14', 'font-weight': '700' }, lungPanel).textContent = '1. In den Lungenkapillaren';
  el('text', { x: '14', y: '41', fill: '#6d625a', 'font-family': 'system-ui, sans-serif', 'font-size': '11.5' }, lungPanel).textContent = 'Blut nimmt O₂ auf und gibt CO₂ an die Atemluft ab';

  // Lungenbläschen (oben)
  el('rect', { x: '24', y: '52', width: '256', height: '30', rx: '14', fill: '#eef4f3', stroke: '#9ab6b4', 'stroke-width': '1.4' }, lungPanel);
  el('text', { x: '152', y: '71', 'text-anchor': 'middle', fill: '#07534f', 'font-family': 'system-ui, sans-serif', 'font-size': '11.5', 'font-weight': '700' }, lungPanel).textContent = 'Lungenbläschen (Atemluft: viel O₂)';

  // Kapillare (unten, Farbverlauf von sauerstoffarm -> sauerstoffreich)
  const lungCapGrad = el('linearGradient', { id: 'lung-cap-grad', x1: '0%', y1: '0%', x2: '100%', y2: '0%' }, gDefs);
  const lungCapStart = el('stop', { offset: '0%', 'stop-color': '#2f5f87' }, lungCapGrad);
  el('stop', { offset: '100%', 'stop-color': '#c2362b' }, lungCapGrad);
  el('rect', { x: '24', y: '106', width: '256', height: '24', rx: '12', fill: 'url(#lung-cap-grad)', opacity: '0.88' }, lungPanel);
  el('text', { x: '34', y: '122', fill: '#ffffff', 'font-family': 'system-ui, sans-serif', 'font-size': '11', 'font-weight': '700' }, lungPanel).textContent = 'O₂-arm';
  el('text', { x: '270', y: '122', 'text-anchor': 'end', fill: '#ffffff', 'font-family': 'system-ui, sans-serif', 'font-size': '11', 'font-weight': '700' }, lungPanel).textContent = 'O₂-reich →';

  // O2-Pfeil (nach unten ins Blut) & CO2-Pfeil (nach oben in die Atemluft)
  el('path', { d: 'M112 84 L112 104', stroke: '#086c68', 'stroke-width': '2.6', 'marker-end': 'url(#gas-o2)' }, lungPanel);
  el('text', { x: '96', y: '99', 'text-anchor': 'end', fill: '#07534f', 'font-family': 'system-ui, sans-serif', 'font-size': '11.5', 'font-weight': '800' }, lungPanel).textContent = 'O₂';
  el('path', { d: 'M192 104 L192 84', stroke: '#6d625a', 'stroke-width': '2.4', 'marker-end': 'url(#gas-co2)' }, lungPanel);
  el('text', { x: '204', y: '99', fill: '#6d625a', 'font-family': 'system-ui, sans-serif', 'font-size': '11.5', 'font-weight': '700' }, lungPanel).textContent = 'CO₂';
  const lungCellDot = el('circle', { cx: '152', cy: '118', r: '7.5', fill: '#c2362b', stroke: '#fffaf4', 'stroke-width': '2' }, lungPanel);

  // Rechts: Körperkapillare ↔ Muskel-/Körperzelle
  const bodyPanel = el('g', { transform: 'translate(328, 8)' }, gasSvg);
  const bodyBox = el('rect', { x: '0', y: '0', width: '304', height: '148', rx: '10', fill: '#fffaf4', stroke: '#c5b7a5', 'stroke-width': '1.5' }, bodyPanel);
  el('text', { x: '14', y: '24', fill: '#282725', 'font-family': 'Georgia, serif', 'font-size': '14', 'font-weight': '700' }, bodyPanel).textContent = '2. In den Körperkapillaren';
  el('text', { x: '14', y: '41', fill: '#6d625a', 'font-family': 'system-ui, sans-serif', 'font-size': '11.5' }, bodyPanel).textContent = 'Blut gibt O₂ an die Zellen ab und nimmt CO₂ auf';

  // Kapillare (oben, Farbverlauf sauerstoffreich -> sauerstoffarm)
  const bodyCapGrad = el('linearGradient', { id: 'body-cap-grad', x1: '0%', y1: '0%', x2: '100%', y2: '0%' }, gDefs);
  el('stop', { offset: '0%', 'stop-color': '#c2362b' }, bodyCapGrad);
  const bodyCapEnd = el('stop', { offset: '100%', 'stop-color': '#2f5f87' }, bodyCapGrad);
  el('rect', { x: '24', y: '52', width: '256', height: '24', rx: '12', fill: 'url(#body-cap-grad)', opacity: '0.88' }, bodyPanel);
  el('text', { x: '34', y: '68', fill: '#ffffff', 'font-family': 'system-ui, sans-serif', 'font-size': '11', 'font-weight': '700' }, bodyPanel).textContent = 'O₂-reich';
  el('text', { x: '270', y: '68', 'text-anchor': 'end', fill: '#ffffff', 'font-family': 'system-ui, sans-serif', 'font-size': '11', 'font-weight': '700' }, bodyPanel).textContent = 'O₂-arm →';

  // Körpergewebe / Muskelzellen (unten)
  el('rect', { x: '24', y: '102', width: '256', height: '30', rx: '10', fill: '#f3e2d7', stroke: '#b87c68', 'stroke-width': '1.4' }, bodyPanel);
  el('text', { x: '152', y: '121', 'text-anchor': 'middle', fill: '#6d3025', 'font-family': 'system-ui, sans-serif', 'font-size': '11.5', 'font-weight': '700' }, bodyPanel).textContent = 'Körpergewebe / Muskelzellen (brauchen O₂)';

  // O2-Pfeil (ins Gewebe) & CO2-Pfeil (ins Blut)
  el('path', { d: 'M112 78 L112 99', stroke: '#086c68', 'stroke-width': '2.6', 'marker-end': 'url(#gas-o2)' }, bodyPanel);
  el('text', { x: '96', y: '93', 'text-anchor': 'end', fill: '#07534f', 'font-family': 'system-ui, sans-serif', 'font-size': '11.5', 'font-weight': '800' }, bodyPanel).textContent = 'O₂';
  el('path', { d: 'M192 99 L192 78', stroke: '#6d625a', 'stroke-width': '2.4', 'marker-end': 'url(#gas-co2)' }, bodyPanel);
  el('text', { x: '204', y: '93', fill: '#6d625a', 'font-family': 'system-ui, sans-serif', 'font-size': '11.5', 'font-weight': '700' }, bodyPanel).textContent = 'CO₂';
  const bodyCellDot = el('circle', { cx: '152', cy: '64', r: '7.5', fill: '#c2362b', stroke: '#fffaf4', 'stroke-width': '2' }, bodyPanel);

  /**
   * Aktualisiert die gesamte Kreislauf-Ansicht und den Gasaustausch-Detailblick.
   */
  // Auf kleinen Displays die beiden Austauschorte untereinander zeigen.
  new ResizeObserver(([entry]) => {
    if (!entry.contentRect.width) return;
    const stacked = entry.contentRect.width < 540;
    const box = stacked ? '0 0 320 320' : '0 0 640 164';
    if (gasSvg.getAttribute('viewBox') === box) return;
    requestAnimationFrame(() => {
      gasSvg.setAttribute('viewBox', box);
      gasSvg.style.maxHeight = stacked ? '400px' : '';
      bodyPanel.setAttribute('transform', stacked ? 'translate(8, 164)' : 'translate(328, 8)');
    });
  }).observe(gasSvg);

  function update({ u, route = 'beine', filter = 'all', colorMode = 'didactic' }) {
    const info = evaluateCirculationPosition(u);
    const poorColor = colorMode === 'natural' ? '#6e232a' : '#2f5f87';
    const richColor = '#c2362b';
    const capColor = colorMode === 'natural' ? '#922c2a' : '#804c63';

    mPoorPath.setAttribute('fill', poorColor);

    lungCapStart.setAttribute('stop-color', poorColor);
    bodyCapEnd.setAttribute('stop-color', poorColor);

    for (const p of poorPaths) p.setAttribute('stroke', poorColor);
    for (const p of richPaths) p.setAttribute('stroke', richColor);
    for (const c of capNetPaths) c.setAttribute('stroke', capColor);

    // Fokus-Filter (alle / Lungenkreislauf / Körperkreislauf – immer mit sichtbarer Herz-Verbindung!)
    systemicGroup.setAttribute('opacity', filter === 'lunge' ? '0.20' : '1');
    pulmonaryGroup.setAttribute('opacity', filter === 'koerper' ? '0.24' : '1');

    // Verfolgtes einzelnes rotes Blutkörperchen
    const [tx, ty] = pointOnRoute(route, info.u);
    trackedGroup.setAttribute('transform', `translate(${tx.toFixed(1)}, ${ty.toFixed(1)})`);
    const cellColor = mixColor(poorColor, richColor, info.oxygenLevel);
    trackedBody.setAttribute('fill', cellColor);
    trackedO2.textContent = info.oxygenLevel > 0.5 ? 'O₂' : '·';

    // Begleitende Blutkörperchen in allen Körperregionen
    for (const cell of ambientCells) {
      const cu = (info.u + cell.offset) % 1;
      const cInfo = evaluateCirculationPosition(cu);
      const [cx, cy] = pointOnRoute(cell.route, cu);
      cell.node.setAttribute('cx', cx.toFixed(1));
      cell.node.setAttribute('cy', cy.toFixed(1));
      cell.node.setAttribute('fill', mixColor(poorColor, richColor, cInfo.oxygenLevel));
      const dim =
        (filter === 'lunge' && cInfo.inBody) ||
        (filter === 'koerper' && cInfo.inLungs);
      const crowded = Math.hypot(cx - tx, cy - ty) < 38;
      const inChest = cy > 304 && cy < 434 && Math.abs(cx - 1000) < 100;
      cell.node.setAttribute('opacity', crowded ? '0' : dim ? '0.18' : inChest ? '0.38' : '0.82');
    }

    // Gasaustausch-Boxen mit der Position des verfolgten Blutkörperchens synchronisieren
    const inLungCap = info.station.id === 'lungenkapillaren';
    const inBodyCap = info.station.id === 'koerperkapillaren';
    lungBox.setAttribute('stroke', inLungCap ? '#086c68' : '#c5b7a5');
    lungBox.setAttribute('stroke-width', inLungCap ? '3' : '1.5');
    bodyBox.setAttribute('stroke', inBodyCap ? '#086c68' : '#c5b7a5');
    bodyBox.setAttribute('stroke-width', inBodyCap ? '3' : '1.5');

    // Zellpunkt wandert durch die jeweils aktive Kapillare (sonst ruhige Mittelposition)
    const lungFrac = inLungCap ? (info.u - 0.36) / (0.49 - 0.36) : 0.5;
    const lx = lerp(98, 196, Math.max(0, Math.min(1, lungFrac)));
    lungCellDot.setAttribute('cx', lx.toFixed(1));
    lungCellDot.setAttribute('fill', mixColor(poorColor, richColor, inLungCap ? info.oxygenLevel : 0.5));
    lungCellDot.setAttribute('opacity', inLungCap ? '1' : '0.45');

    const bodyFrac = inBodyCap ? (info.u - 0.82) / (1.0 - 0.82) : 0.5;
    const bx = lerp(98, 196, Math.max(0, Math.min(1, bodyFrac)));
    bodyCellDot.setAttribute('cx', bx.toFixed(1));
    bodyCellDot.setAttribute('fill', mixColor(poorColor, richColor, inBodyCap ? info.oxygenLevel : 0.5));
    bodyCellDot.setAttribute('opacity', inBodyCap ? '1' : '0.45');

    return info;
  }

  return { update };
}
