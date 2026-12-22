// Fachlicher Rechenkern für Herzzyklus, passive Herzklappen, Blutkreislauf und Belastungsanpassung.
// Rein funktional, ohne DOM-Abhängigkeiten und direkt per Node-Test prüfbar (ES2020 / Safari 15+).

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function wrapPhase(t) {
  const r = t % 1;
  return r < 0 ? r + 1 : r;
}

/**
 * Die vier didaktischen Phasen eines Herzzyklus (normalisiert auf t in [0, 1)).
 * Jeder Schritt lässt sich einzeln ansteuern oder kontinuierlich abspielen.
 */
export const HEART_PHASES = [
  {
    id: 'fuellung',
    index: 0,
    start: 0.0,
    end: 0.48,
    sampleT: 0.24,
    name: '1. Füllung der Kammern',
    deepName: 'Diastole (Kammerfüllung & Vorhofkontraktion)',
    short: 'Füllung',
    summary: 'Die Herzmuskulatur der Kammern ist entspannt. Die Kammern sind weit und der Druck darin ist niedrig – so drücken die Vorhöfe die Segelklappen passiv auf und Blut strömt hinein.',
    deepText: 'Zuerst füllen sich die entspannten Herzkammern passiv aus den Vorhöfen. Gegen Ende der Diastole ziehen sich die Vorhöfe kurz zusammen (Vorhofsystole) und liefern den letzten Füllungsanteil. Die Taschenklappen bleiben durch den höheren Druck in Aorta und Lungenarterie geschlossen.',
  },
  {
    id: 'anspannung',
    index: 1,
    start: 0.48,
    end: 0.56,
    sampleT: 0.52,
    name: '2. Anspannung',
    deepName: 'Isovolumetrische Anspannungsphase (Beginn Systole)',
    short: 'Anspannung',
    summary: 'Die Muskelwände der Kammern spannen sich an. Der Druck steigt sofort über den Vorhofdruck und drückt die Segelklappen passiv zu. Kurz sind alle vier Klappen geschlossen.',
    deepText: 'Sobald der Kammerdruck den Vorhofdruck übersteigt, schlagen Trikuspidal- und Mitralklappe zu (1. Herzton). Sehnenfäden und Papillarmuskeln verhindern ein Umschlagen in die Vorhöfe. Da der Kammerdruck den Druck in Lungenarterie und Aorta noch nicht übertrifft, bleiben auch die Taschenklappen kurz geschlossen.',
  },
  {
    id: 'austreibung',
    index: 2,
    start: 0.56,
    end: 0.86,
    sampleT: 0.70,
    name: '3. Austreibung (Pumpen)',
    deepName: 'Austreibungsphase (Systole)',
    short: 'Austreibung',
    summary: 'Die Herzkammern ziehen sich kräftig zusammen und werden deutlich kleiner. Der hohe Druck öffnet die Taschenklappen passiv – Blut strömt gerichtet in Lungenarterie und Aorta.',
    deepText: 'Übersteigt der Kammerdruck den Gefäßdruck (rechts in der Lungenarterie, links deutlich höher in der Aorta), öffnen sich Pulmonal- und Aortenklappe passiv. Die Segelklappen bleiben fest geschlossen, während sich die Vorhöfe aus Hohl- und Lungenvenen bereits wieder füllen.',
  },
  {
    id: 'entspannung',
    index: 3,
    start: 0.86,
    end: 1.0,
    sampleT: 0.91,
    name: '4. Entspannung',
    deepName: 'Isovolumetrische Entspannungsphase (Beginn Diastole)',
    short: 'Entspannung',
    summary: 'Die Herzmuskulatur erschlafft. Der Kammerdruck sinkt unter den Druck in den Schlagadern – zurückdrückendes Blut füllt die Taschen und schließt die Taschenklappen passiv.',
    deepText: 'Wenn der Kammerdruck unter den Druck in Aorta und Lungenarterie fällt, schließen sich Aorten- und Pulmonalklappe passiv (2. Herzton) und verhindern jeden Rückfluss. Sinkt der Kammerdruck weiter unter den Vorhofdruck, öffnen sich die Segelklappen erneut.',
  },
];

