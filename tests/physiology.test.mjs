import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ANATOMY_EXERCISES,
  CIRCULATION_EXERCISES,
  HEART_STRUCTURES,
  HEARTBEAT_SEQUENCE,
  LOAD_EXERCISES,
  QUIZ_CARDS,
  STATIONS,
} from '../src/content.mjs';
import {
  ACTIVITY_PRESETS,
  CIRCULATION_STATIONS,
  HEART_PHASES,
  evaluateActivity,
  evaluateCirculationPosition,
  evaluateHeartbeat,
} from '../src/physiology.mjs';

test('Herzzyklus: Segel- und Taschenklappen sind niemals gleichzeitig weit geöffnet', () => {
  for (let i = 0; i < 400; i++) {
    const t = i / 400;
    const s = evaluateHeartbeat(t);
    assert.ok(
      !(s.avValveOpen > 0.15 && s.slValveOpen > 0.15),
      `Beide Klappenpaare gleichzeitig offen bei t=${t.toFixed(3)} (av=${s.avValveOpen}, sl=${s.slValveOpen})`
    );
  }
});

test('Herzzyklus: Passive Klappenöffnung folgt strikt dem Druckgradienten', () => {
  for (let i = 0; i < 200; i++) {
    const s = evaluateHeartbeat(i / 200);
    if (s.avValveOpen > 0.2) {
      assert.ok(s.atrialPressure > s.ventricularPressure, `Segelklappe offen trotz pAtrium <= pVentricle bei t=${s.t}`);
    }
    if (s.slValveOpen > 0.2) {
      assert.ok(s.ventricularPressure > s.arteryPressure, `Taschenklappe offen trotz pVentricle <= pArtery bei t=${s.t}`);
    }
  }
});

test('Herzzyklus: Alle vier Phasen zeigen die erwarteten physiologischen Zustände', () => {
  // 1. Füllung (Diastole)
  const fill = evaluateHeartbeat(HEART_PHASES[0].sampleT);
  assert.equal(fill.phase.id, 'fuellung');
  assert.ok(fill.avValveOpen > 0.5, 'Segelklappen müssen während der Füllung offen sein');
  assert.equal(fill.slValveOpen, 0, 'Taschenklappen müssen während der Füllung geschlossen sein');
  assert.ok(fill.inflowRate > 0.4, 'Blut muss in die Kammern einströmen');
  assert.equal(fill.outflowRate, 0, 'Kein Auswurf während der Füllung');

  // 2. Anspannung (Beginn Systole)
  const isoC = evaluateHeartbeat(HEART_PHASES[1].sampleT);
  assert.equal(isoC.phase.id, 'anspannung');
  assert.equal(isoC.avValveOpen, 0, 'Segelklappen müssen bei Anspannung geschlossen sein');
  assert.equal(isoC.slValveOpen, 0, 'Taschenklappen bleiben während isovolumetrischer Anspannung noch zu');
  assert.ok(isoC.ventricularVolume > 0.95, 'Kammervolumen bleibt kurz maximal');

  // 3. Austreibung (Systole)
  const eject = evaluateHeartbeat(HEART_PHASES[2].sampleT);
  assert.equal(eject.phase.id, 'austreibung');
  assert.equal(eject.avValveOpen, 0, 'Segelklappen bleiben während der Austreibung geschlossen');
  assert.ok(eject.slValveOpen > 0.8, 'Taschenklappen müssen während der Austreibung offen sein');
  assert.ok(eject.outflowRate > 0.5, 'Gerichteter Auswurf in Lungenarterie und Aorta');
  assert.ok(eject.ventricularContraction > 0.7, 'Kammermuskulatur stark kontrahiert');

  // 4. Entspannung (Beginn Diastole)
  const relax = evaluateHeartbeat(HEART_PHASES[3].sampleT);
  assert.equal(relax.phase.id, 'entspannung');
  assert.equal(relax.slValveOpen, 0, 'Taschenklappen schließen passiv bei Entspannung');
  assert.ok(relax.ventricularVolume < 0.25, 'Kammervolumen am Ende der Austreibung klein');
});

test('Herzzyklus: Undichte Segelklappe führt in der Systole zu Rückfluss und geringerem Vorwärtsfluss', () => {
  const healthy = evaluateHeartbeat(0.70, { valveFault: false });
  const leaky = evaluateHeartbeat(0.70, { valveFault: true });
  assert.equal(healthy.backflowRate, 0);
  assert.ok(leaky.backflowRate > 0.4, 'Undichte Segelklappe muss Rückfluss erzeugen');
  assert.ok(leaky.outflowRate < healthy.outflowRate, 'Vorwärtsfluss muss bei Rückfluss abnehmen');
});

