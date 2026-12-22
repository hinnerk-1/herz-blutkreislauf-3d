import { createAnatomyStage } from './src/anatomy-view.js';
import { createCirculationView } from './src/circulation-view.js';
import {
  ANATOMY_EXERCISES,
  CIRCULATION_EXERCISES,
  DEFAULT_VISIBLE_STRUCTURE_IDS,
  HEART_STRUCTURES,
  HEARTBEAT_SEQUENCE,
  LOAD_EXERCISES,
  QUIZ_CARDS,
  STATIONS,
} from './src/content.mjs';
import { createHeartbeatView } from './src/heartbeat-view.js';
import { createLoadView } from './src/load-view.js';
import {
  ACTIVITY_PRESETS,
  CIRCULATION_STATIONS,
  HEART_PHASES,
  activityBeatPhase,
  evaluateActivity,
  evaluateHeartbeat,
} from './src/physiology.mjs';

const $ = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Zentraler Anwendungszustand
let stationIndex = 0;
let selectedStructureId = HEART_STRUCTURES[0].id;
let showAllLabels = false;
let colorMode = 'didactic'; // 'didactic' (Rot/Blau) | 'natural' (Hell-/Dunkelrot)

// Station 2: Herzzyklus
let hbPhase = HEART_PHASES[0].sampleT;
let hbPlaying = !reducedMotion.matches;
let hbSpeed = 0.5;
let hbMode = 'dynamic';
let hbValveFault = false;

// Station 3: Kreislauf
let circU = 0.18; // startet im rechten Vorhof
let circPlaying = !reducedMotion.matches;
let circRoute = 'beine';
let circFilter = 'all';

// Station 4: Ruhe & Belastung
let activityLevel = 0.0;
let loadPlaying = !reducedMotion.matches;
let loadBeatPhase = 0.15;

// Animationsschleife (nur aktiv für die aktuell sichtbare Station -> schont iPad-Akku)
let rafId = 0;
let lastFrameTime = 0;

// =========================================================================
// 1. NAVIGATION & LERNWEG
// =========================================================================
const lessonList = $('lesson-list');
for (const [index, st] of STATIONS.entries()) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.lesson = st.id;
  btn.innerHTML = `<strong>${index + 1}. ${st.title}</strong><span>${st.subtitle}</span>`;
  btn.addEventListener('click', () => showStation(st.id));
  lessonList.append(btn);
}

function setMenuOpen(open, restoreFocus = false) {
  $('lesson-nav').hidden = !open;
  $('learn').setAttribute('aria-expanded', String(open));
  if (open) {
    const active = $('lesson-nav').querySelector('[aria-current="step"]') || $('lesson-nav').querySelector('button');
    active?.focus();
  } else if (restoreFocus) {
    $('learn').focus();
  }
}

function showStation(id, focusHeading = true) {
  const idx = STATIONS.findIndex((s) => s.id === id);
  if (idx < 0) return;
  if (focusHeading && idx !== stationIndex) history.pushState(null, '', '#station/' + id);
  if (id !== 'belastung' && pulseTimerId) stopPulseTimer(true);
  stationIndex = idx;
  $('learn').textContent = `Lernweg · ${idx + 1}/${STATIONS.length}`;
  const station = STATIONS[idx];

  for (const s of STATIONS) {
    $(s.id).hidden = s.id !== id;
  }
  for (const btn of lessonList.querySelectorAll('button')) {
    if (btn.dataset.lesson === id) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
  }

  $('question').textContent = station.question;
  $('subtitle').textContent = station.prompt;

  const prev = STATIONS[idx - 1];
  const next = STATIONS[idx + 1];

  $('prev-lesson').hidden = !prev;
  $('prev-lesson').textContent = prev ? '‹ Zurück' : '';
  $('prev-lesson').setAttribute('aria-label', prev ? `Zurück: ${prev.title}` : 'Zurück');

  $('next-lesson').hidden = !next;
  $('next-lesson').textContent = next ? `Weiter: ${next.shortTitle || next.title} ›` : '';
  $('next-lesson').setAttribute('aria-label', next ? `Weiter: ${next.title}` : 'Weiter');

  $('foot-prev').hidden = !prev;
  $('foot-prev').textContent = prev ? `‹ Zurück: ${prev.title}` : '';

  $('foot-next').hidden = !next;
  $('foot-next').textContent = next ? `Weiter: ${next.title} ›` : '';

  setMenuOpen(false);
  $('quiz').open = false;
  showQuizCard(station.defaultCard);

  if (id === 'anatomie') {
    requestAnimationFrame(() => anatomyStage.refresh());
  } else if (id === 'herzschlag') {
    updateHbControls();
    renderHeartbeat(0);
  } else if (id === 'kreislauf') {
    renderCirculation();
  } else if (id === 'belastung') {
    renderLoad(0);
  }

  ensureAnimationLoop();

  if (focusHeading) {
    $('question').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

$('learn').addEventListener('click', () => setMenuOpen($('lesson-nav').hidden, !$('lesson-nav').hidden));
$('close-learn').addEventListener('click', () => setMenuOpen(false, true));
$('limits').addEventListener('click', () => $('limits-dialog').showModal());

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !$('lesson-nav').hidden && !$('limits-dialog').open) {
    setMenuOpen(false, true);
  }
});
document.addEventListener('click', (event) => {
  if (!$('lesson-nav').hidden && !$('lesson-nav').contains(event.target) && !$('learn').contains(event.target)) {
    setMenuOpen(false);
  }
});