/**
 * Berechnet den vollständigen, physiologisch gekoppelten Zustand eines Herzschlags
 * für eine normierte Zyklusposition phase in [0, 1).
 *
 * Grundprinzip: Alle vier Herzklappen öffnen und schließen ausschließlich passiv
 * infolge der Druckunterschiede (Vorhof vs. Kammer, Kammer vs. Schlagader).
 *
 * @param {number} rawPhase - Zyklusposition (wird auf [0, 1) normalisiert)
 * @param {{ valveFault?: boolean }} [options] - Optionaler Didaktik-Modus „undichte Segelklappe“
 */
export function evaluateHeartbeat(rawPhase, options = {}) {
  const t = wrapPhase(Number.isFinite(rawPhase) ? rawPhase : 0);
  const valveFault = Boolean(options.valveFault);

  // 1. Muskelaktivität (Vorhöfe vs. Kammern)
  // Vorhofkontraktion kurz vor Ende der Füllungsphase (t ≈ 0.36..0.48)
  const atrialContraction =
    t >= 0.34 && t < 0.50
      ? Math.sin(((t - 0.34) / 0.16) * Math.PI)
      : 0;

  // Kammerkontraktion: Anstieg ab 0.48, kräftiger Gipfel in der Austreibung (0.56..0.82), Erschlaffung ab 0.85
  let ventricularContraction = 0;
  if (t >= 0.47 && t < 0.56) {
    ventricularContraction = smoothstep(0.47, 0.56, t) * 0.45;
  } else if (t >= 0.56 && t < 0.78) {
    ventricularContraction = 0.45 + smoothstep(0.56, 0.78, t) * 0.55;
  } else if (t >= 0.78 && t < 0.86) {
    ventricularContraction = 1.0 - smoothstep(0.78, 0.86, t) * 0.25;
  } else if (t >= 0.86 && t < 0.96) {
    ventricularContraction = 0.75 * (1 - smoothstep(0.86, 0.96, t));
  }

  // 2. Qualitativ normierte Drücke (Skala 0.0 bis 1.0, für passive Klappenlogik konsistent geordnet:
  //    pArtery liegt immer klar über pAtrium -> nie beide Klappenpaare gleichzeitig weit offen)
  const atrialPressure = clamp(
    0.20 + 0.08 * atrialContraction + 0.04 * smoothstep(0.56, 0.88, t) - 0.03 * smoothstep(0.0, 0.28, t),
    0.15,
    0.30
  );

  // Arterieller Druck (Lungenarterie / Aorta normiert): steigt während Austreibung, fällt danach sanft (Windkessel)
  const arteryPressure =
    t >= 0.56 && t < 0.86
      ? 0.56 + 0.26 * Math.sin(((t - 0.56) / 0.30) * Math.PI)
      : t >= 0.86
        ? 0.56 - 0.06 * smoothstep(0.86, 1.0, t)
        : 0.50 + 0.02 * (1 - t / 0.56);

  // Kammerdruck: deutlich unter Vorhofdruck während der Füllung, steiler Anstieg in der Anspannung,
  // über Arteriendruck in der Austreibung, rascher Abfall in der Entspannung.
  let ventricularPressure;
  if (t < 0.48) {
    // Niedrig unter atrialPressure (leicht steigend gegen Ende der Füllung)
    ventricularPressure = 0.05 + 0.06 * smoothstep(0.0, 0.46, t) + 0.04 * atrialContraction;
  } else if (t < 0.56) {
    // Isovolumetrische Anspannung: steigt rasch über Vorhofdruck (~0.24) bis an Arteriendruck (~0.56)
    const u = smoothstep(0.48, 0.56, t);
    ventricularPressure = 0.24 + u * 0.32;
  } else if (t < 0.86) {
    // Austreibung: deutlich über arteryPressure (bei undichter Segelklappe etwas abgeschwächt)
    const u = (t - 0.56) / 0.30;
    const arch = Math.sin(u * Math.PI);
    const boost = valveFault ? 0.16 : 0.28;
    ventricularPressure = arteryPressure + 0.02 + boost * arch;
  } else if (t < 0.94) {
    // Isovolumetrische Entspannung: fällt von ~0.55 unter atrialPressure (~0.14)
    const u = smoothstep(0.86, 0.94, t);
    ventricularPressure = 0.54 - u * 0.40;
  } else {
    // Übergang in neue Füllung
    const u = smoothstep(0.94, 1.0, t);
    ventricularPressure = 0.14 - u * 0.09;
  }

  // 3. Passive Klappenstellungen AUSSCHLIESSLICH aus den Druckdifferenzen abgeleitet
  const avGradient = atrialPressure - ventricularPressure; // > 0 öffnet Segelklappen
  const slGradient = ventricularPressure - arteryPressure; // > 0 öffnet Taschenklappen

  // Segelklappen (Trikuspidal- & Mitralklappe): leichte Segel öffnen bereits bei kleinem Druckvorsprung weit
  const avValveOpen = clamp(smoothstep(0.005, 0.05, avGradient), 0, 1);
  // Bei simulierter Klappenundichtigkeit schließt die Segelklappe nicht vollständig (Restspalt bei hohem Kammerdruck)
  const avLeak = valveFault && avGradient < -0.05 ? clamp(smoothstep(0.05, 0.35, -avGradient), 0, 1) : 0;

  // Taschenklappen (Pulmonal- & Aortenklappe): 0 = geschlossen, 1 = geöffnet
  const slValveOpen = clamp(smoothstep(0.005, 0.06, slGradient), 0, 1);

  // 4. Kammerfüllung / Kammervolumen (normiert 0 = End-Systole / klein, 1 = End-Diastole / prall gefüllt)
  let ventricularVolume;
  if (t < 0.34) {
    // Rasche passive Füllung
    ventricularVolume = 0.18 + 0.62 * smoothstep(0.0, 0.34, t);
  } else if (t < 0.48) {
    // Vorhofkontraktion liefert die letzten ~20 %
    ventricularVolume = 0.80 + 0.20 * smoothstep(0.34, 0.48, t);
  } else if (t < 0.56) {
    // Isovolumetrische Anspannung: alle Klappen zu -> Volumen konstant maximal
    ventricularVolume = 1.0;
  } else if (t < 0.86) {
    // Austreibung: Volumen sinkt stark (Kammer zieht sich zusammen)
    ventricularVolume = 1.0 - 0.82 * smoothstep(0.56, 0.86, t);
  } else {
    // Isovolumetrische Entspannung + Beginn erneuter Füllung
    ventricularVolume = 0.18;
  }

  // Vorhofvolumen (füllt sich während der Kammersystole, leert sich bei offener Segelklappe)
  let atrialVolume;
  if (t < 0.34) {
    atrialVolume = 0.78 - 0.30 * smoothstep(0.0, 0.34, t);
  } else if (t < 0.48) {
    atrialVolume = 0.48 - 0.32 * smoothstep(0.34, 0.48, t);
  } else if (t < 0.86) {
    atrialVolume = 0.16 + 0.78 * smoothstep(0.48, 0.86, t);
  } else {
    atrialVolume = 0.94 - 0.16 * smoothstep(0.86, 1.0, t);
  }

  // 5. Gerichtete Blutflüsse (0..1) direkt an Klappenöffnung & Druckgradient gekoppelt
  const inflowRate = avValveOpen > 0.05 ? clamp(avValveOpen * (0.65 + 0.45 * atrialContraction), 0, 1) : 0;
  const ejectionEfficiency = valveFault ? 0.62 : 1.0;
  const outflowRate = slValveOpen > 0.05 ? clamp(slValveOpen * (0.55 + 0.45 * smoothstep(0.02, 0.24, slGradient)) * ejectionEfficiency, 0, 1) : 0;
  const backflowRate = avLeak > 0.05 ? clamp(avLeak * 0.85, 0, 1) : 0;

  // Aktuelle Phase bestimmen
  const phase =
    HEART_PHASES.find((p) => t >= p.start && t < p.end) || HEART_PHASES[HEART_PHASES.length - 1];

  // Begründung der aktuellen Klappenstellung (für unmittelbares Druck-Ursache-Verständnis)
  let pressureCause;
  if (avValveOpen > 0.2) {
    pressureCause = 'Druck im Vorhof ist höher als in der Kammer → Segelklappen werden passiv aufgedrückt; Taschenklappen bleiben zu.';
  } else if (slValveOpen > 0.2) {
    pressureCause = valveFault
      ? 'Hoher Kammerdruck öffnet die Taschenklappen – aber durch die undichten Segelklappen strömt Blut zurück in die Vorhöfe!'
      : 'Kammerdruck übersteigt den Gefäßdruck → Taschenklappen öffnen sich passiv; Segelklappen bleiben fest zugedrückt.';
  } else if (phase.id === 'anspannung') {
    pressureCause = 'Kammerdruck steigt über Vorhofdruck, liegt aber noch unter Gefäßdruck → alle vier Klappen sind kurz geschlossen.';
  } else {
    pressureCause = 'Kammerdruck fällt unter den Gefäßdruck → zurückdrückendes Blut schließt die Taschenklappen passiv.';
  }

  return {
    t,
    phase,
    atrialContraction,
    ventricularContraction,
    atrialPressure,
    ventricularPressure,
    arteryPressure,
    avGradient,
    slGradient,
    avValveOpen,
    slValveOpen,
    avLeak,
    ventricularVolume,
    atrialVolume,
    inflowRate,
    outflowRate,
    backflowRate,
    chordaeTension: clamp(smoothstep(0.0, 0.40, -avGradient), 0, 1),
    pressureCause,
    valveFault,
  };
}

