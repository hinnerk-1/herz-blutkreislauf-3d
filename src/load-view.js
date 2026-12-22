// Station 4: Ruhe und körperliche Belastung – gekoppelte Darstellung aus
// synchron schlagendem Herzmodell und arbeitender Beinmuskulatur (Sauerstoffanlieferung).

import { createHeartbeatView } from './heartbeat-view.js';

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

/**
 * Erzeugt die kombinierte Belastungsbühne:
 * - heartSvg: kompaktes, echtes Herzzyklus-Modell (nutzt exakt denselben Herzzyklus-Kern)
 * - muscleSvg: Bluttransport-Brücke (Aorta -> Muskelkapillare -> arbeitende Muskelzellen -> Vene)
 */
export function createLoadView(heartSvg, muscleSvg) {
  const heart = createHeartbeatView(heartSvg, { compact: true, idPrefix: 'ld' });

  muscleSvg.setAttribute('viewBox', '0 0 420 340');
  muscleSvg.replaceChildren();

  const defs = el('defs', {}, muscleSvg);

  const muscleGrad = el('linearGradient', { id: 'ld-muscle-grad', x1: '0%', y1: '0%', x2: '0%', y2: '100%' }, defs);
  const mStop1 = el('stop', { offset: '0%', 'stop-color': '#d78c7a' }, muscleGrad);
  const mStop2 = el('stop', { offset: '100%', 'stop-color': '#9f4739' }, muscleGrad);

  const capGrad = el('linearGradient', { id: 'ld-cap-grad', gradientUnits: 'userSpaceOnUse', x1: '118', y1: '0', x2: '302', y2: '0' }, defs);
  el('stop', { offset: '0%', 'stop-color': '#c2362b' }, capGrad);
  const capEnd = el('stop', { offset: '100%', 'stop-color': '#2f5f87' }, capGrad);

  const arrRich = el('marker', { id: 'ld-arr-r', viewBox: '0 0 10 10', refX: '7', refY: '5', markerWidth: '5', markerHeight: '5', orient: 'auto' }, defs);
  el('path', { d: 'M1 1.5 L8.5 5 L1 8.5 Z', fill: '#c2362b' }, arrRich);
  const arrPoor = el('marker', { id: 'ld-arr-p', viewBox: '0 0 10 10', refX: '7', refY: '5', markerWidth: '5', markerHeight: '5', orient: 'auto' }, defs);
  const arrPoorPath = el('path', { d: 'M1 1.5 L8.5 5 L1 8.5 Z', fill: '#2f5f87' }, arrPoor);
  const arrO2 = el('marker', { id: 'ld-arr-o2', viewBox: '0 0 10 10', refX: '7', refY: '5', markerWidth: '4.5', markerHeight: '4.5', orient: 'auto' }, defs);
  el('path', { d: 'M1 1.5 L8.5 5 L1 8.5 Z', fill: '#086c68' }, arrO2);

  // Titel
  el('text', { x: '16', y: '24', fill: '#282725', 'font-family': 'Georgia, serif', 'font-size': '15', 'font-weight': '700' }, muscleSvg).textContent = 'Sauerstofftransport zum Muskel';
  const subLabel = el('text', { x: '16', y: '42', fill: '#6d625a', 'font-family': 'system-ui, sans-serif', 'font-size': '12' }, muscleSvg);
  subLabel.textContent = 'Arbeitende Muskelzellen fordern mehr O₂ an';

  // Zuführende Arterie (vom Herzen -> Muskelkapillare)
  el('path', { d: 'M16 94 L126 94', stroke: '#c2362b', 'stroke-width': '16', 'stroke-linecap': 'round' }, muscleSvg);
  el('path', { d: 'M24 94 L94 94', stroke: '#fffaf4', 'stroke-width': '2', 'marker-end': 'url(#ld-arr-r)', opacity: '0.85' }, muscleSvg);
  el('text', { x: '18', y: '78', fill: '#883b32', 'font-family': 'system-ui, sans-serif', 'font-size': '11.5', 'font-weight': '700' }, muscleSvg).textContent = 'Vom Herzen (O₂-reich)';

  // Kapillare entlang des Muskels (als abgerundetes Rechteck -> Safari/WebKit-Gradient garantiert sichtbar)
  el('rect', { x: '116', y: '86', width: '188', height: '16', rx: '8', fill: 'url(#ld-cap-grad)' }, muscleSvg);

  // Abführende Vene (zurück zum Herzen -> Lunge)
  const returnVein = el('path', { d: 'M296 94 L404 94', stroke: '#2f5f87', 'stroke-width': '16', 'stroke-linecap': 'round' }, muscleSvg);
  el('text', { x: '402', y: '78', 'text-anchor': 'end', fill: '#4e5d6c', 'font-family': 'system-ui, sans-serif', 'font-size': '11.5', 'font-weight': '700' }, muscleSvg).textContent = 'Zurück (O₂-arm)';

  // Blutkörperchen im Gefäß (8 Zellen, Geschwindigkeit direkt proportional zum Bluttransport!)
  const rbcNodes = Array.from({ length: 8 }, () =>
    el('ellipse', { rx: '7.5', ry: '4.8', fill: '#c8372d', stroke: '#fffaf4', 'stroke-width': '1.4' }, muscleSvg)
  );

  // Übergangszone: O₂-Abgabe aus der Kapillare in die Muskelzellen (1..5 aktive Pfeile je nach Belastung!)
  const o2Arrows = [148, 180, 212, 244, 276].map((x) => {
    const g = el('g', {}, muscleSvg);
    el('path', { d: `M${x} 106 L${x} 142`, stroke: '#086c68', 'stroke-width': '2.8', 'marker-end': 'url(#ld-arr-o2)' }, g);
    const label = el('text', {
      x: x + 2, y: '130', fill: '#07534f', 'font-family': 'system-ui, sans-serif', 'font-size': '10.5', 'font-weight': '800',
    }, g);
    label.textContent = 'O₂';
    return g;
  });

  // Arbeitender Skelettmuskel (Beinmuskel-Bündel mit sichtbarer Muskelaktivität)
  const muscleGroup = el('g', { transform: 'translate(42, 152)' }, muscleSvg);
  const muscleBody = el('path', {
    d: 'M14 48 C68 6, 268 6, 322 48 C268 90, 68 90, 14 48 Z',
    fill: 'url(#ld-muscle-grad)', stroke: '#7a3429', 'stroke-width': '2',
  }, muscleGroup);
  // Sehnenansätze links/rechts
  el('path', { d: 'M0 42 L20 45 L20 51 L0 54 Z', fill: '#e8dcc9', stroke: '#9f8b74', 'stroke-width': '1.2' }, muscleGroup);
  el('path', { d: 'M336 42 L316 45 L316 51 L336 54 Z', fill: '#e8dcc9', stroke: '#9f8b74', 'stroke-width': '1.2' }, muscleGroup);

  // Muskelfaser-Linien
  const fibers = [
    el('path', { d: 'M46 48 Q168 24 290 48', fill: 'none', stroke: '#f0c7bc', 'stroke-width': '1.6', opacity: '0.55' }, muscleGroup),
    el('path', { d: 'M36 48 Q168 48 300 48', fill: 'none', stroke: '#f0c7bc', 'stroke-width': '1.6', opacity: '0.6' }, muscleGroup),
    el('path', { d: 'M46 48 Q168 72 290 48', fill: 'none', stroke: '#f0c7bc', 'stroke-width': '1.6', opacity: '0.55' }, muscleGroup),
  ];

  el('text', { x: '168', y: '53', 'text-anchor': 'middle', fill: '#fffaf4', 'font-family': 'Georgia, serif', 'font-size': '15', 'font-weight': '700' }, muscleGroup).textContent = 'Beinmuskulatur';
  const muscleStateLabel = el('text', { x: '168', y: '108', 'text-anchor': 'middle', fill: '#282725', 'font-family': 'system-ui, sans-serif', 'font-size': '12.5', 'font-weight': '700' }, muscleGroup);
  muscleStateLabel.textContent = 'Ruhezustand · geringer O₂-Bedarf';

  // Rückweg-Hinweis unten
  el('path', {
    d: 'M364 106 C384 134, 384 268, 340 296 L78 296 C38 296, 30 250, 30 226',
    fill: 'none', stroke: '#c5b7a5', 'stroke-width': '1.6', 'stroke-dasharray': '5 4',
  }, muscleSvg);
  const loopNote = el('text', {
    x: '210', y: '316', 'text-anchor': 'middle', fill: '#6d625a',
    'font-family': 'system-ui, sans-serif', 'font-size': '11.5',
  }, muscleSvg);
  loopNote.textContent = 'Schnellerer Herzschlag → mehr Blutdurchgänge pro Minute → mehr O₂ im Muskel';

  let flowPhase = 0;
  let musclePulse = 0;

  /**
   * Aktualisiert sowohl das Herzzyklus-Modell als auch die Muskel-Sauerstoffanlieferung.
   */
  function update({ hbState, activity, dt = 0, colorMode = 'didactic', reducedMotion = false }) {
    const poorColor = colorMode === 'natural' ? '#6e232a' : '#2f5f87';
    capEnd.setAttribute('stop-color', poorColor);
    returnVein.setAttribute('stroke', poorColor);
    arrPoorPath.setAttribute('fill', poorColor);

    heart.update(hbState, { dt: reducedMotion ? 0 : dt * activity.rateFactor, colorMode, showLabels: false });

    // Flussgeschwindigkeit im Gefäß entspricht direkt dem relativen Bluttransport (1.0x bis 3.4x)
    if (!reducedMotion) {
      flowPhase = (flowPhase + dt * 0.22 * activity.transportFactor) % 1;
      musclePulse = (musclePulse + dt * (0.6 + activity.level * 2.4)) % 1;
    } else {
      flowPhase = 0.25;
      musclePulse = 0;
    }

    // Blutkörperchen im Gefäß positionieren und beim Passieren der Kapillare umfärben
    rbcNodes.forEach((node, i) => {
      const p = (flowPhase + i / rbcNodes.length) % 1;
      const x = lerp(20, 400, p);
      node.setAttribute('cx', x.toFixed(1));
      node.setAttribute('cy', (94 + Math.sin(p * Math.PI * 4) * 1.4).toFixed(1));
      node.setAttribute('fill', p < 0.48 ? '#c8372d' : p < 0.65 ? '#944a53' : poorColor);
    });

    // Anzahl & Intensität der O2-Übergangspfeile skaliert sichtbar mit dem Sauerstoffbedarf!
    const activeCount = Math.max(1, Math.min(5, Math.round(1 + activity.level * 4)));
    o2Arrows.forEach((g, idx) => {
      const visible = idx < activeCount;
      g.setAttribute('opacity', visible ? (0.72 + activity.level * 0.28).toFixed(2) : '0.12');
    });

    // Muskelspannung / leichte Kontraktionsbewegung bei körperlicher Aktivität
    const flex = reducedMotion ? activity.level * 6 : activity.level * (5 + 5 * Math.sin(musclePulse * Math.PI * 2));
    const topY = 6 - flex * 0.6;
    const botY = 90 + flex * 0.6;
    muscleBody.setAttribute('d', `M14 48 C68 ${topY.toFixed(1)}, 268 ${topY.toFixed(1)}, 322 48 C268 ${botY.toFixed(1)}, 68 ${botY.toFixed(1)}, 14 48 Z`);
    fibers[0].setAttribute('d', `M46 48 Q168 ${(24 - flex * 0.5).toFixed(1)} 290 48`);
    fibers[2].setAttribute('d', `M46 48 Q168 ${(72 + flex * 0.5).toFixed(1)} 290 48`);

    mStop1.setAttribute('stop-color', activity.level > 0.45 ? '#cf7765' : '#d78c7a');
    mStop2.setAttribute('stop-color', activity.level > 0.45 ? '#8f3628' : '#9f4739');

    subLabel.textContent = `Sauerstoffbedarf: ${activity.demandLabel} · Bluttransport: ca. ${activity.transportFactor.toFixed(1).replace('.', ',')}× Ruhe`;
    muscleStateLabel.textContent =
      activity.level < 0.2
        ? 'Ruhezustand · geringer O₂-Bedarf'
        : activity.level < 0.5
          ? 'Leichte Muskelarbeit · mehr O₂ benötigt'
          : activity.level < 0.85
            ? 'Kräftige Muskelarbeit · hoher O₂-Verbrauch'
            : 'Sehr starke Muskelarbeit · maximaler O₂-Bedarf';
  }

  return { update };
}