for (const id of ['prev-lesson', 'foot-prev']) {
  $(id).addEventListener('click', () => {
    if (stationIndex > 0) showStation(STATIONS[stationIndex - 1].id);
  });
}
for (const id of ['next-lesson', 'foot-next']) {
  $(id).addEventListener('click', () => {
    if (stationIndex < STATIONS.length - 1) showStation(STATIONS[stationIndex + 1].id);
  });
}

// =========================================================================
// 2. STATION 1 – ANATOMISCHES HERZMODELL
// =========================================================================
const structureSelect = $('structure-select');
for (const s of HEART_STRUCTURES) {
  structureSelect.add(new Option(s.name, s.id));
}

const anatomyStage = createAnatomyStage({
  stage: $('anatomy-stage'),
  img: $('anatomy-image'),
  leaders: $('anatomy-leaders'),
  pins: $('anatomy-pins'),
  structures: HEART_STRUCTURES,
  defaultVisibleIds: DEFAULT_VISIBLE_STRUCTURE_IDS,
  onSelect: selectStructure,
});

function selectStructure(id) {
  const item = HEART_STRUCTURES.find((s) => s.id === id) || HEART_STRUCTURES[0];
  selectedStructureId = item.id;
  structureSelect.value = item.id;
  $('structure-swatch').style.backgroundColor = item.swatch;
  $('structure-category').textContent = item.category;
  $('structure-title').textContent = item.name;
  $('structure-info').textContent = item.text;
  $('structure-deep').textContent = item.deep;

  const goBtn = $('structure-explore');
  const goTarget = item.go || 'herzschlag';
  goBtn.dataset.go = goTarget;
  if (goTarget === 'kreislauf') goBtn.textContent = 'Im Blutkreislauf verfolgen ›';
  else if (goTarget === 'belastung') goBtn.textContent = 'Bei Belastung vergleichen ›';
  else goBtn.textContent = 'Beim Herzschlag beobachten ›';

  anatomyStage.select(item.id);
}

structureSelect.addEventListener('change', (e) => selectStructure(e.target.value));
$('toggle-labels').addEventListener('click', () => {
  showAllLabels = !showAllLabels;
  $('toggle-labels').setAttribute('aria-pressed', String(showAllLabels));
  $('toggle-labels').textContent = showAllLabels ? 'Weniger Beschriftungen' : 'Alle Beschriftungen';
  anatomyStage.setShowAll(showAllLabels);
});
$('structure-explore').addEventListener('click', () => {
  const target = $('structure-explore').dataset.go;
  if (target === 'kreislauf') {
    const id = selectedStructureId === 'lungenarterie' ? 'lungenarterien' : selectedStructureId;
    const step = CIRCULATION_STATIONS.find(st => st.id === id);
    if (step) {
      circPlaying = false;
      circFilter = 'all';
      circU = (step.tStart + step.tEnd) / 2;
      updateCircControls();
    }
  } else if (target === 'herzschlag') {
    hbMode = 'dynamic';
    hbValveFault = false;
    hbPlaying = false;
    const eject = ['taschenklappen', 'rechte-kammer', 'linke-kammer'].includes(selectedStructureId);
    hbPhase = HEART_PHASES[eject ? 2 : 0].sampleT;
  }
  showStation(target);
});

// =========================================================================
// 3. STATION 2 – AKTIVER HERZSCHLAG
// =========================================================================
const heartbeatView = createHeartbeatView($('heartbeat-svg'));
const hbPhaseButtons = $('hb-phase-buttons');