/**
 * Die Stationen des geschlossenen Doppelkreislaufs (Lungen- und Körperkreislauf)
 * in fachlich exakter Reihenfolge gemäß Entwicklungsauftrag.
 */
export const CIRCULATION_STATIONS = [
  {
    id: 'koerpervenen',
    order: 1,
    tStart: 0.00,
    tEnd: 0.09,
    name: 'Körpervenen',
    circuit: 'koerper',
    oxygen: 'arm',
    vesselType: 'Vene (zum Herzen)',
    short: 'Sauerstoffarmes Blut fließt aus dem Körper zurück Richtung Herz.',
    detail: 'Nach der Sauerstoffabgabe an die Zellen sammeln die Körpervenen das sauerstoffarme, dunkelrote Blut aus Kopf, Armen, Rumpf und Beinen.',
  },
  {
    id: 'hohlvenen',
    order: 2,
    tStart: 0.09,
    tEnd: 0.16,
    name: 'Obere & Untere Hohlvene',
    circuit: 'koerper',
    oxygen: 'arm',
    vesselType: 'Vene (zum Herzen)',
    short: 'Die beiden größten Venen führen das Blut in die rechte Herzhälfte.',
    detail: 'Die obere Hohlvene bringt Blut aus Kopf und Armen, die untere Hohlvene aus Rumpf und Beinen direkt in den rechten Vorhof.',
  },
  {
    id: 'rechter-vorhof',
    order: 3,
    tStart: 0.16,
    tEnd: 0.21,
    name: 'Rechter Vorhof',
    circuit: 'herz-rechts',
    oxygen: 'arm',
    vesselType: 'Vorhof rechts',
    short: 'Nimmt sauerstoffarmes Blut aus dem Körper auf.',
    detail: 'Der rechte Vorhof sammelt das Blut aus den Hohlvenen und leitet es durch die geöffnete rechte Segelklappe in die rechte Herzkammer weiter.',
  },
  {
    id: 'rechte-kammer',
    order: 4,
    tStart: 0.21,
    tEnd: 0.27,
    name: 'Rechte Herzkammer',
    circuit: 'herz-rechts',
    oxygen: 'arm',
    vesselType: 'Herzkammer (Pumpe rechts)',
    short: 'Pumpt das sauerstoffarme Blut durch die Taschenklappe Richtung Lunge.',
    detail: 'Die rechte Herzkammer startet den Lungenkreislauf. Im Lungenkreislauf ist der Widerstand geringer als im Körperkreislauf. Die rechte Kammer braucht deshalb weniger Druck und hat eine dünnere Muskelwand als die linke.',
  },
  {
    id: 'lungenarterien',
    order: 5,
    tStart: 0.27,
    tEnd: 0.36,
    name: 'Lungenarterien',
    circuit: 'lunge',
    oxygen: 'arm',
    vesselType: 'Arterie (vom Herzen weg)',
    short: 'Führen sauerstoffarmes Blut vom Herzen in beide Lungenflügel.',
    detail: 'Wichtig gegen eine verbreitete Fehlvorstellung: Arterien heißen alle Gefäße, die vom Herzen wegführen. Die Lungenarterien führen deshalb sauerstoffarmes Blut!',
  },
  {
    id: 'lungenkapillaren',
    order: 6,
    tStart: 0.36,
    tEnd: 0.49,
    name: 'Lungenkapillaren',
    circuit: 'lunge',
    oxygen: 'austausch-lunge',
    vesselType: 'Kapillarnetz (Gasaustausch)',
    short: 'Sauerstoffaufnahme! Blut nimmt O₂ aus der Atemluft auf und gibt CO₂ ab.',
    detail: 'In den hauchdünnen Haargefäßen rund um die Lungenbläschen wandert Sauerstoff (O₂) in die roten Blutkörperchen und Kohlenstoffdioxid (CO₂) in die Ausatemluft. Das Blut färbt sich hellrot.',
  },
  {
    id: 'lungenvenen',
    order: 7,
    tStart: 0.49,
    tEnd: 0.57,
    name: 'Lungenvenen',
    circuit: 'lunge',
    oxygen: 'reich',
    vesselType: 'Vene (zum Herzen)',
    short: 'Bringen das frisch mit Sauerstoff beladene Blut zurück zum Herzen.',
    detail: 'Venen führen immer zum Herzen hin – die vier Lungenvenen transportieren deshalb sauerstoffreiches Blut aus beiden Lungenflügeln in den linken Vorhof.',
  },
  {
    id: 'linker-vorhof',
    order: 8,
    tStart: 0.57,
    tEnd: 0.62,
    name: 'Linker Vorhof',
    circuit: 'herz-links',
    oxygen: 'reich',
    vesselType: 'Vorhof links',
    short: 'Nimmt das sauerstoffreiche Blut aus dem Lungenkreislauf auf.',
    detail: 'Aus dem linken Vorhof gelangt das sauerstoffreiche Blut durch die geöffnete linke Segelklappe in die linke Herzkammer.',
  },
  {
    id: 'linke-kammer',
    order: 9,
    tStart: 0.62,
    tEnd: 0.68,
    name: 'Linke Herzkammer',
    circuit: 'herz-links',
    oxygen: 'reich',
    vesselType: 'Herzkammer (Pumpe links)',
    short: 'Besonders kräftige Pumpe für den gesamten Körperkreislauf.',
    detail: 'Die linke Herzkammer besitzt die dickste Muskelwand. Sie pumpt das sauerstoffreiche Blut mit hohem Druck durch die Aortenklappe in die Aorta.',
  },
  {
    id: 'aorta',
    order: 10,
    tStart: 0.68,
    tEnd: 0.82,
    name: 'Aorta & Körperarterien',
    circuit: 'koerper',
    oxygen: 'reich',
    vesselType: 'Arterie (vom Herzen weg)',
    short: 'Die Hauptschlagader verzweigt sich in alle Körperregionen.',
    detail: 'Vom Aortenbogen zweigen Arterien zu Kopf und Armen ab; nach unten versorgt die Aorta Rumpf, innere Organe und Beine über immer feinere Verzweigungen.',
  },
  {
    id: 'koerperkapillaren',
    order: 11,
    tStart: 0.82,
    tEnd: 1.00,
    name: 'Körperkapillaren (Gewebe)',
    circuit: 'koerper',
    oxygen: 'austausch-koerper',
    vesselType: 'Kapillarnetz (Gasaustausch)',
    short: 'Sauerstoffabgabe! Zellen erhalten O₂ und geben CO₂ ans Blut ab.',
    detail: 'In den winzigen Kapillaren aller Organe und Muskeln geben die roten Blutkörperchen Sauerstoff (O₂) an die Zellen ab und nehmen Kohlenstoffdioxid (CO₂) auf. Das Blut wird dunkelrot und fließt über die Körpervenen zurück.',
  },
];

