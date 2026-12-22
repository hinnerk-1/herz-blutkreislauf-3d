// Station 3: Animiertes, vereinfachtes Gefäßsystem über der Ganzkörperillustration
// (assets/koerper-kreislauf.jpg – Version mit kurzer Hose) im 2000×1333-Bildkoordinatenraum
// (Ausschnitt viewBox="520 30 960 1280").
//
// Funktionen:
// - Vollständiger geschlossener Doppelkreislauf (Lungen- + Körperkreislauf mit verzweigten Regionen:
//   Kopf/Gehirn, beide Arme, Rumpf/Organe, beide Beine).
// - Verfolgen eines einzelnen roten Blutkörperchens entlang aller Stationen (wählbare Körperregion).
// - Umschaltbare Farbcodierung: Merkfarben (Rot/Blau) vs. realistische Rottöne (Hell-/Dunkelrot).
// - Gekoppelter Gasaustausch-Detailblick (Lungenkapillare ↔ Lungenbläschen, Körperkapillare ↔ Muskelzelle).

import { evaluateCirculationPosition } from './physiology.mjs';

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

/**
 * Verfolgbare geschlossene Routen durch den Doppelkreislauf (koordiniert mit CIRCULATION_STATIONS).
 * Jedes Segment entspricht exakt dem Zeitintervall [tStart, tEnd] aus physiology.mjs.
 */