for (const ph of HEART_PHASES) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.phaseIndex = String(ph.index);
  btn.textContent = `${ph.index + 1}. ${ph.short}`;
  btn.addEventListener('click', () => {
    hbPlaying = false;
    hbMode = 'dynamic';
    hbPhase = ph.sampleT;
    renderHeartbeat(0);
    updateHbControls();
  });
  hbPhaseButtons.append(btn);
}

function updateHbControls() {
  $('hb-phase-tag').hidden = hbMode === 'specimen';
  $('herzschlag').querySelector('.graphic-legend').hidden = hbMode === 'specimen';
  $('hb-play').textContent = hbPlaying && hbMode === 'dynamic' ? 'Anhalten' : 'Abspielen';
  $('hb-play').setAttribute('aria-pressed', String(hbPlaying && hbMode === 'dynamic'));
  for (const btn of document.querySelectorAll('[data-hb-speed]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.hbSpeed) === hbSpeed));
  }
  for (const btn of document.querySelectorAll('[data-hb-mode]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.hbMode === hbMode));
  }
  $('hb-dynamic-wrap').hidden = hbMode !== 'dynamic';
  $('hb-specimen-wrap').hidden = hbMode !== 'specimen';
  $('hb-caption').textContent =
    hbMode === 'dynamic'
      ? 'Blick von vorn · Deine rechte Herzhälfte siehst du links im Bild.'
      : 'Schnittbild zum Vergleich · Mit „Abspielen“ zurück zum bewegten Modell';

  $('hb-fault').textContent = hbValveFault ? 'Gesunde Klappen zeigen' : 'Undichte Segelklappen testen';
  $('hb-fault').setAttribute('aria-pressed', String(hbValveFault));
  $('hb-fault-note').hidden = !hbValveFault;
  $('hb-key-poor').classList.toggle('natural', colorMode === 'natural');
  $('hb-key-poor').textContent =
    colorMode === 'natural' ? 'Sauerstoffarmes Blut (dunkelrot)' : 'Sauerstoffarmes Blut (Merkfarbe)';
}

function renderHeartbeat(dt = 0) {
  const state = evaluateHeartbeat(hbPhase, { valveFault: hbValveFault });
  heartbeatView.update(state, { dt, colorMode, showLabels: true });

  const pct = Math.min(99, Math.round(state.t * 100));
  $('hb-range').value = String(pct);
  $('hb-range-out').textContent = `${pct} %`;
  $('hb-range').setAttribute('aria-valuetext', `${state.phase.name}, ${pct} Prozent des Herzzyklus`);

  if ($('hb-phase-tag').textContent !== state.phase.name) $('hb-phase-tag').textContent = state.phase.name;
  $('hb-phase-title').textContent = state.phase.name;
  const leaking = state.backflowRate > 0.08;
  $('hb-phase-summary').textContent = leaking
    ? 'Die Kammern drücken Blut durch die undichten Segelklappen zurück in die Vorhöfe. Die orangefarbenen Pfeile zeigen den Rückfluss.'
    : state.phase.summary;
  $('hb-phase-deep').textContent = `${hbValveFault ? 'Zum Vergleich im gesunden Herzen · ' : ''}${state.phase.deepName}: ${state.phase.deepText}`;
  $('hb-pressure-cause').textContent = leaking && state.slValveOpen <= 0.2
    ? 'Der Druck in den Kammern ist höher als in den Vorhöfen. Die Taschenklappen sind geschlossen, die Segelklappen bleiben undicht.'
    : state.pressureCause;

  $('hb-p-atrium').style.width = `${Math.round(state.atrialPressure * 100)}%`;
  $('hb-p-ventricle').style.width = `${Math.round(state.ventricularPressure * 100)}%`;
  $('hb-p-artery').style.width = `${Math.round(state.arteryPressure * 100)}%`;

  for (const btn of hbPhaseButtons.querySelectorAll('button')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.phaseIndex) === state.phase.index));
  }
}

$('hb-play').addEventListener('click', () => {
  hbPlaying = hbMode === 'specimen' || !hbPlaying;
  hbMode = 'dynamic';
  updateHbControls();
  ensureAnimationLoop();
});

$('hb-step-next').addEventListener('click', () => {
  hbPlaying = false;
  hbMode = 'dynamic';
  const current = evaluateHeartbeat(hbPhase).phase.index;
  const nextIdx = (current + 1) % HEART_PHASES.length;
  hbPhase = HEART_PHASES[nextIdx].sampleT;
  renderHeartbeat(0);
  updateHbControls();
});

$('hb-range').addEventListener('input', (e) => {
  hbPlaying = false;
  hbMode = 'dynamic';
  hbPhase = Number(e.target.value) / 100;
  renderHeartbeat(0);
  updateHbControls();
});