/**
 * Liefert für eine normierte Position u in [0, 1) entlang des Doppelkreislaufs
 * die aktive Station sowie den Sauerstoff-Sättigungsgrad (0 = sauerstoffarm, 1 = sauerstoffreich).
 */
export function evaluateCirculationPosition(rawU) {
  const u = wrapPhase(Number.isFinite(rawU) ? rawU : 0);
  const station =
    CIRCULATION_STATIONS.find((s) => u >= s.tStart && u < s.tEnd) ||
    CIRCULATION_STATIONS[CIRCULATION_STATIONS.length - 1];

  // Kontinuierliche Sauerstoffbeladung 0..1:
  // 0.00..0.36: sauerstoffarm (0)
  // 0.36..0.49: Aufnahme in Lungenkapillaren (0 -> 1)
  // 0.49..0.82: sauerstoffreich (1)
  // 0.82..0.98: Abgabe in Körperkapillaren (1 -> 0)
  let oxygenLevel;
  if (u < 0.36) {
    oxygenLevel = 0;
  } else if (u < 0.49) {
    oxygenLevel = smoothstep(0.36, 0.49, u);
  } else if (u < 0.82) {
    oxygenLevel = 1;
  } else if (u < 0.98) {
    oxygenLevel = 1 - smoothstep(0.82, 0.98, u);
  } else {
    oxygenLevel = 0;
  }

  return {
    u,
    station,
    oxygenLevel,
    inLungs: station.circuit === 'lunge',
    inBody: station.circuit === 'koerper',
    inHeart: station.circuit === 'herz-rechts' || station.circuit === 'herz-links',
  };
}