export const BODY_ROUTES = {
  beine: {
    id: 'beine',
    label: 'Beinmuskulatur',
    segments: [
      { t0: 0.00, t1: 0.09, pts: [[936, 1118], [944, 938], [954, 750], [984, 658]] }, // Körpervenen (Bein)
      { t0: 0.09, t1: 0.16, pts: [[984, 658], [984, 540], [982, 434], [980, 392]] },   // Untere Hohlvene
      { t0: 0.16, t1: 0.21, pts: [[980, 392], [988, 398], [996, 412]] },               // Rechter Vorhof
      { t0: 0.21, t1: 0.27, pts: [[996, 412], [1004, 422], [1004, 384], [1006, 354]] },// Rechte Kammer
      { t0: 0.27, t1: 0.36, pts: [[1006, 354], [974, 344], [942, 344], [924, 356]] },  // Lungenarterie (rechts)
      { t0: 0.36, t1: 0.49, pts: [[924, 356], [912, 378], [922, 404], [942, 402]] },   // Lungenkapillaren
      { t0: 0.49, t1: 0.57, pts: [[942, 402], [978, 388], [1022, 382]] },              // Lungenvene
      { t0: 0.57, t1: 0.62, pts: [[1022, 382], [1032, 394], [1034, 410]] },            // Linker Vorhof
      { t0: 0.62, t1: 0.68, pts: [[1034, 410], [1032, 422], [1018, 382], [1012, 336]] },// Linke Kammer
      { t0: 0.68, t1: 0.82, pts: [[1012, 336], [1014, 444], [1014, 658], [944, 744], [932, 938], [926, 1082]] }, // Aorta -> Beinarterie
      { t0: 0.82, t1: 1.00, pts: [[926, 1082], [920, 1132], [930, 1152], [940, 1138], [936, 1118]] }, // Körperkapillaren (Bein)
    ],
  },
  kopf: {
    id: 'kopf',
    label: 'Kopf & Gehirn',
    segments: [
      { t0: 0.00, t1: 0.09, pts: [[986, 146], [986, 208], [984, 266]] },               // Kopfvene
      { t0: 0.09, t1: 0.16, pts: [[984, 266], [982, 334], [980, 392]] },               // Obere Hohlvene
      { t0: 0.16, t1: 0.21, pts: [[980, 392], [988, 398], [996, 412]] },
      { t0: 0.21, t1: 0.27, pts: [[996, 412], [1004, 422], [1004, 384], [1006, 354]] },
      { t0: 0.27, t1: 0.36, pts: [[1006, 354], [1034, 344], [1062, 348], [1076, 360]] }, // Lungenarterie (links)
      { t0: 0.36, t1: 0.49, pts: [[1076, 360], [1088, 382], [1078, 408], [1058, 404]] }, // Lungenkapillaren (links)
      { t0: 0.49, t1: 0.57, pts: [[1058, 404], [1038, 392], [1022, 382]] },
      { t0: 0.57, t1: 0.62, pts: [[1022, 382], [1032, 394], [1034, 410]] },
      { t0: 0.62, t1: 0.68, pts: [[1034, 410], [1032, 422], [1018, 382], [1012, 336]] },
      { t0: 0.68, t1: 0.82, pts: [[1012, 336], [1014, 270], [1014, 198], [1014, 142]] }, // Aorta -> Halsschlagader
      { t0: 0.82, t1: 1.00, pts: [[1014, 142], [1024, 108], [1000, 96], [976, 110], [986, 146]] }, // Kopfkapillaren
    ],
  },
  arme: {
    id: 'arme',
    label: 'Arme & Hände',
    segments: [
      { t0: 0.00, t1: 0.09, pts: [[1196, 658], [1166, 524], [1132, 362], [1048, 324]] }, // Armvene links
      { t0: 0.09, t1: 0.16, pts: [[1048, 324], [986, 318], [982, 358], [980, 392]] },    // Obere Hohlvene
      { t0: 0.16, t1: 0.21, pts: [[980, 392], [988, 398], [996, 412]] },
      { t0: 0.21, t1: 0.27, pts: [[996, 412], [1004, 422], [1004, 384], [1006, 354]] },
      { t0: 0.27, t1: 0.36, pts: [[1006, 354], [974, 344], [942, 344], [924, 356]] },
      { t0: 0.36, t1: 0.49, pts: [[924, 356], [912, 378], [922, 404], [942, 402]] },
      { t0: 0.49, t1: 0.57, pts: [[942, 402], [978, 388], [1022, 382]] },
      { t0: 0.57, t1: 0.62, pts: [[1022, 382], [1032, 394], [1034, 410]] },
      { t0: 0.62, t1: 0.68, pts: [[1034, 410], [1032, 422], [1018, 382], [1012, 336]] },
      { t0: 0.68, t1: 0.82, pts: [[1012, 336], [1038, 304], [1142, 346], [1174, 520], [1204, 646]] }, // Aorta -> Armarterie
      { t0: 0.82, t1: 1.00, pts: [[1204, 646], [1212, 668], [1202, 680], [1192, 670], [1196, 658]] }, // Hand-/Armkapillaren
    ],
  },
  rumpf: {
    id: 'rumpf',
    label: 'Rumpf & Organe',
    segments: [
      { t0: 0.00, t1: 0.09, pts: [[946, 566], [964, 566], [984, 562]] },                // Organvene
      { t0: 0.09, t1: 0.16, pts: [[984, 562], [984, 476], [980, 392]] },                // Untere Hohlvene
      { t0: 0.16, t1: 0.21, pts: [[980, 392], [988, 398], [996, 412]] },
      { t0: 0.21, t1: 0.27, pts: [[996, 412], [1004, 422], [1004, 384], [1006, 354]] },
      { t0: 0.27, t1: 0.36, pts: [[1006, 354], [1034, 344], [1062, 348], [1076, 360]] },
      { t0: 0.36, t1: 0.49, pts: [[1076, 360], [1088, 382], [1078, 408], [1058, 404]] },
      { t0: 0.49, t1: 0.57, pts: [[1058, 404], [1038, 392], [1022, 382]] },
      { t0: 0.57, t1: 0.62, pts: [[1022, 382], [1032, 394], [1034, 410]] },
      { t0: 0.62, t1: 0.68, pts: [[1034, 410], [1032, 422], [1018, 382], [1012, 336]] },
      { t0: 0.68, t1: 0.82, pts: [[1012, 336], [1014, 444], [1014, 548], [1052, 558]] }, // Aorta -> Organarterien
      { t0: 0.82, t1: 1.00, pts: [[1052, 558], [1058, 578], [1000, 588], [944, 578], [946, 566]] }, // Organkapillaren
    ],
  },
};