for (const btn of document.querySelectorAll('[data-hb-speed]')) {
  btn.addEventListener('click', () => {
    hbMode = 'dynamic';
    hbSpeed = Number(btn.dataset.hbSpeed);
    updateHbControls();
    ensureAnimationLoop();
  });
}
for (const btn of document.querySelectorAll('[data-hb-mode]')) {
  btn.addEventListener('click', () => {
    hbMode = btn.dataset.hbMode;
    updateHbControls();
    ensureAnimationLoop();
  });
}
$('hb-fault').addEventListener('click', () => {
  hbMode = 'dynamic';
  hbPlaying = false;
  hbValveFault = !hbValveFault;
  if (hbValveFault) {
    // Direkt die Austreibungsphase zeigen, damit der Rückfluss sofort sichtbar wird
    hbPhase = HEART_PHASES[2].sampleT;
  }
  renderHeartbeat(0);
  updateHbControls();
});

// =========================================================================
// 4. STATION 3 – LUNGEN- UND KÖRPERKREISLAUF
// =========================================================================
const circulationView = createCirculationView($('circulation-svg'), $('gas-exchange-svg'));
const pathListEl = $('circ-path-list');

for (const st of CIRCULATION_STATIONS) {
  const li = document.createElement('li');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.circStation = st.id;
  btn.textContent = `${st.order}. ${st.name}`;
  btn.addEventListener('click', () => {
    circPlaying = false;
    circU = (st.tStart + st.tEnd) / 2;
    renderCirculation();
    updateCircControls();
  });
  li.append(btn);
  pathListEl.append(li);
}