/**
 * Aktivitätsstufen für Station 4 (Ruhe vs. körperliche Belastung).
 * Bewusst orientierende Beispielwerte ohne ungesicherte medizinische Grenzwerte.
 */
export const ACTIVITY_PRESETS = [
  {
    id: 'ruhe',
    level: 0.0,
    label: 'Ruhe (Sitzen)',
    short: 'Ruhe',
    demandLabel: 'niedrig',
    summary: 'In Ruhe verbrauchen die Muskeln wenig Sauerstoff. Das Herz schlägt ruhig und gleichmäßig.',
  },
  {
    id: 'gehen',
    level: 0.33,
    label: 'Zügiges Gehen',
    short: 'Gehen',
    demandLabel: 'mäßig erhöht',
    summary: 'Beim zügigen Gehen arbeiten die Beinmuskeln stärker. Das Herz schlägt häufiger, um mehr Sauerstoff zu liefern.',
  },
  {
    id: 'laufen',
    level: 0.67,
    label: 'Dauerlauf / Sport',
    short: 'Laufen',
    demandLabel: 'hoch',
    summary: 'Beim Laufen brauchen die Muskeln viel Sauerstoff zur Energiegewinnung. Herzfrequenz und Bluttransport steigen deutlich an.',
  },
  {
    id: 'sprint',
    level: 1.0,
    label: 'Treppe / Sprint',
    short: 'Sprint',
    demandLabel: 'sehr hoch',
    summary: 'Bei intensiver Bewegung arbeitet die Muskulatur auf Hochtouren. Das Herz schlägt sehr schnell und kräftig, damit der Blutstrom ausreichend Sauerstoff liefert.',
  },
];