function pointOnRoute(routeKey, rawU) {
  const route = BODY_ROUTES[routeKey] || BODY_ROUTES.beine;
  const u = ((rawU % 1) + 1) % 1;
  const seg = route.segments.find((s) => u >= s.t0 && u < s.t1) || route.segments[route.segments.length - 1];
  const localU = (u - seg.t0) / Math.max(0.0001, seg.t1 - seg.t0);
  return samplePoints(seg.pts, localU);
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
  const sysPoorPaths = [];
  const sysRichPaths = [];
  const capNetPaths = [];

  function addVessel(parent, d, kind, strokeWidth = 7.5, arrow = false) {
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
      ...(arrow ? { 'marker-mid': kind === 'rich' ? 'url(#circ-arr-rich)' : 'url(#circ-arr-poor)' } : {}),
    }, parent);
    if (kind === 'rich') sysRichPaths.push(p);
    else sysPoorPaths.push(p);
    return p;
  }

  // Venen (Körper -> Obere & Untere Hohlvene -> Rechter Vorhof)
  // Kopfvene -> Obere Hohlvene
  addVessel(systemicGroup, 'M986 144 L986 226 L982 318 L980 390', 'poor', 7.5, true);
  // Rechter Arm (im Bild links) -> Obere Hohlvene
  addVessel(systemicGroup, 'M804 658 L834 524 L868 358 L982 318', 'poor', 6, true);
  // Linker Arm (im Bild rechts) -> Obere Hohlvene
  addVessel(systemicGroup, 'M1196 658 L1166 524 L1132 362 L1048 324 L982 318', 'poor', 6, true);
  // Rumpf-/Organvene -> Untere Hohlvene
  addVessel(systemicGroup, 'M946 566 L984 562', 'poor', 5.5);
  // Rechtes & linkes Bein -> Untere Hohlvene -> Rechter Vorhof
  addVessel(systemicGroup, 'M938 1130 L944 938 L954 748 L984 658 L984 520 L982 436 L980 390', 'poor', 7.5, true);
  addVessel(systemicGroup, 'M1058 1130 L1052 938 L1042 748 L984 658', 'poor', 6.5, true);

  // Arterien (Linke Kammer -> Aorta -> Kopf, Arme, Rumpf/Organe, Beine)
  // Aortenbogen & Kopfarterie
  addVessel(systemicGroup, 'M1012 336 L1014 240 L1014 142', 'rich', 7.5, true);
  // Aorta -> Rechter Arm (im Bild links)
  addVessel(systemicGroup, 'M1012 308 L930 306 L856 346 L826 520 L796 646', 'rich', 6, true);
  // Aorta -> Linker Arm (im Bild rechts)
  addVessel(systemicGroup, 'M1012 308 L1068 306 L1142 346 L1174 520 L1204 646', 'rich', 6, true);
  // Absteigende Aorta -> Rumpf/Organe -> Beine
  addVessel(systemicGroup, 'M1012 336 L1014 456 L1014 556 L1014 658 L944 744 L932 938 L926 1110', 'rich', 7.5, true);
  addVessel(systemicGroup, 'M1014 658 L1056 744 L1068 938 L1072 1110', 'rich', 6.5, true);
  addVessel(systemicGroup, 'M1014 552 L1054 558', 'rich', 5.5);

  // Feine Kapillarnetze in allen 5 Körperregionen (Kopf, 2 Hände/Arme, Rumpf/Organe, 2 Beine)
  const bodyCapillaries = [
    // Kopf/Gehirn
    'M1014 142 C1026 108, 1012 94, 1000 94 C988 94, 974 108, 986 144 M982 118 Q1000 110 1018 118 M984 132 Q1000 124 1016 132',
    // Linker Arm/Hand (im Bild rechts)
    'M1204 646 C1216 664, 1208 684, 1196 676 C1190 672, 1192 662, 1196 658 M1198 656 L1206 668',
    // Rechter Arm/Hand (im Bild links)
    'M796 646 C784 664, 792 684, 804 676 C810 672, 808 662, 804 658 M802 656 L794 668',
    // Rumpf & Organe (Bauchraum oberhalb der kurzen Hose)
    'M1054 558 C1064 576, 1034 590, 1000 590 C966 590, 938 576, 946 566 M954 568 Q1000 554 1048 564 M952 578 Q1000 572 1048 576',
    // Rechtes Bein (im Bild links)
    'M926 1110 C922 1134, 928 1148, 938 1142 C942 1138, 940 1132, 938 1130 M926 1122 L938 1134 M926 1134 L938 1138',
    // Linkes Bein (im Bild rechts)
    'M1072 1110 C1076 1134, 1070 1148, 1060 1142 C1056 1138, 1058 1132, 1058 1130 M1072 1122 L1060 1134 M1072 1134 L1060 1138',
  ];
  for (const d of bodyCapillaries) {
    const c = el('path', {
      d, fill: 'none', stroke: '#8c5362', 'stroke-width': '3.4',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, systemicGroup);
    capNetPaths.push(c);
  }

  // --- GRUPPE 2: LUNGENKREISLAUF (Lungenarterien, Lungenkapillaren, Lungenvenen) ---
  const pulmonaryGroup = el('g', { id: 'circ-pulmonary' }, bodySvg);
  const pulmPoorPaths = [];
  const pulmRichPaths = [];

  function addPulmVessel(d, kind, strokeWidth = 6.5) {
    el('path', {
      d, fill: 'none', stroke: '#fffaf4', 'stroke-width': strokeWidth + 3,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: '0.72',
    }, pulmonaryGroup);
    const p = el('path', {
      d, fill: 'none',
      stroke: kind === 'rich' ? '#c2362b' : '#2f5f87',
      'stroke-width': strokeWidth,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, pulmonaryGroup);
    if (kind === 'rich') pulmRichPaths.push(p);
    else pulmPoorPaths.push(p);
    return p;
  }

  // Lungenarterien (Rechte Kammer -> beide Lungenflügel, sauerstoffarm!)
  addPulmVessel('M1004 414 L1006 354 L960 344 L924 356', 'poor', 6.5);
  addPulmVessel('M1006 354 L1046 346 L1076 360', 'poor', 6.5);
  // Lungenvenen (beide Lungenflügel -> Linker Vorhof, sauerstoffreich!)
  addPulmVessel('M942 402 L986 388 L1022 382', 'rich', 6.5);
  addPulmVessel('M1058 404 L1036 392 L1022 382', 'rich', 6.5);

  // Lungenkapillarnetze links & rechts
  const lungCaps = [
    'M924 356 C908 370, 912 396, 926 406 C934 410, 940 404, 942 402 M916 374 Q932 370 944 382 M916 390 Q932 388 944 396',
    'M1076 360 C1092 374, 1088 398, 1074 408 C1066 412, 1060 406, 1058 404 M1084 378 Q1068 374 1056 386 M1084 394 Q1068 392 1056 398',
  ];
  for (const d of lungCaps) {
    const c = el('path', {
      d, fill: 'none', stroke: '#8c5362', 'stroke-width': '3.5',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, pulmonaryGroup);
    capNetPaths.push(c);
  }

  // --- GRUPPE 3: HERZ-VERBINDUNG (Doppelpumpe sichtbar verankert) ---
  const heartCoreGroup = el('g', { id: 'circ-heart-core' }, bodySvg);
  // Rechte Herzhälfte (sauerstoffarm) & Linke Herzhälfte (sauerstoffreich)
  const heartRightDot = el('path', {
    d: 'M980 390 C988 398, 996 418, 1004 414',
    fill: 'none', stroke: '#2f5f87', 'stroke-width': '7', 'stroke-linecap': 'round',
  }, heartCoreGroup);
  el('path', {
    d: 'M1022 382 C1034 394, 1034 418, 1018 390 L1012 336',
    fill: 'none', stroke: '#c2362b', 'stroke-width': '7', 'stroke-linecap': 'round',
  }, heartCoreGroup);

  // --- GRUPPE 4: RUHIGE BESCHRIFTUNGEN AM RAND (nie über dem Körper, reichlich Rand im 360..1640-Feld) ---
  const labelGroup = el('g', { id: 'circ-labels' }, bodySvg);
  const sideLabels = [
    { x: 684, y: 122, tx: 974, ty: 122, text: 'Kopfkapillaren', sub: 'O₂-Abgabe', anchor: 'end' },
    { x: 684, y: 316, tx: 908, ty: 368, text: 'Lungenkapillaren', sub: 'O₂-Aufnahme', anchor: 'end' },
    { x: 684, y: 424, tx: 976, ty: 396, text: 'Rechte Herzhälfte', sub: 'pumpt zur Lunge', anchor: 'end' },
    { x: 684, y: 572, tx: 940, ty: 572, text: 'Rumpf & Organe', sub: 'Körperkapillaren', anchor: 'end' },
    { x: 684, y: 928, tx: 922, ty: 938, text: 'Körperarterien &', sub: 'Körpervenen', anchor: 'end' },
    { x: 684, y: 1134, tx: 920, ty: 1134, text: 'Beinkapillaren', sub: 'O₂ an Muskeln', anchor: 'end' },

    { x: 1316, y: 266, tx: 1020, ty: 266, text: 'Aorta', sub: 'verzweigt in alle Regionen', anchor: 'start' },
    { x: 1316, y: 374, tx: 1094, ty: 380, text: 'Lungenkreislauf', sub: 'Arterie (arm) → Vene (reich)', anchor: 'start' },
    { x: 1316, y: 470, tx: 1036, ty: 414, text: 'Linke Herzhälfte', sub: 'pumpt in den Körper', anchor: 'start' },
    { x: 1316, y: 668, tx: 1216, ty: 668, text: 'Armkapillaren', sub: 'verzweigte Gefäße', anchor: 'start' },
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
      'font-family': 'Georgia, serif', 'font-size': '22', 'font-weight': '700',
    }, labelGroup);
    t.textContent = lb.text;
    const s = el('text', {
      x: lb.x, y: lb.y + 24, 'text-anchor': lb.anchor, fill: '#6d625a',
      'font-family': 'system-ui, sans-serif', 'font-size': '17.5', 'font-weight': '600',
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
  function update({ u, route = 'beine', filter = 'all', colorMode = 'didactic' }) {
    const info = evaluateCirculationPosition(u);
    const poorColor = colorMode === 'natural' ? '#6e232a' : '#2f5f87';
    const richColor = '#c2362b';
    const capColor = colorMode === 'natural' ? '#922c2a' : '#804c63';

    mPoorPath.setAttribute('fill', poorColor);
    heartRightDot.setAttribute('stroke', poorColor);
    lungCapStart.setAttribute('stop-color', poorColor);
    bodyCapEnd.setAttribute('stop-color', poorColor);

    for (const p of [...sysPoorPaths, ...pulmPoorPaths]) p.setAttribute('stroke', poorColor);
    for (const p of [...sysRichPaths, ...pulmRichPaths]) p.setAttribute('stroke', richColor);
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
      cell.node.setAttribute('opacity', dim ? '0.18' : '0.82');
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
    const lx = lerp(52, 252, Math.max(0, Math.min(1, lungFrac)));
    lungCellDot.setAttribute('cx', lx.toFixed(1));
    lungCellDot.setAttribute('fill', mixColor(poorColor, richColor, Math.max(0, Math.min(1, lungFrac))));
    lungCellDot.setAttribute('opacity', inLungCap ? '1' : '0.45');

    const bodyFrac = inBodyCap ? (info.u - 0.82) / (1.0 - 0.82) : 0.5;
    const bx = lerp(52, 252, Math.max(0, Math.min(1, bodyFrac)));
    bodyCellDot.setAttribute('cx', bx.toFixed(1));
    bodyCellDot.setAttribute('fill', mixColor(richColor, poorColor, Math.max(0, Math.min(1, bodyFrac))));
    bodyCellDot.setAttribute('opacity', inBodyCap ? '1' : '0.45');

    return info;
  }

  return { update };
}