function updateCircControls() {
  $('circ-play').textContent = circPlaying ? 'Anhalten' : 'Blutkörperchen folgen';
  $('circ-play').setAttribute('aria-pressed', String(circPlaying));

  for (const btn of document.querySelectorAll('[data-route]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.route === circRoute));
  }
  for (const btn of document.querySelectorAll('[data-circ-filter]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.circFilter === circFilter));
  }
  for (const btn of document.querySelectorAll('[data-color-mode]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.colorMode === colorMode));
  }

  if (colorMode === 'natural') {
    $('color-notice-title').textContent = 'Realistische Rottöne aktiv:';
    $('color-notice-text').textContent = 'Sauerstoffreiches Blut ist hellrot, sauerstoffarmes Blut dunkelrot – Blut im Körper ist niemals blau.';
  } else {
    $('color-notice-title').textContent = 'Hinweis zur Farbcodierung:';
    $('color-notice-text').textContent = 'Blau dient hier als grafische Merkfarbe für sauerstoffarmes Blut. In Wirklichkeit ist Blut immer rot – sauerstoffreiches Blut ist hellrot, sauerstoffarmes dunkelrot.';
  }
}

function renderCirculation() {
  const info = circulationView.update({
    u: circU,
    route: circRoute,
    filter: circFilter,
    colorMode,
  });

  const pct = Math.min(99, Math.round(info.u * 100));
  $('circ-range').value = String(pct);
  $('circ-step-out').textContent = `${info.station.order} / ${CIRCULATION_STATIONS.length}`;
  $('circ-range').setAttribute('aria-valuetext', `Station ${info.station.order} von ${CIRCULATION_STATIONS.length}: ${info.station.name}`);

  const o2Tag =
    info.station.oxygen === 'reich'
      ? 'sauerstoffreich'
      : info.station.oxygen === 'arm'
        ? 'sauerstoffarm'
        : info.station.oxygen === 'austausch-lunge'
          ? 'nimmt O₂ auf'
          : 'gibt O₂ ab';

  $('circ-station-meta').textContent = `Schritt ${info.station.order} von ${CIRCULATION_STATIONS.length} · ${info.station.vesselType} · ${o2Tag}`;
  $('circ-station-title').textContent = info.station.name;
  $('circ-station-short').textContent = info.station.short;
  $('circ-station-detail').textContent = info.station.detail;

  for (const btn of pathListEl.querySelectorAll('button')) {
    if (btn.dataset.circStation === info.station.id) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
  }
}

function jumpCircStationStep(delta) {
  circPlaying = false;
  const current = circulationView.update({ u: circU, route: circRoute, filter: circFilter, colorMode }).station;
  const idx = CIRCULATION_STATIONS.findIndex((s) => s.id === current.id);
  const nextIdx = (idx + delta + CIRCULATION_STATIONS.length) % CIRCULATION_STATIONS.length;
  const target = CIRCULATION_STATIONS[nextIdx];
  circU = (target.tStart + target.tEnd) / 2;
  renderCirculation();
  updateCircControls();
}

$('circ-play').addEventListener('click', () => {
  circPlaying = !circPlaying;
  updateCircControls();
  ensureAnimationLoop();
});
$('circ-next-stop').addEventListener('click', () => jumpCircStationStep(1));
$('circ-prev-stop').addEventListener('click', () => jumpCircStationStep(-1));
$('circ-jump-lung').addEventListener('click', () => {
  circPlaying = false;
  if (circFilter === 'koerper') circFilter = 'lunge';
  const lung = CIRCULATION_STATIONS.find((s) => s.id === 'lungenkapillaren');
  circU = (lung.tStart + lung.tEnd) / 2;
  renderCirculation();
  updateCircControls();
});
$('circ-range').addEventListener('input', (e) => {
  circPlaying = false;
  circU = Number(e.target.value) / 100;
  renderCirculation();
  updateCircControls();
});

for (const btn of document.querySelectorAll('[data-route]')) {
  btn.addEventListener('click', () => {
    circRoute = btn.dataset.route;
    renderCirculation();
    updateCircControls();
  });
}
for (const btn of document.querySelectorAll('[data-circ-filter]')) {
  btn.addEventListener('click', () => {
    circFilter = btn.dataset.circFilter;
    renderCirculation();
    updateCircControls();
  });
}
for (const btn of document.querySelectorAll('[data-color-mode]')) {
  btn.addEventListener('click', () => {
    colorMode = btn.dataset.colorMode;
    renderCirculation();
    updateCircControls();
    updateHbControls();
    if (!$('herzschlag').hidden) renderHeartbeat(0);
    if (!$('belastung').hidden) renderLoad(0);
  });
}

// =========================================================================
// 5. STATION 4 – RUHE UND KÖRPERLICHE BELASTUNG
// =========================================================================
const loadView = createLoadView($('load-heart-svg'), $('load-muscle-svg'));
const activityPresetsEl = $('activity-presets');

for (const preset of ACTIVITY_PRESETS) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.activityLevel = String(preset.level);
  btn.textContent = preset.short;
  btn.addEventListener('click', () => {
    activityLevel = preset.level;
    renderLoad(0);
    updateLoadControls();
  });
  activityPresetsEl.append(btn);
}

function updateLoadControls() {
  $('load-play').textContent = loadPlaying ? 'Simulation anhalten' : 'Simulation starten';
  $('load-play').setAttribute('aria-pressed', String(loadPlaying));

  let closest = ACTIVITY_PRESETS[0];
  for (const p of ACTIVITY_PRESETS) {
    if (Math.abs(p.level - activityLevel) < Math.abs(closest.level - activityLevel)) closest = p;
  }
  for (const btn of activityPresetsEl.querySelectorAll('button')) {
    const lv = Number(btn.dataset.activityLevel);
    btn.setAttribute('aria-pressed', String(Math.abs(lv - activityLevel) < 0.08));
  }
  $('activity-range').value = String(Math.round(activityLevel * 100));
  $('activity-value').textContent = Math.abs(closest.level - activityLevel) < 0.08 ? closest.label : `${Math.round(activityLevel * 100)} %`;
}

function renderLoad(dt = 0) {
  const act = evaluateActivity(activityLevel);
  const hbState = evaluateHeartbeat(activityBeatPhase(loadBeatPhase, act));
  loadView.update({
    hbState,
    activity: act,
    dt,
    colorMode,
    reducedMotion: reducedMotion.matches || !loadPlaying,
  });

  const factorStr = act.transportFactor.toFixed(1).replace('.', ',');
  const secStr = act.beatDurationSec.toFixed(2).replace('.', ',');

  $('load-heart-badge').textContent = `ca. ${act.bpm} Schläge/min`;
  $('load-flow-badge').textContent = `${factorStr}× Ruhe`;
  $('load-demand-text').textContent = act.demandLabel;
  $('load-demand-meter').style.width = `${Math.round(20 + act.level * 80)}%`;
  $('load-bpm-text').textContent = `ca. ${act.bpm} Schläge/min`;
  $('load-beat-duration').textContent = `Ein Herzschlag dauert ca. ${secStr} s (Entspannung und Füllung ~${act.diastoleShare} %, Anspannung und Auswurf ~${act.systoleShare} %).`;
  $('load-transport-text').textContent = `ca. ${factorStr}× Ruhe`;
  $('load-transport-meter').style.width = `${Math.round((act.transportFactor / 3.6) * 100)}%`;
  $('load-description').textContent = act.description;
}

$('activity-range').addEventListener('input', (e) => {
  activityLevel = Number(e.target.value) / 100;
  renderLoad(0);
  updateLoadControls();
});
$('load-play').addEventListener('click', () => {
  loadPlaying = !loadPlaying;
  updateLoadControls();
  ensureAnimationLoop();
});

// 15-Sekunden-Eigenversuch-Timer (lokal, ohne Speicherung)
let pulseTimerId = 0;
let pulseSecondsLeft = 15;

function stopPulseTimer(resetText = false) {
  clearInterval(pulseTimerId);
  pulseTimerId = 0;
  $('pulse-timer-btn').textContent = '15-Sekunden-Timer starten';
  if (resetText) {
    pulseSecondsLeft = 15;
    $('pulse-timer-display').textContent = '15 s';
  }
}

$('pulse-timer-btn').addEventListener('click', () => {
  if (pulseTimerId) {
    stopPulseTimer(true);
    return;
  }
  pulseSecondsLeft = 15;
  $('pulse-timer-display').textContent = '15 s';
  $('pulse-timer-btn').textContent = 'Timer abbrechen';
  pulseTimerId = setInterval(() => {
    pulseSecondsLeft -= 1;
    if (pulseSecondsLeft <= 0) {
      stopPulseTimer(false);
      $('pulse-timer-display').textContent = 'Fertig!';
      $('pulse-count-input').focus();
    } else {
      $('pulse-timer-display').textContent = `${pulseSecondsLeft} s`;
    }
  }, 1000);
});

$('pulse-count-input').addEventListener('input', () => {
  const val = Number($('pulse-count-input').value);
  if (!val || !$('pulse-count-input').validity.valid) {
    $('pulse-calc-out').textContent = '';
    return;
  }
  $('pulse-calc-out').textContent = `≈ ${Math.round(val * 4)} Schläge/min (× 4)`;
});

// =========================================================================
// 6. ZENTRALE ANIMATIONSSCHLEIFE (pausiert bei Tab-Wechsel & Station 1)
// =========================================================================
function needsLoop() {
  if (document.hidden) return false;
  const activeId = STATIONS[stationIndex].id;
  if (activeId === 'herzschlag') return hbPlaying && hbMode === 'dynamic';
  if (activeId === 'kreislauf') return circPlaying;
  if (activeId === 'belastung') return loadPlaying;
  return false;
}

function tick(now) {
  if (!needsLoop()) {
    rafId = 0;
    lastFrameTime = 0;
    return;
  }
  const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 0.016;
  lastFrameTime = now;

  const activeId = STATIONS[stationIndex].id;
  if (activeId === 'herzschlag') {
    // 1x Echtzeit entspricht ruhigen ~70 Schlägen/min (~1.16 Hz)
    hbPhase = (hbPhase + dt * 1.15 * hbSpeed) % 1;
    renderHeartbeat(dt * hbSpeed);
  } else if (activeId === 'kreislauf') {
    // Ruhige, gut verfolgbare Umlaufdauer (~16 Sekunden für eine volle Doppel-Acht)
    circU = (circU + dt / 16) % 1;
    renderCirculation();
  } else if (activeId === 'belastung') {
    const act = evaluateActivity(activityLevel);
    loadBeatPhase = (loadBeatPhase + dt / act.beatDurationSec) % 1;
    renderLoad(dt);
  }

  rafId = requestAnimationFrame(tick);
}

function ensureAnimationLoop() {
  if (needsLoop() && !rafId) {
    lastFrameTime = 0;
    rafId = requestAnimationFrame(tick);
  }
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) ensureAnimationLoop();
});

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    hbPlaying = false;
    circPlaying = false;
    loadPlaying = false;
    updateHbControls();
    updateCircControls();
    updateLoadControls();
  }
});

