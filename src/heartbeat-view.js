// Station 2: Kontinuierliche, lokal verformbare Funktionsdarstellung des aktiven Herzschlags
// im warmen anatomischen Präparat-Stil (abgestimmt auf assets/herz-schnitt.jpg).
//
// Synchronisiert sechs Vorgänge direkt aus evaluateHeartbeat():
// 1. Füllung der Herzkammern (Vorhof- und Kammervolumina)
// 2. Kontraktion & Verdickung der Herzmuskulatur (links sichtbar stärker als rechts)
// 3. Lokale Veränderung der Kammergröße (keine pauschale Skalierung des Gesamtbildes)
// 4. Passives Öffnen und Schließen aller vier Herzklappen (Segelklappen + Sehnenfäden, Taschenklappen)
// 5. Gerichteter Blutfluss (Strömungslinien + animierte Blutkörperchen; optional Klappenfehler-Vergleich)
// 6. Entspannung der Herzmuskulatur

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

function sampleQuad(p0, p1, p2, t) {
  const mt = 1 - t;
  return [
    mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
    mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1],
  ];
}

function sampleCubic(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  return [
    mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0],
    mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1],
  ];
}

function samplePolyline(segments, rawT) {
  const t = ((rawT % 1) + 1) % 1;
  const idx = Math.min(segments.length - 1, Math.floor(t * segments.length));
  const localT = t * segments.length - idx;
  const seg = segments[idx];
  if (seg.length === 3) return sampleQuad(seg[0], seg[1], seg[2], localT);
  if (seg.length === 4) return sampleCubic(seg[0], seg[1], seg[2], seg[3], localT);
  return [lerp(seg[0][0], seg[1][0], localT), lerp(seg[0][1], seg[1][1], localT)];
}

/**
 * Erzeugt die lokal verformbare Herzzyklus-Bühne im übergebenen SVG.
 * Anatomische Perspektive: rechte Herzhälfte im Bild links, linke Herzhälfte im Bild rechts.
 */