/**
 * Berechnet ein physiologisch plausibles, bewusst qualitativ-orientierendes
 * Belastungsmodell für activity in [0, 1].
 *
 * Vermeidet starre medizinische Grenzwerte und unrealistische Überhöhungen:
 * - Beispiel-Herzfrequenz: 72 / min (Ruhe) bis 165 / min (starke Belastung)
 * - Schlagvolumen-Faktor: steigt moderat von 1,00x auf 1,48x (realistisches Plateau)
 * - Relativer Bluttransport: HF-Faktor × Schlagvolumen-Faktor ≈ 1,0x bis 3,4x
 */
export function evaluateActivity(rawLevel) {
  const level = clamp(Number.isFinite(rawLevel) ? rawLevel : 0, 0, 1);

  const bpm = Math.round(72 + 93 * level);
  const beatDurationSec = 60 / bpm;

  // Moderater, physiologisch realistischer Anstieg des relativen Schlagvolumens (flacht bei hoher Belastung ab)
  const strokeFactor = 1 + 0.48 * Math.pow(level, 0.72);
  const rateFactor = bpm / 72;
  const transportFactor = Number((rateFactor * strokeFactor).toFixed(1));
  const oxygenDemandFactor = transportFactor;

  // Anteil der Füllungszeit (Diastole) sinkt bei hoher Herzfrequenz stärker als die Austreibungszeit
  const diastoleShare = Math.round((0.62 - 0.16 * level) * 100);
  const systoleShare = 100 - diastoleShare;

  let demandLabel;
  let description;
  if (level < 0.2) {
    demandLabel = 'niedrig';
    description = 'Die Muskeln ruhen und benötigen nur wenig Sauerstoff. Ein ruhiger Herzschlag reicht aus, um alle Organe zu versorgen.';
  } else if (level < 0.5) {
    demandLabel = 'mäßig erhöht';
    description = 'Die arbeitenden Muskeln brauchen mehr Sauerstoff. Das Herz schlägt schneller und füllt sich etwas kräftiger, sodass mehr Blut pro Minute fließt.';
  } else if (level < 0.85) {
    demandLabel = 'hoch';
    description = 'Beim Sport verbrauchen die Muskelzellen deutlich mehr Sauerstoff und geben mehr Kohlenstoffdioxid ab. Das Herz steigert Schlagzahl und Förderleistung.';
  } else {
    demandLabel = 'sehr hoch';
    description = 'Bei starker Belastung muss viel Sauerstoff in kurzer Zeit zu den Muskeln gelangen. Das Herz schlägt schnell und kräftig; gleichzeitig atmest du tiefer und schneller.';
  }

  return {
    level,
    bpm,
    beatDurationSec,
    rateFactor: Number(rateFactor.toFixed(2)),
    strokeFactor: Number(strokeFactor.toFixed(2)),
    transportFactor,
    oxygenDemandFactor,
    diastoleShare,
    systoleShare,
    demandLabel,
    description,
  };
}

// Die relative Dauer der beiden Abschnitte an das Belastungsmodell anpassen.
// Die Druck- und Klappenkurven innerhalb jedes Abschnitts bleiben erhalten.
export function activityBeatPhase(time, activity) {
  const phase = wrapPhase(time);
  const diastole = activity.diastoleShare / 100;
  const start = HEART_PHASES[1].start;
  const end = HEART_PHASES[3].start;
  const filling = diastole * start / (start + 1 - end);
  if (phase < filling) return phase * start / filling;
  if (phase < filling + 1 - diastole) {
    return start + (phase - filling) * (end - start) / (1 - diastole);
  }
  return 1 - (1 - phase) * (1 - end) / (diastole - filling);
}