// =========================================================================
// 7. INTERAKTIVE ÜBUNGEN MIT SOFORTIGER RÜCKMELDUNG
// =========================================================================
function createChoiceExercise({ items, countEl, promptEl, choicesEl, feedbackEl, prevBtn, nextBtn, onCorrect }) {
  let idx = 0;
  const selected = new Map();

  function render() {
    const item = items[idx];
    countEl.textContent = `Frage ${idx + 1} von ${items.length}`;
    promptEl.textContent = item.prompt;
    choicesEl.replaceChildren();
    const chosen = selected.get(idx);

    for (const opt of item.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = opt.label;
      btn.setAttribute('aria-pressed', String(chosen === opt.id));
      btn.addEventListener('click', () => {
        selected.set(idx, opt.id);
        render();
        choicesEl.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
        if (opt.id === item.answer && onCorrect) onCorrect(item);
      });
      choicesEl.append(btn);
    }

    if (chosen === undefined) {
      feedbackEl.textContent = '';
    } else if (chosen === item.answer) {
      feedbackEl.textContent = `Richtig! ${item.explain}`;
    } else {
      feedbackEl.textContent = `Noch nicht ganz. ${item.explain}`;
    }

    prevBtn.disabled = idx === 0;
    retry.hidden = !selected.size;
    nextBtn.disabled = idx === items.length - 1;
  }

  prevBtn.addEventListener('click', () => {
    if (idx > 0) {
      idx -= 1;
      render();
    }
  });
  nextBtn.addEventListener('click', () => {
    if (idx < items.length - 1) {
      idx += 1;
      render();
    }
  });

  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = 'Übung wiederholen';
  retry.addEventListener('click', () => {
    idx = 0;
    selected.clear();
    render();
    choicesEl.firstElementChild.focus();
  });
  nextBtn.after(retry);
  render();
}