export function createHeartbeatView(svgRoot, options = {}) {
  const compact = Boolean(options.compact);
  const idPrefix = options.idPrefix || 'hb';
  svgRoot.setAttribute('viewBox', compact ? '75 5 475 510' : '-29 0 704 525');
  svgRoot.replaceChildren();

  const defs = el('defs', {}, svgRoot);

  // Weicher Kontaktschatten
  const shadowGrad = el('radialGradient', { id: `${idPrefix}-shadow`, cx: '50%', cy: '50%', r: '50%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#523b26', 'stop-opacity': '0.24' }, shadowGrad);
  el('stop', { offset: '65%', 'stop-color': '#523b26', 'stop-opacity': '0.10' }, shadowGrad);
  el('stop', { offset: '100%', 'stop-color': '#523b26', 'stop-opacity': '0' }, shadowGrad);

  // Myokard (Herzmuskulatur) – warmes Geweberot, bei Kontraktion dynamisch vertieft
  const muscleGrad = el('linearGradient', { id: `${idPrefix}-muscle`, x1: '18%', y1: '10%', x2: '82%', y2: '90%' }, defs);
  const muscleStop1 = el('stop', { offset: '0%', 'stop-color': '#da8d7a' }, muscleGrad);
  const muscleStop2 = el('stop', { offset: '55%', 'stop-color': '#b65b4a' }, muscleGrad);
  const muscleStop3 = el('stop', { offset: '100%', 'stop-color': '#8c392c' }, muscleGrad);

  // Querschnitt-Muskelfläche (innenliegende Schnittkante des Myokards)
  const cutGrad = el('linearGradient', { id: `${idPrefix}-cut`, x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, defs);
  const cutStop1 = el('stop', { offset: '0%', 'stop-color': '#d78472' }, cutGrad);
  const cutStop2 = el('stop', { offset: '100%', 'stop-color': '#a64d3e' }, cutGrad);

  // Epikardiales Fettgewebe am Herzrand (Materialdetail aus herz-schnitt.jpg)
  const fatGrad = el('linearGradient', { id: `${idPrefix}-fat`, x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#edd08d' }, fatGrad);
  el('stop', { offset: '100%', 'stop-color': '#c79b49' }, fatGrad);

  // Aorta (warmes Korallen-Terrakotta)
  const aortaGrad = el('linearGradient', { id: `${idPrefix}-aorta`, x1: '15%', y1: '10%', x2: '85%', y2: '90%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#e2967f' }, aortaGrad);
  el('stop', { offset: '55%', 'stop-color': '#c46853' }, aortaGrad);
  el('stop', { offset: '100%', 'stop-color': '#933f30' }, aortaGrad);

  // Lungenarterie (blass rosa-grau wie im Schnittpräparat)
  const pulmArtGrad = el('linearGradient', { id: `${idPrefix}-pulmart`, x1: '15%', y1: '10%', x2: '85%', y2: '90%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#d6bebc' }, pulmArtGrad);
  el('stop', { offset: '60%', 'stop-color': '#b49495' }, pulmArtGrad);
  el('stop', { offset: '100%', 'stop-color': '#8d6e73' }, pulmArtGrad);

  // Hohlvenen (gedecktes Grauviolett wie im Schnittpräparat)
  const venaGrad = el('linearGradient', { id: `${idPrefix}-vena`, x1: '0%', y1: '0%', x2: '100%', y2: '0%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#b4b2bc' }, venaGrad);
  el('stop', { offset: '55%', 'stop-color': '#8f8e9b' }, venaGrad);
  el('stop', { offset: '100%', 'stop-color': '#6e6d7b' }, venaGrad);

  // Lungenvenen (warmes Rosé-Terrakotta)
  const pulmVeinGrad = el('linearGradient', { id: `${idPrefix}-pulmvein`, x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#d48673' }, pulmVeinGrad);
  el('stop', { offset: '100%', 'stop-color': '#9f4f3f' }, pulmVeinGrad);

  // Hohlräume (Vorhöfe & Kammern – plastisch abgedunkelt)
  const cavityPoorGrad = el('radialGradient', { id: `${idPrefix}-cav-poor`, cx: '42%', cy: '38%', r: '66%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#8f5f65' }, cavityPoorGrad);
  el('stop', { offset: '100%', 'stop-color': '#55323b' }, cavityPoorGrad);

  const cavityRichGrad = el('radialGradient', { id: `${idPrefix}-cav-rich`, cx: '45%', cy: '38%', r: '66%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#a85349' }, cavityRichGrad);
  el('stop', { offset: '100%', 'stop-color': '#68251f' }, cavityRichGrad);

  // Klappensegel & Taschen (cremeweiß-perlmuttfarben wie im Original)
  const valveGrad = el('linearGradient', { id: `${idPrefix}-valve`, x1: '0%', y1: '0%', x2: '0%', y2: '100%' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#fbf6ee' }, valveGrad);
  el('stop', { offset: '100%', 'stop-color': '#dccbb5' }, valveGrad);

  // Pfeilspitzen für Blutstrom
  const markerPoor = el('marker', {
    id: `${idPrefix}-arr-poor`, viewBox: '0 0 10 10', refX: '7', refY: '5',
    markerWidth: '5.5', markerHeight: '5.5', orient: 'auto',
  }, defs);
  const markerPoorPath = el('path', { d: 'M1 1.5 L9 5 L1 8.5 Z', stroke: '#fffaf4', 'stroke-width': 0.5, fill: '#2f5f87' }, markerPoor);

  const markerRich = el('marker', {
    id: `${idPrefix}-arr-rich`, viewBox: '0 0 10 10', refX: '7', refY: '5',
    markerWidth: '5.5', markerHeight: '5.5', orient: 'auto',
  }, defs);
  el('path', { d: 'M1 1.5 L9 5 L1 8.5 Z', stroke: '#fffaf4', 'stroke-width': 0.5, fill: '#c2362b' }, markerRich);

  const markerFault = el('marker', {
    id: `${idPrefix}-arr-fault`, viewBox: '0 0 10 10', refX: '7', refY: '5',
    markerWidth: '6', markerHeight: '6', orient: 'auto',
  }, defs);
  el('path', { d: 'M1 1.5 L9 5 L1 8.5 Z', stroke: '#fffaf4', 'stroke-width': 0.5, fill: '#b85a12' }, markerFault);

  // --- EBENE 0: Kontaktschatten ---
  el('ellipse', { cx: '330', cy: '488', rx: '165', ry: '22', fill: `url(#${idPrefix}-shadow)` }, svgRoot);

  // --- EBENE 1: Hintere große Gefäße (Hohlvenen, Lungenvenen, Aortenbogen, Lungenarterie-Äste) ---
  const vesselsBack = el('g', { id: `${idPrefix}-vessels-back` }, svgRoot);

  // Untere Hohlvene (unten links hinter dem Herzen)
  el('path', {
    d: 'M172 340 L170 462 C170 472 214 472 214 462 L214 350 Z',
    fill: `url(#${idPrefix}-vena)`, stroke: '#5d5a66', 'stroke-width': '1.6',
  }, vesselsBack);

  // Obere Hohlvene (oben links in den rechten Vorhof)
  el('path', {
    d: 'M176 92 C176 84 222 84 222 92 L222 218 L174 226 Z',
    fill: `url(#${idPrefix}-vena)`, stroke: '#5d5a66', 'stroke-width': '1.6',
  }, vesselsBack);
  el('ellipse', { cx: '199', cy: '92', rx: '23', ry: '7', fill: '#6e656f', stroke: '#5d5a66', 'stroke-width': '1.4' }, vesselsBack);

  // Rechter Lungenarterienast (hinter oberer Hohlvene nach links zeigend)
  el('path', {
    d: 'M158 134 L182 134 L182 162 L158 162 C153 162 153 134 158 134 Z',
    fill: `url(#${idPrefix}-pulmart)`, stroke: '#7a5d62', 'stroke-width': '1.5',
  }, vesselsBack);
  el('ellipse', { cx: '158', cy: '148', rx: '5', ry: '14', fill: '#7d6268', stroke: '#7a5d62', 'stroke-width': '1.2' }, vesselsBack);

  // Rechte Lungenvenen (links am Rand hinter dem rechten Vorhof)
  el('path', {
    d: 'M126 196 L176 206 L174 228 L124 218 C119 216 121 195 126 196 Z',
    fill: `url(#${idPrefix}-pulmvein)`, stroke: '#7c392d', 'stroke-width': '1.4',
  }, vesselsBack);
  el('path', {
    d: 'M118 234 L168 236 L168 258 L118 256 C113 255 113 234 118 234 Z',
    fill: `url(#${idPrefix}-pulmvein)`, stroke: '#7c392d', 'stroke-width': '1.4',
  }, vesselsBack);

  // Linke Lungenvenen (rechts am linken Vorhof mündend)
  el('path', {
    d: 'M430 190 L488 168 C494 166 501 184 495 188 L442 212 Z',
    fill: `url(#${idPrefix}-pulmvein)`, stroke: '#7c392d', 'stroke-width': '1.4',
  }, vesselsBack);
  el('ellipse', { cx: '492', cy: '178', rx: '5.5', ry: '10.5', fill: '#86382d', stroke: '#7c392d', 'stroke-width': '1.2', transform: 'rotate(-20 492 178)' }, vesselsBack);

  el('path', {
    d: 'M442 214 L504 206 C510 205 512 226 506 228 L446 238 Z',
    fill: `url(#${idPrefix}-pulmvein)`, stroke: '#7c392d', 'stroke-width': '1.4',
  }, vesselsBack);
  el('ellipse', { cx: '506', cy: '217', rx: '5', ry: '11', fill: '#86382d', stroke: '#7c392d', 'stroke-width': '1.2', transform: 'rotate(-6 506 217)' }, vesselsBack);

  // Aortenbogen + 3 obere Abgänge (Kopf-/Armarterien)
  // Absteigende Aorta leicht hinter dem Bogen
  el('path', {
    d: 'M254 155 L292 155 L292 244 L255 244 Z',
    fill: '#9e4738', stroke: '#733025', 'stroke-width': '1.4',
  }, vesselsBack);

  // 3 obere Aorten-Äste
  el('path', { d: 'M278 86 L265 44 C264 38 286 34 289 40 L300 78 Z', fill: `url(#${idPrefix}-aorta)`, stroke: '#7c3528', 'stroke-width': '1.4' }, vesselsBack);
  el('ellipse', { cx: '277', cy: '41', rx: '12', ry: '4.5', fill: '#883a2d', stroke: '#7c3528', 'stroke-width': '1.2', transform: 'rotate(-14 277 41)' }, vesselsBack);

  el('path', { d: 'M312 72 L314 32 C314 26 334 26 334 32 L334 72 Z', fill: `url(#${idPrefix}-aorta)`, stroke: '#7c3528', 'stroke-width': '1.4' }, vesselsBack);
  el('ellipse', { cx: '324', cy: '31', rx: '10', ry: '4', fill: '#883a2d', stroke: '#7c3528', 'stroke-width': '1.2' }, vesselsBack);

  el('path', { d: 'M344 76 L354 38 C356 32 374 36 372 42 L364 86 Z', fill: `url(#${idPrefix}-aorta)`, stroke: '#7c3528', 'stroke-width': '1.4' }, vesselsBack);
  el('ellipse', { cx: '363', cy: '39', rx: '9.5', ry: '4', fill: '#883a2d', stroke: '#7c3528', 'stroke-width': '1.2', transform: 'rotate(16 363 39)' }, vesselsBack);

  // Aufsteigende Aorta & Bogen (leicht erweiterbar bei Austreibung = Windkessel!)
  const aortaArch = el('path', {
    fill: `url(#${idPrefix}-aorta)`, stroke: '#7c3528', 'stroke-width': '1.8',
  }, vesselsBack);

  // Geöffnete Schnitt-Röhre der aufsteigenden Aorta (für klaren Blick auf Aortenklappe!)
  const aortaChannel = el('path', {
    fill: '#8b372c', stroke: '#6d2a21', 'stroke-width': '1.4',
  }, vesselsBack);

  // Lungenarterie (Truncus pulmonalis – zieht aus der rechten Kammer nach oben-rechts)
  const pulmTrunkOuter = el('path', {
    fill: `url(#${idPrefix}-pulmart)`, stroke: '#73575d', 'stroke-width': '1.8',
  }, vesselsBack);
  const pulmTrunkChannel = el('path', {
    fill: '#6f555c', stroke: '#5d454c', 'stroke-width': '1.3',
  }, vesselsBack);
  const pulmOpening = el('ellipse', {
    cx: '442', cy: '132', rx: '9', ry: '21', fill: '#7c5f66', stroke: '#73575d', 'stroke-width': '1.5',
  }, vesselsBack);

  // --- EBENE 2: Dynamischer Herzkörper (äußere Muskelhülle, Fettpolster, Schnittkante, Kammern) ---
  const heartBody = el('g', { id: `${idPrefix}-body` }, svgRoot);
  const outerWall = el('path', {
    fill: `url(#${idPrefix}-muscle)`, stroke: '#6c2c23', 'stroke-width': '2',
  }, heartBody);
  const fatRim = el('path', {
    fill: `url(#${idPrefix}-fat)`, stroke: '#9f7b37', 'stroke-width': '1.2', opacity: '0.88',
  }, heartBody);
  const cutFace = el('path', {
    fill: `url(#${idPrefix}-cut)`, stroke: '#7e362a', 'stroke-width': '1.5',
  }, heartBody);

  // Fortsetzung des Aortenkanals bis zur Klappe vor der Schnittfläche.
  el('path', { d: 'M335 244 L363 244 L364 276 L332 276 Z', fill: '#8b372c' }, heartBody);

  // Vier Hohlräume (lokal verformbar!)
  const rightAtriumCav = el('path', { fill: `url(#${idPrefix}-cav-poor)`, stroke: '#5e3137', 'stroke-width': '1.4' }, heartBody);
  const rightVentricleCav = el('path', { fill: `url(#${idPrefix}-cav-poor)`, stroke: '#5e3137', 'stroke-width': '1.5' }, heartBody);
  const leftAtriumCav = el('path', { fill: `url(#${idPrefix}-cav-rich)`, stroke: '#682720', 'stroke-width': '1.4' }, heartBody);
  const leftVentricleCav = el('path', { fill: `url(#${idPrefix}-cav-rich)`, stroke: '#682720', 'stroke-width': '1.5' }, heartBody);

  // Dezente Blut-Tönung in den Kammern (sauerstoffarm vs. sauerstoffreich)
  const rightBloodTint = el('path', { fill: '#36648b', opacity: '0.32' }, heartBody);
  const leftBloodTint = el('path', { fill: '#c2362b', opacity: '0.30' }, heartBody);

  // Muskeltrabekel-Struktur in den Kammern (subtil, gibt echte Präparat-Tiefe)
  const trabeculaeGroup = el('g', { opacity: '0.35', fill: 'none', stroke: '#c77c6d', 'stroke-width': '2.4', 'stroke-linecap': 'round' }, heartBody);
  const rvTrab1 = el('path', {}, trabeculaeGroup);
  const rvTrab2 = el('path', {}, trabeculaeGroup);
  const lvTrab1 = el('path', {}, trabeculaeGroup);
  const lvTrab2 = el('path', {}, trabeculaeGroup);

  // Herzscheidewand-Markierung (Septum – bewegt & verdickt sich bei Kontraktion mit!)
  const septumPath = el('path', {
    fill: `url(#${idPrefix}-cut)`, stroke: '#7b3529', 'stroke-width': '1.5',
  }, heartBody);

  // Kontraktions-Hervorhebung in der Kammermuskulatur (feine Muskelkontraktions-Pfeile an den Wänden)
  const muscleArrowsGroup = el('g', {
    fill: 'none', stroke: '#9b4a13', 'stroke-width': '2.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  }, heartBody);

  // --- EBENE 3: Gerichtete Blutströme (Strömungspfeile + Partikel) ---
  const flowLayer = el('g', { id: `${idPrefix}-flow` }, svgRoot);
  const streamPathsGroup = el('g', {}, flowLayer);
  const flowOutline = el('g', { fill: 'none', stroke: '#fffaf4', opacity: 0.74, 'stroke-linecap': 'round' }, flowLayer);
  flowLayer.insertBefore(flowOutline, streamPathsGroup);
  const particlesGroup = el('g', {}, flowLayer);
  const faultJetGroup = el('g', {}, flowLayer);

  // 16 rote Blutkörperchen (8 rechte Seite, 8 linke Seite) als saubere ovale Zellen
  const rightInParticles = Array.from({ length: 4 }, () =>
    el('ellipse', { rx: '5.5', ry: '3.6', fill: '#36648b', stroke: '#fffaf4', 'stroke-width': '1.3' }, particlesGroup)
  );
  const rightOutParticles = Array.from({ length: 4 }, () =>
    el('ellipse', { rx: '5.5', ry: '3.6', fill: '#36648b', stroke: '#fffaf4', 'stroke-width': '1.3' }, particlesGroup)
  );
  const leftInParticles = Array.from({ length: 4 }, () =>
    el('ellipse', { rx: '5.5', ry: '3.6', fill: '#c8372d', stroke: '#fffaf4', 'stroke-width': '1.3' }, particlesGroup)
  );
  const leftOutParticles = Array.from({ length: 4 }, () =>
    el('ellipse', { rx: '5.5', ry: '3.6', fill: '#c8372d', stroke: '#fffaf4', 'stroke-width': '1.3' }, particlesGroup)
  );
  const leakParticles = Array.from({ length: 4 }, () =>
    el('ellipse', { rx: '5', ry: '3.4', fill: '#c76114', stroke: '#fffaf4', 'stroke-width': '1.3', opacity: '0' }, faultJetGroup)
  );

  // --- EBENE 4: Die vier passiven Herzklappen + Sehnenfäden + Papillarmuskeln ---
  const valvesLayer = el('g', { id: `${idPrefix}-valves` }, svgRoot);

  // Sehnenfäden (Chordae tendineae) – straffen sich in der Systole sichtbar!
  const chordaeGroup = el('g', { fill: 'none', stroke: '#efe4d3', 'stroke-width': '1.8', 'stroke-linecap': 'round' }, valvesLayer);
  const rvChordae = Array.from({ length: 4 }, () => el('path', {}, chordaeGroup));
  const lvChordae = Array.from({ length: 4 }, () => el('path', {}, chordaeGroup));

  // Papillarmuskeln
  const rvPapillary = el('path', { fill: '#b86252', stroke: '#7a3428', 'stroke-width': '1.2' }, valvesLayer);
  const lvPapillary = el('path', { fill: '#b86252', stroke: '#7a3428', 'stroke-width': '1.2' }, valvesLayer);

  // Die Basis folgt einem Punkt der Kammerkontur. Die Spitze ist zugleich
  // der gemeinsame Ansatzpunkt der Sehnenfäden.
  function papillary(node, x, y, tipX, tipY, slope) {
    node.setAttribute('d', `M${x-13} ${y-13*slope}
      C${x-6} ${y-12} ${tipX-8} ${tipY} ${tipX} ${tipY}
      C${tipX+8} ${tipY} ${x+5} ${y-9} ${x+13} ${y+13*slope}`);
    return [tipX, tipY];
  }

  // Segelklappen (Trikuspidalklappe rechts im Herzen / links im Bild; Mitralklappe links im Herzen / rechts im Bild)
  const tricuspidLeft = el('path', { fill: `url(#${idPrefix}-valve)`, stroke: '#8c745b', 'stroke-width': '1.5', 'stroke-linejoin': 'round' }, valvesLayer);
  const tricuspidRight = el('path', { fill: `url(#${idPrefix}-valve)`, stroke: '#8c745b', 'stroke-width': '1.5', 'stroke-linejoin': 'round' }, valvesLayer);
  const mitralLeft = el('path', { fill: `url(#${idPrefix}-valve)`, stroke: '#8c745b', 'stroke-width': '1.5', 'stroke-linejoin': 'round' }, valvesLayer);
  const mitralRight = el('path', { fill: `url(#${idPrefix}-valve)`, stroke: '#8c745b', 'stroke-width': '1.5', 'stroke-linejoin': 'round' }, valvesLayer);

  // Taschenklappen (Pulmonalklappe links-oben, Aortenklappe mitte-rechts)
  const pulmCuspL = el('path', { fill: `url(#${idPrefix}-valve)`, stroke: '#826b54', 'stroke-width': '1.5', 'stroke-linejoin': 'round' }, valvesLayer);
  const pulmCuspR = el('path', { fill: `url(#${idPrefix}-valve)`, stroke: '#826b54', 'stroke-width': '1.5', 'stroke-linejoin': 'round' }, valvesLayer);
  const aorticCuspL = el('path', { fill: `url(#${idPrefix}-valve)`, stroke: '#826b54', 'stroke-width': '1.5', 'stroke-linejoin': 'round' }, valvesLayer);
  const aorticCuspR = el('path', { fill: `url(#${idPrefix}-valve)`, stroke: '#826b54', 'stroke-width': '1.5', 'stroke-linejoin': 'round' }, valvesLayer);

  // --- EBENE 5: Ruhige Beschriftungen & Druckstatus-Hinweise (nur wenn nicht compact) ---
  const labelsLayer = el('g', { id: `${idPrefix}-labels` }, svgRoot);

  function addStaticLabel(x, y, text, anchor = 'middle', sub = '') {
    const g = el('g', {}, labelsLayer);
    const t = el('text', {
      x, y, 'text-anchor': anchor, fill: '#282725',
      'font-family': 'Georgia, serif', 'font-size': '16', 'font-weight': '700',
    }, g);
    t.textContent = text;
    if (sub) {
      const s = el('text', {
        x, y: y + 14, 'text-anchor': anchor, fill: '#6d625a',
        'font-family': 'system-ui, sans-serif', 'font-size': '11', 'font-weight': '600',
      }, g);
      s.textContent = sub;
    }
    return g;
  }

  let avBadge = null;
  let slBadge = null;
  let avBadgeText = null;
  let slBadgeText = null;
  let avBadgeRect = null;
  let slBadgeRect = null;

  if (!compact) {
    // Seiten-Orientierung (Anatomische Sichtweise!)
    el('text', {
      x: '22', y: '28', fill: '#6d625a', 'font-family': 'system-ui, sans-serif',
      'font-size': '12', 'font-weight': '700',
    }, labelsLayer).textContent = 'Rechte Herzhälfte (sauerstoffarm)';
    el('text', {
      x: '618', y: '28', 'text-anchor': 'end', fill: '#883b32', 'font-family': 'system-ui, sans-serif',
      'font-size': '12', 'font-weight': '700',
    }, labelsLayer).textContent = 'Linke Herzhälfte (sauerstoffreich)';

    // Gefäß- und Kammer-Labels mit feinen Zeigelinien
    const callouts = [
      { lx: 116, ly: 76, tx: 176, ty: 102, label: 'Hohlvene', anchor: 'end' },
      { lx: 122, ly: 288, tx: 164, ty: 274, label: 'Rechter Vorhof', anchor: 'end' },
      { lx: 122, ly: 416, tx: 222, ty: 382, label: 'Rechte Kammer', anchor: 'end' },
      { lx: 472, ly: 116, tx: 444, ty: 128, label: 'Lungenarterie', anchor: 'start' },
      { lx: 526, ly: 204, tx: 498, ty: 206, label: 'Lungenvenen', anchor: 'start' },
      { lx: 524, ly: 268, tx: 442, ty: 268, label: 'Linker Vorhof', anchor: 'start' },
      { lx: 522, ly: 392, tx: 400, ty: 374, label: 'Linke Kammer', anchor: 'start' },
      { lx: 421, ly: 67, tx: 373, ty: 96, label: 'Aorta', anchor: 'start' },
    ];
    for (const c of callouts) {
      el('path', {
        d: `M${c.lx + (c.anchor === 'end' ? 4 : -4)} ${c.ly - 4} L${c.tx} ${c.ty}`,
        fill: 'none', stroke: '#533e2a', 'stroke-width': '1.2', 'stroke-dasharray': '3 3',
      }, labelsLayer);
      addStaticLabel(c.lx, c.ly, c.label, c.anchor);
    }

    // Lebendige Klappen-Status-Schilder klar außerhalb der Gefäße
    slBadge = el('g', { transform: 'translate(-20, 128)' }, labelsLayer);
    slBadgeRect = el('rect', { x: '0', y: '0', width: '150', height: '42', rx: '6', fill: '#fffaf4', stroke: '#c5b7a5', 'stroke-width': '1.3' }, slBadge);
    el('text', { x: '10', y: '16', fill: '#6d625a', 'font-family': 'system-ui, sans-serif', 'font-size': '13', 'font-weight': '700' }, slBadge).textContent = 'Taschenklappen';
    slBadgeText = el('text', { x: '10', y: '33', fill: '#07534f', 'font-family': 'system-ui, sans-serif', 'font-size': '13', 'font-weight': '750' }, slBadge);

    avBadge = el('g', { transform: 'translate(510, 448)' }, labelsLayer);
    avBadgeRect = el('rect', { x: '0', y: '0', width: '152', height: '42', rx: '6', fill: '#fffaf4', stroke: '#c5b7a5', 'stroke-width': '1.3' }, avBadge);
    el('text', { x: '10', y: '16', fill: '#6d625a', 'font-family': 'system-ui, sans-serif', 'font-size': '13', 'font-weight': '700' }, avBadge).textContent = 'Segelklappen';
    avBadgeText = el('text', { x: '10', y: '33', fill: '#07534f', 'font-family': 'system-ui, sans-serif', 'font-size': '13', 'font-weight': '750' }, avBadge);
  }

  // Kontinuierlicher Strömungs-Fortschritt (trennt sich von statischer Zyklus-Phase, damit Partikel flüssig gleiten)
  let flowClock = 0;

  /**
   * Aktualisiert Geometrie, Wanddicke, Klappenstellung und Strömung aus evaluateHeartbeat().
   * @param {ReturnType<import('./physiology.mjs').evaluateHeartbeat>} state
   * @param {{ dt?: number, colorMode?: 'didactic' | 'natural', showLabels?: boolean }} [opts]
   */
  function update(state, opts = {}) {
    const dt = opts.dt ?? 0;
    const colorMode = opts.colorMode ?? 'didactic';
    const poorColor = colorMode === 'natural' ? '#6e232a' : '#2f5f87';
    const richColor = '#c2362b';

    markerPoorPath.setAttribute('fill', poorColor);
    rightBloodTint.setAttribute('fill', poorColor);
    for (const p of [...rightInParticles, ...rightOutParticles]) {
      p.setAttribute('fill', poorColor);
    }

    if (!compact && opts.showLabels !== undefined) {
      labelsLayer.style.display = opts.showLabels ? '' : 'none';
    }

    // Fluss-Uhr fortschreiben (bei manuellem Regler direkt an Zyklus-t koppeln)
    if (dt > 0) {
      flowClock = (flowClock + dt * 0.72) % 1;
    } else {
      flowClock = (state.t * 2.4) % 1;
    }

    const squeeze = 1 - state.ventricularVolume; // 0 = voll/weit (Diastole), 0.82 = stark kontrahiert (Systole)
    const vc = state.ventricularContraction;      // 0..1 Muskelanspannung
    const ac = state.atrialContraction;           // 0..1 Vorhofkontraktion
    const aExpand = (state.atrialVolume - 0.5) * 10; // Vorhof-Füllung (-3.5..+4.5 px)
    const vesselExpand = state.slValveOpen * 3.8;    // Windkessel-Dehnung der großen Arterien beim Auswurf

    // Muskelton vertieft sich sanft während der Kontraktion (visuelle Rückmeldung aktiver Muskelarbeit)
    muscleStop1.setAttribute('stop-color', vc > 0.35 ? '#d07a67' : '#da8d7a');
    muscleStop2.setAttribute('stop-color', vc > 0.35 ? '#a24637' : '#b65b4a');
    muscleStop3.setAttribute('stop-color', vc > 0.35 ? '#75291e' : '#8c392c');
    cutStop1.setAttribute('stop-color', vc > 0.35 ? '#ca705e' : '#d78472');
    cutStop2.setAttribute('stop-color', vc > 0.35 ? '#913b2d' : '#a64d3e');

    // Lokale Verformungsparameter (nur Kammern & Vorhöfe verformen sich – Gefäßwurzeln bleiben stabil!)
    const raLeft = 148 + ac * 9 - aExpand * 0.8;
    const raTop = 216 + ac * 7 - aExpand * 0.6;
    const laRight = 468 - ac * 9 + aExpand * 0.8;
    const laTop = 202 + ac * 7 - aExpand * 0.6;

    // Kammer-Außenwand (zieht sich einwärts & leicht nach oben zur Ventilebene)
    const rvOuterX = 160 + squeeze * 18;
    const lvOuterX = 486 - squeeze * 22;
    const apexX = 358 - squeeze * 6;
    const apexY = 482 - squeeze * 16;

    // Kammer-Wanddicke nimmt bei Kontraktion zu (Myokard verdickt sich nach innen!)
    const rvWallThick = 13 + vc * 5.5;   // Rechte Kammerwand dünner
    const lvWallThick = 29 + vc * 11.5;  // Linke Kammerwand deutlich dicker!
    const septShift = squeeze * 4;
    const septThick = 16 + vc * 5.5;

    // Aorta-Bogen & Kanal
    const aW = vesselExpand;
    aortaArch.setAttribute('d',
      `M330 276 C330 212, 368 108, 320 108 C298 108, 290 130, 292 178 L254 178 C248 108, 272 ${70 - aW}, 320 ${70 - aW} C${432 + aW} 70, 366 211, 366 276 Z`
    );
    aortaChannel.setAttribute('d',
      'M332 276 C333 242, 337 212, 344 183 L374 186 C369 215, 364 246, 364 276 Z'
    );

    // Lungenarterie (Truncus pulmonalis) – entspringt vorn-mittig aus der rechten Kammer
    const pW = vesselExpand * 0.8;
    pulmTrunkOuter.setAttribute('d',
      `M${268 - pW} 254 C${270 - pW} 194, 304 ${124 - pW}, 442 ${111 - pW} L442 ${153 + pW} C344 ${158 + pW}, ${318 + pW} 206, ${316 + pW} 258 Z`
    );
    pulmTrunkChannel.setAttribute('d',
      `M${276 - pW * 0.5} 252 C${280 - pW * 0.5} 200, 312 138, 438 122 L438 144 C338 152, 310 202, ${308 + pW * 0.5} 256 Z`
    );
    pulmOpening.setAttribute('ry', (21 + pW).toFixed(1));

    // Äußere Herzhülle (Myokard-Silhouette)
    const outerD = [
      `M${raLeft} 274`,
      `C${raLeft - 4} 230, 168 ${raTop}, 212 ${raTop + 2}`,
      `C246 ${raTop + 4}, 266 226, 272 246`,
      `L336 244`,
      `C352 212, 386 ${laTop}, 424 ${laTop + 4}`,
      `C456 ${laTop + 8}, ${laRight} 232, ${laRight} 276`,
      `C${lvOuterX + 8} 326, ${lvOuterX} 410, ${lvOuterX - 38} 458`,
      `C${apexX + 54} ${apexY + 4}, ${apexX + 10} ${apexY + 6}, ${apexX - 36} ${apexY - 4}`,
      `C250 ${apexY - 22}, ${rvOuterX + 12} 412, ${rvOuterX} 352`,
      `C${rvOuterX - 8} 316, ${raLeft} 296, ${raLeft} 274 Z`,
    ].join(' ');
    outerWall.setAttribute('d', outerD);

    // Epikardiales Fettband entlang des unteren Randes
    fatRim.setAttribute('d',
      `M${rvOuterX + 10} 372 C${rvOuterX + 28} 422, 266 ${apexY - 12}, ${apexX - 24} ${apexY - 2} C${apexX + 18} ${apexY + 5}, ${lvOuterX - 42} 464, ${lvOuterX - 18} 436 C${lvOuterX - 40} 452, ${apexX + 10} ${apexY - 8}, ${apexX - 32} ${apexY - 14} C266 ${apexY - 24}, ${rvOuterX + 34} 410, ${rvOuterX + 20} 366 Z`
    );

    // Schnittfläche (helleres inneres Myokard-Relief)
    cutFace.setAttribute('d',
      `M${raLeft + 7} 276 C${raLeft + 4} 236, 174 ${raTop + 8}, 212 ${raTop + 10} C244 ${raTop + 12}, 262 232, 268 250 L338 248 C354 218, 386 ${laTop + 8}, 420 ${laTop + 12} C448 ${laTop + 16}, ${laRight - 7} 238, ${laRight - 7} 278 C${lvOuterX - 2} 328, ${lvOuterX - 8} 404, ${lvOuterX - 42} 448 C${apexX + 42} ${apexY - 4}, ${apexX + 6} ${apexY - 4}, ${apexX - 34} ${apexY - 12} C254 ${apexY - 28}, ${rvOuterX + 20} 404, ${rvOuterX + 8} 352 C${rvOuterX + 2} 318, ${raLeft + 7} 296, ${raLeft + 7} 276 Z`
    );

    // --- 4 HOHLRÄUME ---
    // 1. Rechter Vorhof (oben links)
    const raInnerL = raLeft + 14;
    const raInnerR = 258 - ac * 4;
    const raInnerT = raTop + 16;
    const raBotY = 318;
    const raPath = `M${raInnerL} 274 C${raInnerL} 238, 180 ${raInnerT}, 212 ${raInnerT} C242 ${raInnerT}, ${raInnerR} 240, ${raInnerR} 276 C${raInnerR} 302, 248 ${raBotY}, 238 ${raBotY} L188 ${raBotY + 12} C164 ${raBotY + 10}, ${raInnerL} 300, ${raInnerL} 274 Z`;
    rightAtriumCav.setAttribute('d', raPath);

    // 2. Rechte Herzkammer (unten links-mitte, führt nach oben zur Pulmonalklappe)
    const rvInL = rvOuterX + rvWallThick + squeeze * 12;
    const rvInBot = apexY - 42 - squeeze * 20;
    const septL = 312 + septShift - septThick * 0.5;
    const rvOutTopL = 278;
    const rvOutTopR = 308;
    const rvPath = [
      `M188 ${raBotY + 12}`,
      `L242 ${raBotY}`,
      `C262 308, 272 282, ${rvOutTopL} 252`,
      `L${rvOutTopR} 252`,
      `C308 292, ${septL} 336, ${septL + 22} ${rvInBot - 16}`,
      `C${septL + 24} ${rvInBot + 4}, 288 ${rvInBot + 4}, 244 ${rvInBot - 18}`,
      `C${rvInL + 40} ${rvInBot - 38}, ${rvInL + 12} 364, 188 ${raBotY + 12} Z`,
    ].join(' ');
    rightVentricleCav.setAttribute('d', rvPath);
    rightBloodTint.setAttribute('d', `${raPath} ${rvPath}`);

    // 3. Linker Vorhof (oben rechts)
    const laInnerL = 374 + ac * 3;
    const laInnerR = laRight - 14;
    const laInnerT = laTop + 16;
    const laBotY = 304;
    const laPath = `M${laInnerL} 266 C${laInnerL} 234, 392 ${laInnerT}, 418 ${laInnerT} C444 ${laInnerT}, ${laInnerR} 238, ${laInnerR} 272 C${laInnerR} 296, 444 ${laBotY}, 434 ${laBotY + 4} L374 ${laBotY} C368 292, ${laInnerL} 284, ${laInnerL} 266 Z`;
    leftAtriumCav.setAttribute('d', laPath);

    // 4. Linke Herzkammer (unten rechts, dicke Muskelwand!)
    const lvInR = lvOuterX - lvWallThick - squeeze * 16;
    const lvInBot = apexY - 34 - squeeze * 16;
    const septR = 312 + septShift + septThick * 0.5 + 14;
    const lvPath = [
      `M374 ${laBotY}`,
      `L434 ${laBotY + 4}`,
      `C${lvInR + 8} 348, ${lvInR} 396, ${lvInR - 20} ${lvInBot}`,
      `C${septR + 48} ${lvInBot + 16}, ${septR + 30} ${lvInBot + 6}, ${septR + 24} ${lvInBot - 18}`,
      `C${septR + 6} 352, 336 314, 332 276`,
      `L364 276`,
      `C366 288, 370 296, 374 ${laBotY} Z`,
    ].join(' ');
    leftVentricleCav.setAttribute('d', lvPath);
    leftBloodTint.setAttribute('d', `${laPath} ${lvPath}`);

    // Herzscheidewand (Septum) – sichtbar zwischen rechter & linker Kammer
    septumPath.setAttribute('d',
      `M308 264 L332 274 C336 322, ${septR + 12} 368, ${septR + 28} ${lvInBot + 6} L${septL + 22} ${rvInBot + 6} C${septL + 4} 356, 308 308, 308 264 Z`
    );

    // Trabekel-Linien in den Kammern (folgen der Kammerverformung)
    rvTrab1.setAttribute('d', `M${rvInL + 22} ${rvInBot - 42} Q${rvInL + 46} ${rvInBot - 22} ${septL - 4} ${rvInBot - 20}`);
    rvTrab2.setAttribute('d', `M${rvInL + 36} ${rvInBot - 24} Q272 ${rvInBot - 6} ${septL + 8} ${rvInBot - 8}`);
    lvTrab1.setAttribute('d', `M${septR + 32} ${lvInBot - 36} Q${(septR + lvInR) * 0.52} ${lvInBot - 16} ${lvInR - 14} ${lvInBot - 38}`);
    lvTrab2.setAttribute('d', `M${septR + 38} ${lvInBot - 14} Q${(septR + lvInR) * 0.52} ${lvInBot + 4} ${lvInR - 18} ${lvInBot - 14}`);

    // --- KONTRAKTIONS- / ENTSPANNUNGSPFEILE AN DER KAMMERMUSKULATUR ---
    muscleArrowsGroup.replaceChildren();
    if (vc > 0.25 && state.phase.id !== 'entspannung') {
      // Einwärts gerichtete Kraftpfeile auf der verdickten Muskelwand
      const alpha = Math.min(0.85, vc * 0.9);
      muscleArrowsGroup.setAttribute('opacity', alpha.toFixed(2));
      const arrows = [
        [rvOuterX - 18, 386, rvOuterX + 4, 376],
        [lvOuterX + 18, 384, lvOuterX - 6, 372],
        [apexX, apexY + 20, apexX - 4, apexY - 2],
      ];
      for (const [x1, y1, x2, y2] of arrows) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        el('path', {
          d: `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} M${(x2 - ux * 7 - uy * 4.5).toFixed(1)} ${(y2 - uy * 7 + ux * 4.5).toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} L${(x2 - ux * 7 + uy * 4.5).toFixed(1)} ${(y2 - uy * 7 - ux * 4.5).toFixed(1)}`,
        }, muscleArrowsGroup);
      }
    } else {
      muscleArrowsGroup.setAttribute('opacity', '0');
    }

    // --- PASSIVE HERZKLAPPEN ---
    // 1. Segelklappen (Trikuspidal- & Mitralklappe)
    // avOpen = 0 -> horizontal/leicht nach oben gewölbt (geschlossen)
    // avOpen = 1 -> weit nach unten in die Kammern geschwenkt (geöffnet)
    const av = state.avValveOpen;
    const leak = state.avLeak; // 0 im gesunden Herzen, >0 bei „undichte Segelklappe“

    // Rechts (Trikuspidal): Scharnier links (188, 330), rechts (244, 318)
    const triHL = [188, 330];
    const triHR = [244, 318];
    const triClosedTip = [218, 321 - state.chordaeTension * 4];
    const triTipL = [
      lerp(triClosedTip[0] - leak * 12, 198, av),
      lerp(triClosedTip[1] - leak * 10, 362, av),
    ];
    const triTipR = [
      lerp(triClosedTip[0] + leak * 10, 238, av),
      lerp(triClosedTip[1] - leak * 6, 356, av),
    ];
    tricuspidLeft.setAttribute('d',
      `M${triHL[0]} ${triHL[1]} Q${(triHL[0] + triTipL[0]) * 0.5 - 3} ${(triHL[1] + triTipL[1]) * 0.5 - 3} ${triTipL[0].toFixed(1)} ${triTipL[1].toFixed(1)} L${(triTipL[0] - 5).toFixed(1)} ${(triTipL[1] + 5).toFixed(1)} L${triHL[0]} ${triHL[1] + 6} Z`
    );
    tricuspidRight.setAttribute('d',
      `M${triHR[0]} ${triHR[1]} Q${(triHR[0] + triTipR[0]) * 0.5 + 3} ${(triHR[1] + triTipR[1]) * 0.5 - 3} ${triTipR[0].toFixed(1)} ${triTipR[1].toFixed(1)} L${(triTipR[0] + 4).toFixed(1)} ${(triTipR[1] + 5).toFixed(1)} L${triHR[0]} ${triHR[1] + 6} Z`
    );

    // Papillarmuskel & Sehnenfäden rechts
    const rvPapTip = papillary(rvPapillary, 244, rvInBot - 18, 264, rvInBot - 50, 0.47);
    const sagR = (1 - state.chordaeTension) * 6;
    const rvAnchors = [
      [lerp(triHL[0], triTipL[0], 0.65), lerp(triHL[1], triTipL[1], 0.65)],
      triTipL,
      triTipR,
      [lerp(triHR[0], triTipR[0], 0.65), lerp(triHR[1], triTipR[1], 0.65)],
    ];
    rvChordae.forEach((c, idx) => {
      const a = rvAnchors[idx];
      const mx = (a[0] + rvPapTip[0]) * 0.5 + (idx < 2 ? -sagR : sagR);
      const my = (a[1] + rvPapTip[1]) * 0.5 + sagR * 0.5;
      c.setAttribute('d', `M${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${rvPapTip[0].toFixed(1)} ${rvPapTip[1].toFixed(1)}`);
      c.setAttribute('stroke-width', (1.4 + state.chordaeTension * 0.9).toFixed(1));
    });

    // Links (Mitral): Scharnier links (374, 304), rechts (434, 308)
    const mitHL = [374, 304];
    const mitHR = [434, 308];
    const mitClosedTip = [404, 304 - state.chordaeTension * 5];
    const mitTipL = [
      lerp(mitClosedTip[0] - leak * 12, 384, av),
      lerp(mitClosedTip[1] - leak * 11, 344, av),
    ];
    const mitTipR = [
      lerp(mitClosedTip[0] + leak * 12, 424, av),
      lerp(mitClosedTip[1] - leak * 7, 346, av),
    ];
    mitralLeft.setAttribute('d',
      `M${mitHL[0]} ${mitHL[1]} Q${(mitHL[0] + mitTipL[0]) * 0.5 - 2} ${(mitHL[1] + mitTipL[1]) * 0.5 - 3} ${mitTipL[0].toFixed(1)} ${mitTipL[1].toFixed(1)} L${(mitTipL[0] - 4).toFixed(1)} ${(mitTipL[1] + 5).toFixed(1)} L${mitHL[0]} ${mitHL[1] + 6} Z`
    );
    mitralRight.setAttribute('d',
      `M${mitHR[0]} ${mitHR[1]} Q${(mitHR[0] + mitTipR[0]) * 0.5 + 2} ${(mitHR[1] + mitTipR[1]) * 0.5 - 3} ${mitTipR[0].toFixed(1)} ${mitTipR[1].toFixed(1)} L${(mitTipR[0] + 4).toFixed(1)} ${(mitTipR[1] + 5).toFixed(1)} L${mitHR[0]} ${mitHR[1] + 6} Z`
    );

    // Papillarmuskel & Sehnenfäden links
    const lvPapTip = papillary(lvPapillary, lvInR - 20, lvInBot, 410 - squeeze * 11, lvInBot - 42, -0.65);
    const sagL = (1 - state.chordaeTension) * 6;
    const lvAnchors = [
      [lerp(mitHL[0], mitTipL[0], 0.65), lerp(mitHL[1], mitTipL[1], 0.65)],
      mitTipL,
      mitTipR,
      [lerp(mitHR[0], mitTipR[0], 0.65), lerp(mitHR[1], mitTipR[1], 0.65)],
    ];
    lvChordae.forEach((c, idx) => {
      const a = lvAnchors[idx];
      const mx = (a[0] + lvPapTip[0]) * 0.5 + (idx < 2 ? -sagL : sagL);
      const my = (a[1] + lvPapTip[1]) * 0.5 + sagL * 0.5;
      c.setAttribute('d', `M${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${lvPapTip[0].toFixed(1)} ${lvPapTip[1].toFixed(1)}`);
      c.setAttribute('stroke-width', (1.4 + state.chordaeTension * 0.9).toFixed(1));
    });

    // 2. Taschenklappen (Pulmonalklappe & Aortenklappe)
    // sl = 0 -> halbmondförmige Taschen nach innen gewölbt und dicht geschlossen
    // sl = 1 -> Taschen nach oben an die Gefäßwand angelegt (weiter Durchgang!)
    const sl = state.slValveOpen;

    // Pulmonalklappe bei x = 276..308, y = 252
    const pMidX = 292;
    const pY = 252;
    const pTipLX = lerp(pMidX - 1, 279, sl);
    const pTipLY = lerp(pY + 3, 232, sl);
    const pTipRX = lerp(pMidX + 1, 305, sl);
    const pTipRY = lerp(pY + 3, 232, sl);
    pulmCuspL.setAttribute('d',
      `M276 ${pY} Q282 ${pY + (1 - sl) * 14 - sl * 6} ${pTipLX.toFixed(1)} ${pTipLY.toFixed(1)} Q284 ${pY - 5} 276 ${pY - 12} Z`
    );
    pulmCuspR.setAttribute('d',
      `M308 ${pY} Q302 ${pY + (1 - sl) * 14 - sl * 6} ${pTipRX.toFixed(1)} ${pTipRY.toFixed(1)} Q300 ${pY - 5} 308 ${pY - 12} Z`
    );

    // Aortenklappe bei x = 332..364, y = 276
    const aMidX = 348;
    const aY = 276;
    const aTipLX = lerp(aMidX - 1, 335, sl);
    const aTipLY = lerp(aY + 3, 256, sl);
    const aTipRX = lerp(aMidX + 1, 361, sl);
    const aTipRY = lerp(aY + 3, 256, sl);
    aorticCuspL.setAttribute('d',
      `M332 ${aY} Q338 ${aY + (1 - sl) * 14 - sl * 6} ${aTipLX.toFixed(1)} ${aTipLY.toFixed(1)} Q340 ${aY - 5} 332 ${aY - 12} Z`
    );
    aorticCuspR.setAttribute('d',
      `M364 ${aY} Q358 ${aY + (1 - sl) * 14 - sl * 6} ${aTipRX.toFixed(1)} ${aTipRY.toFixed(1)} Q356 ${aY - 5} 364 ${aY - 12} Z`
    );

    // --- GERICHTETER BLUTFLUSS (Pfeile & rote Blutkörperchen) ---
    streamPathsGroup.replaceChildren();
    const inflowAlpha = state.inflowRate;
    const outflowAlpha = state.outflowRate;

    // Füllungs-Strömungspfeile (Vorhöfe -> Kammern bei offenen Segelklappen)
    if (inflowAlpha > 0.08) {
      const op = (0.35 + inflowAlpha * 0.6).toFixed(2);
      const sw = (2.4 + inflowAlpha * 2.2).toFixed(1);
      // Rechts (Hohlvene -> Rechter Vorhof -> Rechte Kammer)
      el('path', {
        d: `M198 134 C198 205, 212 248, 216 300 C218 336, 224 362, 242 384`,
        fill: 'none', stroke: poorColor, 'stroke-width': sw, opacity: op,
        'stroke-linecap': 'round', 'marker-end': `url(#${idPrefix}-arr-poor)`,
      }, streamPathsGroup);
      // Links (Lungenvenen -> Linker Vorhof -> Linke Kammer)
      el('path', {
        d: `M462 198 C426 226, 408 260, 404 302 C402 336, 402 362, 396 384`,
        fill: 'none', stroke: richColor, 'stroke-width': sw, opacity: op,
        'stroke-linecap': 'round', 'marker-end': `url(#${idPrefix}-arr-rich)`,
      }, streamPathsGroup);
    }

    // Austreibungs-Strömungspfeile (Kammern -> Lungenarterie & Aorta bei offenen Taschenklappen)
    if (outflowAlpha > 0.08) {
      const op = (0.38 + outflowAlpha * 0.6).toFixed(2);
      const sw = (2.4 + outflowAlpha * 2.4).toFixed(1);
      // Rechts (Rechte Kammer -> Pulmonalklappe -> Lungenarterie)
      el('path', {
        d: `M264 386 C284 336, 290 286, 292 238 C298 182, 336 142, 418 132`,
        fill: 'none', stroke: poorColor, 'stroke-width': sw, opacity: op,
        'stroke-linecap': 'round', 'marker-end': `url(#${idPrefix}-arr-poor)`,
      }, streamPathsGroup);
      // Links (Linke Kammer -> Aortenklappe -> Aorta)
      el('path', {
        d: `M388 386 C362 344, 348 302, 348 258 C350 198, 396 89, 320 89 C290 89, 273 110, 273 148`,
        fill: 'none', stroke: richColor, 'stroke-width': sw, opacity: op,
        'stroke-linecap': 'round', 'marker-end': `url(#${idPrefix}-arr-rich)`,
      }, streamPathsGroup);
    }

    // Undichte-Klappe-Rückflussstrahl (nur im Didaktik-Vergleichsmodus aktiv!)
    if (state.backflowRate > 0.08) {
      const bop = (0.45 + state.backflowRate * 0.5).toFixed(2);
      el('path', {
        d: 'M228 358 C222 332, 214 306, 206 276',
        fill: 'none', stroke: '#b85a12', 'stroke-width': '3.5', 'stroke-dasharray': '6 4',
        opacity: bop, 'marker-end': `url(#${idPrefix}-arr-fault)`,
      }, streamPathsGroup);
      el('path', {
        d: 'M402 350 C404 320, 408 292, 412 262',
        fill: 'none', stroke: '#b85a12', 'stroke-width': '3.5', 'stroke-dasharray': '6 4',
        opacity: bop, 'marker-end': `url(#${idPrefix}-arr-fault)`,
      }, streamPathsGroup);
    }

    // Heller Rand hält die Pfeile auch auf dunklem Kammerblut erkennbar.
    flowOutline.replaceChildren();
    for (const stream of streamPathsGroup.children) {
      el('path', {
        d: stream.getAttribute('d'),
        'stroke-width': Number(stream.getAttribute('stroke-width')) + 3,
        opacity: stream.getAttribute('opacity'),
      }, flowOutline);
    }

    // Partikelpositionen entlang der anatomischen Strombahnen
    const rightInSegs = [
      [[198, 120], [198, 210], [216, 286]],
      [[216, 286], [218, 340], [248, 392]],
    ];
    const rightOutSegs = [
      [[264, 392], [288, 326], [292, 240]],
      [[292, 240], [298, 182], [336, 142], [418, 132]],
    ];
    const leftInSegs = [
      [[468, 194], [422, 224], [406, 284]],
      [[406, 284], [404, 336], [398, 392]],
    ];
    const leftOutSegs = [
      [[388, 392], [354, 330], [348, 258]],
      [[348, 258], [350, 198], [396, 89], [320, 89]],
      [[320, 89], [290, 89], [273, 110], [273, 148]],
    ];

    rightInParticles.forEach((p, i) => {
      const pos = samplePolyline(rightInSegs, flowClock + i / rightInParticles.length);
      p.setAttribute('cx', pos[0].toFixed(1));
      p.setAttribute('cy', pos[1].toFixed(1));
      p.setAttribute('opacity', (inflowAlpha > 0.05 ? 0.35 + inflowAlpha * 0.65 : 0).toFixed(2));
    });
    rightOutParticles.forEach((p, i) => {
      const pos = samplePolyline(rightOutSegs, flowClock + i / rightOutParticles.length);
      p.setAttribute('cx', pos[0].toFixed(1));
      p.setAttribute('cy', pos[1].toFixed(1));
      p.setAttribute('opacity', (outflowAlpha > 0.05 ? 0.35 + outflowAlpha * 0.65 : 0).toFixed(2));
    });
    leftInParticles.forEach((p, i) => {
      const pos = samplePolyline(leftInSegs, flowClock + i / leftInParticles.length);
      p.setAttribute('cx', pos[0].toFixed(1));
      p.setAttribute('cy', pos[1].toFixed(1));
      p.setAttribute('opacity', (inflowAlpha > 0.05 ? 0.35 + inflowAlpha * 0.65 : 0).toFixed(2));
    });
    leftOutParticles.forEach((p, i) => {
      const pos = samplePolyline(leftOutSegs, flowClock + i / leftOutParticles.length);
      p.setAttribute('cx', pos[0].toFixed(1));
      p.setAttribute('cy', pos[1].toFixed(1));
      p.setAttribute('opacity', (outflowAlpha > 0.05 ? 0.35 + outflowAlpha * 0.65 : 0).toFixed(2));
    });

    // Rückfluss-Partikel bei undichter Segelklappe
    const leakSegsL = [[[232, 366], [218, 320], [202, 266]]];
    const leakSegsR = [[[402, 362], [406, 314], [412, 256]]];
    leakParticles.forEach((p, i) => {
      const segs = i < 2 ? leakSegsL : leakSegsR;
      const pos = samplePolyline(segs, flowClock * 1.4 + (i % 2) * 0.5);
      p.setAttribute('cx', pos[0].toFixed(1));
      p.setAttribute('cy', pos[1].toFixed(1));
      p.setAttribute('opacity', (state.backflowRate > 0.08 ? 0.92 : 0).toFixed(2));
    });

    // Live-Klappen-Schilder aktualisieren
    if (!compact && avBadgeText && slBadgeText) {
      const avOpen = state.avValveOpen > 0.2;
      const slOpen = state.slValveOpen > 0.2;

      slBadgeText.textContent = slOpen ? '● Offen · Auswurf' : '○ Geschlossen';
      slBadgeText.setAttribute('fill', slOpen ? '#086c68' : '#6d625a');
      slBadgeRect.setAttribute('stroke', slOpen ? '#086c68' : '#c5b7a5');

      if (state.backflowRate > 0.08) {
        avBadgeText.textContent = '! Rückfluss';
        avBadgeText.setAttribute('fill', '#b85a12');
        avBadgeRect.setAttribute('stroke', '#b85a12');
      } else {
        avBadgeText.textContent = avOpen ? '● Offen · Füllung' : '○ Geschlossen';
        avBadgeText.setAttribute('fill', avOpen ? '#086c68' : '#6d625a');
        avBadgeRect.setAttribute('stroke', avOpen ? '#086c68' : '#c5b7a5');
      }
    }
  }

  return { update };
}