test('Blutkreislauf: Exakte anatomische Reihenfolge und korrekter Sauerstoffwechsel', () => {
  const expectedOrder = [
    'koerpervenen',
    'hohlvenen',
    'rechter-vorhof',
    'rechte-kammer',
    'lungenarterien',
    'lungenkapillaren',
    'lungenvenen',
    'linker-vorhof',
    'linke-kammer',
    'aorta',
    'koerperkapillaren',
  ];
  assert.deepEqual(CIRCULATION_STATIONS.map((s) => s.id), expectedOrder);

  // Lungenarterie führt sauerstoffarmes Blut!
  const lungArt = evaluateCirculationPosition(0.31);
  assert.equal(lungArt.station.id, 'lungenarterien');
  assert.equal(lungArt.oxygenLevel, 0);

  // Lungenvene führt sauerstoffreiches Blut!
  const lungVein = evaluateCirculationPosition(0.53);
  assert.equal(lungVein.station.id, 'lungenvenen');
  assert.equal(lungVein.oxygenLevel, 1);

  // Aorta führt sauerstoffreiches Blut!
  const aorta = evaluateCirculationPosition(0.75);
  assert.equal(aorta.station.id, 'aorta');
  assert.equal(aorta.oxygenLevel, 1);

  // Hohlvene führt sauerstoffarmes Blut!
  const venaCava = evaluateCirculationPosition(0.12);
  assert.equal(venaCava.station.id, 'hohlvenen');
  assert.equal(venaCava.oxygenLevel, 0);

  // Sauerstoff steigt in Lungenkapillaren und sinkt in Körperkapillaren
  const lungStart = evaluateCirculationPosition(0.37).oxygenLevel;
  const lungEnd = evaluateCirculationPosition(0.48).oxygenLevel;
  assert.ok(lungEnd > lungStart, 'Sauerstoffgehalt muss in Lungenkapillaren zunehmen');

  const bodyStart = evaluateCirculationPosition(0.83).oxygenLevel;
  const bodyEnd = evaluateCirculationPosition(0.97).oxygenLevel;
  assert.ok(bodyEnd < bodyStart, 'Sauerstoffgehalt muss in Körperkapillaren abnehmen');
});

test('Belastungsmodell: Monoton steigende, realistische Werte ohne Extrem-Fantasiezahlen', () => {
  const rest = evaluateActivity(0);
  const walk = evaluateActivity(0.33);
  const run = evaluateActivity(0.67);
  const sprint = evaluateActivity(1);

  assert.equal(ACTIVITY_PRESETS.length, 4);
  assert.ok(rest.bpm >= 60 && rest.bpm <= 80, `Realistischer Ruhepuls erwartet, erhalten: ${rest.bpm}`);
  assert.ok(sprint.bpm >= 150 && sprint.bpm <= 180, `Realistischer Belastungspuls erwartet, erhalten: ${sprint.bpm}`);
  assert.ok(rest.bpm < walk.bpm && walk.bpm < run.bpm && run.bpm < sprint.bpm);
  assert.ok(rest.transportFactor < walk.transportFactor && walk.transportFactor < run.transportFactor && run.transportFactor < sprint.transportFactor);
  assert.ok(sprint.beatDurationSec < rest.beatDurationSec, 'Herzschlagdauer verkürzt sich bei Belastung');
  assert.ok(sprint.diastoleShare < rest.diastoleShare, 'Diastolenanteil sinkt bei hoher Herzfrequenz stärker');
});

test('Didaktische Inhalte: Alle 12 Herzstrukturen, 4 Stationen, Übungen und 7 Stimmt-das-Karten sind konsistent', () => {
  assert.equal(STATIONS.length, 4);
  assert.equal(HEART_STRUCTURES.length, 12);
  for (const s of HEART_STRUCTURES) {
    assert.ok(s.anchor[0] > 0.2 && s.anchor[0] < 0.8, `Anker x außer Bereich bei ${s.id}`);
    assert.ok(s.anchor[1] > 0.05 && s.anchor[1] < 0.95, `Anker y außer Bereich bei ${s.id}`);
    assert.ok(s.text.length > 20 && s.deep.length > 20, `Text oder Vertiefung fehlt bei ${s.id}`);
  }
  assert.equal(HEARTBEAT_SEQUENCE.length, 4);
  assert.ok(ANATOMY_EXERCISES.length >= 4);
  assert.ok(CIRCULATION_EXERCISES.length >= 4);
  assert.ok(LOAD_EXERCISES.length >= 2);
  assert.equal(QUIZ_CARDS.length, 7);

  // Prüfe, dass alle 5 Pflicht-Fehlvorstellungen in den Stimmt-das-Karten vorkommen
  const combined = QUIZ_CARDS.map((c) => c.statement.toLowerCase()).join(' | ');
  assert.ok(combined.includes('arterien') && combined.includes('sauerstoffreiches'));
  assert.ok(combined.includes('blau'));
  assert.ok(combined.includes('einzigen pumpe'));
  assert.ok(combined.includes('herzklappen') && combined.includes('muskeln'));
  assert.ok(combined.includes('lungen- und körperkreislauf'));
});

test('Alle vier Blutwege schließen lückenlos und folgen den elf Zeitabschnitten', async () => {
  const { BODY_ROUTES } = await import('../src/circulation-view.js');
  assert.equal(Object.keys(BODY_ROUTES).length, 4);
  for (const path of Object.values(BODY_ROUTES)) {
    assert.equal(path.length, CIRCULATION_STATIONS.length);
    path.forEach(({ pts, tStart, tEnd }, i) => {
      assert.deepEqual(pts.at(-1), path[(i + 1) % path.length].pts[0]);
      assert.equal(tStart, CIRCULATION_STATIONS[i].tStart);
      assert.equal(tEnd, CIRCULATION_STATIONS[i].tEnd);
    });
  }
});

test('Die dargestellte Systolendauer entspricht der Belastungsanzeige', async () => {
  const { activityBeatPhase } = await import('../src/physiology.mjs');
  for (const level of [0, 0.33, 0.67, 1]) {
    const activity = evaluateActivity(level);
    let pumping = 0;
    for (let i = 0; i < 1000; i++) {
      const t = activityBeatPhase((i + 0.5) / 1000, activity);
      if (t >= 0.48 && t < 0.86) pumping++;
    }
    assert.equal(pumping, activity.systoleShare * 10);
  }
});