createChoiceExercise({
  items: ANATOMY_EXERCISES,
  countEl: $('an-ex-count'),
  promptEl: $('an-ex-prompt'),
  choicesEl: $('an-ex-choices'),
  feedbackEl: $('an-ex-feedback'),
  prevBtn: $('an-ex-prev'),
  nextBtn: $('an-ex-next'),
  onCorrect: (item) => {
    if (item.highlightId) selectStructure(item.highlightId);
  },
});

createChoiceExercise({
  items: CIRCULATION_EXERCISES,
  countEl: $('circ-ex-count'),
  promptEl: $('circ-ex-prompt'),
  choicesEl: $('circ-ex-choices'),
  feedbackEl: $('circ-ex-feedback'),
  prevBtn: $('circ-ex-prev'),
  nextBtn: $('circ-ex-next'),
  onCorrect: (item) => {
    if (item.stationId) {
      const st = CIRCULATION_STATIONS.find((s) => s.id === item.stationId);
      if (st) {
        circPlaying = false;
        circU = (st.tStart + st.tEnd) / 2;
        renderCirculation();
        updateCircControls();
      }
    }
  },
});

createChoiceExercise({
  items: LOAD_EXERCISES,
  countEl: $('load-ex-count'),
  promptEl: $('load-ex-prompt'),
  choicesEl: $('load-ex-choices'),
  feedbackEl: $('load-ex-feedback'),
  prevBtn: $('load-ex-prev'),
  nextBtn: $('load-ex-next'),
  onCorrect: (item) => {
    if (item.applyLevel !== undefined) {
      activityLevel = item.applyLevel;
      renderLoad(0);
      updateLoadControls();
    }
  },
});

// Station 2 Reihenfolge-Übung (Herzschlag)
let seqIndex = 0;
const seqOrder = [2, 0, 3, 1];
const seqChoices = $('hb-seq-choices');

function buildHeartbeatSequence() {
  seqIndex = 0;
  $('hb-seq-ordered').replaceChildren();
  $('hb-seq-feedback').textContent = '';
  $('hb-seq-retry').hidden = true;
  seqChoices.replaceChildren();

  for (const rawIdx of seqOrder) {
    const stepItem = HEARTBEAT_SEQUENCE[rawIdx];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = stepItem.label;
    btn.addEventListener('click', () => {
      const expected = HEARTBEAT_SEQUENCE[seqIndex];
      if (stepItem.id !== expected.id) {
        $('hb-seq-feedback').textContent =
          seqIndex === 0
            ? 'Beginne mit den entspannten Kammern: Wie gelangt das Blut zuerst hinein?'
            : 'Dieser Schritt folgt später. Was bewirkt der letzte gewählte Schritt als Nächstes?';
        return;
      }
      const li = document.createElement('li');
      li.textContent = stepItem.label;
      $('hb-seq-ordered').append(li);
      btn.hidden = true;
      seqIndex += 1;
      const done = seqIndex === HEARTBEAT_SEQUENCE.length;
      $('hb-seq-feedback').textContent = `Richtig! ${stepItem.explain}${done ? ' Der Herzzyklus ist vollständig.' : ''}`;
      $('hb-seq-retry').hidden = false;
      const nextFocus = [...seqChoices.children].find((el) => !el.hidden) || $('hb-seq-retry');
      nextFocus.focus({ preventScroll: true });
    });
    seqChoices.append(btn);
  }
}

$('hb-seq-retry').addEventListener('click', () => {
  buildHeartbeatSequence();
  seqChoices.firstElementChild?.focus({ preventScroll: true });
});

// =========================================================================
// 8. „STIMMT DAS?“-KARTEN MIT DIREKTEM MODELLSPRUNG
// =========================================================================
let quizIndex = 0;
const quizAnswers = new Map();

function showQuizCard(index) {
  quizIndex = Math.max(0, Math.min(QUIZ_CARDS.length - 1, index));
  const card = QUIZ_CARDS[quizIndex];
  $('quiz-count').textContent = `Karte ${quizIndex + 1} von ${QUIZ_CARDS.length}`;
  $('quiz-statement').textContent = `„${card.statement}“`;
  $('prev-card').disabled = quizIndex === 0;
  $('next-card').disabled = quizIndex === QUIZ_CARDS.length - 1;
  renderQuizAnswer();
}

function renderQuizAnswer() {
  const card = QUIZ_CARDS[quizIndex];
  const ans = quizAnswers.get(quizIndex);
  if (ans === undefined) {
    $('quiz-feedback').textContent = '';
    $('quiz-check').hidden = true;
  } else {
    const verdict = ans === card.correct ? 'Richtig!' : 'Überlege noch einmal:';
    $('quiz-feedback').textContent = `${verdict} ${card.explanation}`;
    $('quiz-check').textContent = card.checkLabel;
    $('quiz-check').hidden = false;
  }
  for (const btn of document.querySelectorAll('[data-answer]')) {
    btn.setAttribute('aria-pressed', String(ans !== undefined && String(ans) === btn.dataset.answer));
  }
}

for (const btn of document.querySelectorAll('[data-answer]')) {
  btn.addEventListener('click', () => {
    quizAnswers.set(quizIndex, btn.dataset.answer === 'true');
    renderQuizAnswer();
  });
}

$('prev-card').addEventListener('click', () => {
  showQuizCard(quizIndex - 1);
  $('quiz-statement').focus({ preventScroll: true });
});
$('next-card').addEventListener('click', () => {
  showQuizCard(quizIndex + 1);
  $('quiz-statement').focus({ preventScroll: true });
});

$('quiz-check').addEventListener('click', () => {
  const act = QUIZ_CARDS[quizIndex].action;
  if (!act) return;
  showStation(act.station);

  if (act.station === 'anatomie' && act.structureId) {
    selectStructure(act.structureId);
  } else if (act.station === 'herzschlag') {
    hbMode = 'dynamic';
    hbValveFault = false;
    hbSpeed = 0.25;
    hbPlaying = false;
    hbPhase = HEART_PHASES[act.phaseIndex ?? 1].sampleT;
    renderHeartbeat(0);
    updateHbControls();
  } else if (act.station === 'kreislauf') {
    if (act.colorMode) colorMode = act.colorMode;
    if (act.filter) circFilter = act.filter;
    if (act.circulationStationId) {
      const st = CIRCULATION_STATIONS.find((s) => s.id === act.circulationStationId);
      if (st) {
        circPlaying = false;
        circU = (st.tStart + st.tEnd) / 2;
      }
    }
    if (act.play && !reducedMotion.matches) circPlaying = true;
    renderCirculation();
    updateCircControls();
    ensureAnimationLoop();
  } else if (act.station === 'belastung' && act.activityLevel !== undefined) {
    activityLevel = act.activityLevel;
    renderLoad(0);
    updateLoadControls();
  }
});

// =========================================================================
// Auf dem Telefon bleiben die wichtigsten Tasten direkt unter dem Modell.
const narrowScreen = matchMedia('(max-width: 700px)');
function placeControls() {
  for (const [id, anchor] of [['herzschlag', 'hb-specimen-wrap'], ['kreislauf', 'circulation-stage'], ['belastung', 'load-heart-svg']]) {
    const side = $(id).querySelector('.controls');
    const control = $(id).querySelector(id === 'belastung' ? '#activity-presets' : '.action-row');
    const block = id === 'belastung' ? control.closest('.field') : control;
    if (narrowScreen.matches) {
      const after = id === 'kreislauf' ? $(anchor).parentElement : $(anchor);
      after.after(block);
    } else {
      side.prepend(block);
    }
  }
}
narrowScreen.addEventListener('change', placeControls);
placeControls();

// Startzustand herstellen
selectStructure(HEART_STRUCTURES[0].id);
buildHeartbeatSequence();
updateHbControls();
renderHeartbeat(0);
updateCircControls();
renderCirculation();
updateLoadControls();
renderLoad(0);
function restoreStation() {
  const target = STATIONS.find(st => '#station/' + st.id === location.hash);
  showStation(target?.id ?? STATIONS[0].id, false);
  window.scrollTo(0, 0);
}

history.scrollRestoration = 'manual';
window.addEventListener('popstate', restoreStation);
restoreStation();
