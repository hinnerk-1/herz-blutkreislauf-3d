// Didaktische Inhalte, kalibrierte Bildkoordinaten (geprüft am 2000×1333-Koordinatenraster),
// Übungen mit begründeter Rückmeldung und „Stimmt das?“-Karten zu typischen Fehlvorstellungen.
// Zielgruppe: Doppeljahrgang 5/6 der IGS Niedersachsen + einblendbare Vertiefung ab Jg. 7/8.

export const STATIONS = [
  {
    id: 'anatomie',
    title: 'Anatomie entdecken',
    shortTitle: 'Anatomie',
    subtitle: 'Aufbau des Herzens als Doppelpumpe untersuchen',
    question: 'Wie ist das Herz aufgebaut?',
    prompt: 'Tippe einen Bereich am Schnittpräparat an und finde heraus, welche Aufgabe er erfüllt.',
    defaultCard: 0,
  },
  {
    id: 'herzschlag',
    title: 'Aktiver Herzschlag',
    shortTitle: 'Herzschlag',
    subtitle: 'Herzzyklus, Druckunterschiede und Herzklappen beobachten',
    question: 'Wie pumpt das Herz Blut in eine Richtung?',
    prompt: 'Spiele den Herzschlag in Zeitlupe ab oder untersuche jede Phase Schritt für Schritt.',
    defaultCard: 1,
  },
  {
    id: 'kreislauf',
    title: 'Lungen- & Körperkreislauf',
    shortTitle: 'Kreislauf',
    subtitle: 'Den vollständigen Weg eines roten Blutkörperchens verfolgen',
    question: 'Welchen Weg nimmt das Blut durch deinen Körper?',
    prompt: 'Verfolge ein rotes Blutkörperchen durch beide Kreisläufe und beobachte den Sauerstoffaustausch.',
    defaultCard: 2,
  },
  {
    id: 'belastung',
    title: 'Ruhe und Belastung',
    shortTitle: 'Ruhe & Belastung',
    subtitle: 'Sauerstoffbedarf, Herzfrequenz und Bluttransport vergleichen',
    question: 'Warum schlägt dein Herz beim Sport schneller?',
    prompt: 'Wechsle zwischen Ruhe und Bewegung und vergleiche Sauerstoffbedarf, Herzschlag und Blutstrom.',
    defaultCard: 6,
  },
];

/**
 * Station 1: Kalibrierte Strukturen auf assets/herz-schnitt.jpg (2000×1333, Koordinaten 0..1).
 * Anatomische Perspektive: rechte Herzhälfte im Bild links, linke Herzhälfte im Bild rechts.
 */
export const HEART_STRUCTURES = [
  {
    id: 'rechter-vorhof',
    name: 'Rechter Vorhof',
    short: 'Rechter Vorhof',
    category: 'Rechte Herzhälfte · sauerstoffarm',
    swatch: '#5b7288',
    side: 'left',
    anchor: [0.352, 0.475],
    text: 'Nimmt das sauerstoffarme Blut aus dem gesamten Körper über die obere und untere Hohlvene auf und leitet es in die rechte Herzkammer weiter.',
    deep: 'Atrium dextrum: Besitzt eine dünne Muskelwand, weil das Blut nur über eine kurze Strecke in die darunterliegende Kammer weitergeleitet wird. Hier liegt auch der Sinusknoten als Taktgeber.',
    go: 'herzschlag',
  },
  {
    id: 'rechte-kammer',
    name: 'Rechte Herzkammer',
    short: 'Rechte Kammer',
    category: 'Rechte Herzhälfte · sauerstoffarm',
    swatch: '#4a657d',
    side: 'left',
    anchor: [0.462, 0.678],
    text: 'Pumpt das sauerstoffarme Blut über die Lungenarterie direkt zur Lunge, damit es dort wieder Sauerstoff aufnehmen kann.',
    deep: 'Ventriculus dexter: Ihre Muskelwand ist deutlich dünner als die der linken Kammer, da der Lungenkreislauf kurz ist und einen geringeren Widerstand besitzt.',
    go: 'herzschlag',
  },
  {
    id: 'linker-vorhof',
    name: 'Linker Vorhof',
    short: 'Linker Vorhof',
    category: 'Linke Herzhälfte · sauerstoffreich',
    swatch: '#b84b3d',
    side: 'right',
    anchor: [0.595, 0.415],
    text: 'Empfängt das frisch mit Sauerstoff beladene Blut aus der Lunge über die Lungenvenen und leitet es in die linke Herzkammer weiter.',
    deep: 'Atrium sinistrum: Vier Lungenvenen (je zwei aus dem rechten und linken Lungenflügel) münden klappenlos in den linken Vorhof.',
    go: 'kreislauf',
  },
  {
    id: 'linke-kammer',
    name: 'Linke Herzkammer',
    short: 'Linke Kammer',
    category: 'Linke Herzhälfte · sauerstoffreich',
    swatch: '#a6362c',
    side: 'right',
    anchor: [0.625, 0.688],
    text: 'Pumpt das sauerstoffreiche Blut mit großer Kraft durch die Aorta bis in den Kopf, die Arme und die Zehen.',
    deep: 'Ventriculus sinister: Durch die kräftige Muskelwand erzeugt sie den hohen Blutdruck, der nötig ist, um das Blut durch das gesamte verzweigte Gefäßnetz des Körpers zu treiben.',
    go: 'herzschlag',
  },
  {
    id: 'segelklappen',
    name: 'Segelklappen',
    short: 'Segelklappen',
    category: 'Herzklappen · Vorhof ↔ Kammer',
    swatch: '#d7c4aa',
    side: 'left',
    anchor: [0.408, 0.608],
    extraAnchors: [[0.606, 0.535]],
    text: 'Liegen zwischen Vorhöfen und Herzkammern. Sie lassen das Blut nur in die Kammern hinein und schließen sich passiv, sobald die Kammern pumpen.',
    deep: 'Rechts liegt die Trikuspidalklappe (3 Segel), links die Mitralklappe (2 Segel). Sehnenfäden und Papillarmuskeln halten die Segel fest, damit der hohe Kammerdruck sie nicht in die Vorhöfe umstülpt.',
    go: 'herzschlag',
  },
  {
    id: 'taschenklappen',
    name: 'Taschenklappen',
    short: 'Taschenklappen',
    category: 'Herzklappen · Kammer ↔ Arterie',
    swatch: '#cbb597',
    side: 'right',
    anchor: [0.482, 0.432],
    extraAnchors: [[0.534, 0.512]],
    text: 'Sitzen am Ausgang der Herzkammern zu Lungenarterie und Aorta. Sie öffnen sich beim Pumpen und verhindern beim Entspannen, dass Blut zurückläuft.',
    deep: 'Pulmonalklappe (rechts) und Aortenklappe (links) bestehen aus jeweils drei halbmondförmigen Taschen. Fällt der Kammerdruck ab, füllen sich die Taschen mit zurückdrückendem Blut und schließen dicht.',
    go: 'herzschlag',
  },
  {
    id: 'herzscheidewand',
    name: 'Herzscheidewand',
    short: 'Herzscheidewand',
    category: 'Trennung der Doppelpumpe',
    swatch: '#9c4c3f',
    side: 'left',
    anchor: [0.548, 0.715],
    text: 'Trennt die rechte und die linke Herzhälfte vollständig voneinander. So vermischen sich sauerstoffarmes und sauerstoffreiches Blut nicht.',
    deep: 'Septum cordis: Der untere Abschnitt ist kräftig muskulös (Septum interventriculare) und arbeitet bei der Kontraktion der Kammern aktiv mit.',
    go: 'herzschlag',
  },
  {
    id: 'herzmuskulatur',
    name: 'Herzmuskulatur',
    short: 'Herzmuskulatur',
    category: 'Antrieb · links deutlich dicker',
    swatch: '#8f392d',
    side: 'right',
    anchor: [0.706, 0.648],
    extraAnchors: [[0.344, 0.722]],
    text: 'Zieht sich regelmäßig zusammen und entspannt sich wieder. Links ist die Muskelwand viel dicker als rechts, weil sie Blut durch den ganzen Körper pumpen muss.',
    deep: 'Myokard: Spezielle, unermüdlich arbeitende Herzmuskulatur, die ohne bewussten Willen schlägt und über eigene Herzkranzgefäße mit Sauerstoff und Nährstoffen versorgt wird.',
    go: 'belastung',
  },
  {
    id: 'hohlvenen',
    name: 'Obere & Untere Hohlvene',
    short: 'Hohlvenen',
    category: 'Große Blutgefäße · zum Herzen hin',
    swatch: '#6b7585',
    side: 'left',
    anchor: [0.356, 0.238],
    extraAnchors: [[0.342, 0.832]],
    text: 'Bringen das sauerstoffarme Blut aus dem gesamten Körper zurück in den rechten Vorhof – oben aus Kopf und Armen, unten aus Rumpf und Beinen.',
    deep: 'Vena cava superior und Vena cava inferior: Als Venen führen sie Blut zum Herzen hin. Ihr Innendruck ist deutlich niedriger als in der Aorta.',
    go: 'kreislauf',
  },
  {
    id: 'lungenarterie',
    name: 'Lungenarterie',
    short: 'Lungenarterie',
    category: 'Große Blutgefäße · vom Herzen weg',
    swatch: '#7d6e78',
    side: 'right',
    anchor: [0.556, 0.275],
    extraAnchors: [[0.305, 0.282]],
    text: 'Führt sauerstoffarmes Blut aus der rechten Herzkammer weg und verzweigt sich nach rechts und links in beide Lungenflügel.',
    deep: 'Truncus pulmonalis / Arteriae pulmonales: Wichtiges Beispiel dafür, dass „Arterie“ die Richtung beschreibt (vom Herzen weg) – nicht den Sauerstoffgehalt.',
    go: 'kreislauf',
  },
  {
    id: 'lungenvenen',
    name: 'Lungenvenen',
    short: 'Lungenvenen',
    category: 'Große Blutgefäße · zum Herzen hin',
    swatch: '#b86250',
    side: 'right',
    anchor: [0.668, 0.346],
    extraAnchors: [[0.684, 0.400], [0.278, 0.398], [0.268, 0.462]],
    text: 'Bringen das in der Lunge mit Sauerstoff angereicherte Blut aus beiden Lungenflügeln zurück in den linken Vorhof.',
    deep: 'Venae pulmonales: Als Venen führen sie Blut zum Herzen hin – hier ausnahmsweise sauerstoffreiches Blut aus den Lungenkapillaren.',
    go: 'kreislauf',
  },
  {
    id: 'aorta',
    name: 'Aorta (Körperarterie)',
    short: 'Aorta',
    category: 'Große Blutgefäße · vom Herzen weg',
    swatch: '#c2573f',
    side: 'left',
    anchor: [0.495, 0.168],
    text: 'Die größte Schlagader des Körpers. Sie führt sauerstoffreiches Blut aus der linken Herzkammer weg und verzweigt sich in alle Körperregionen.',
    deep: 'Der Aortenbogen gibt oben Äste zu Kopf und Armen ab und verläuft dann hinter dem Herzen nach unten Richtung Rumpf, innere Organe und Beine. Ihre elastische Wand glättet die Druckstöße.',
    go: 'kreislauf',
  },
];

// Standardmäßig eingeblendete Anker auf größeren Bildschirmen (restliche als dezente Punkte + alle zuschaltbar)
export const DEFAULT_VISIBLE_STRUCTURE_IDS = [
  'hohlvenen',
  'aorta',
  'rechter-vorhof',
  'segelklappen',
  'herzscheidewand',
  'lungenarterie',
  'linker-vorhof',
  'taschenklappen',
  'linke-kammer',
  'herzmuskulatur',
];

/**
 * Station 1 Übung: Struktur-Aufgaben zuordnen (mit sofortiger begründeter Rückmeldung).
 */
export const ANATOMY_EXERCISES = [
  {
    prompt: 'Welche Struktur verhindert, dass sich sauerstoffarmes und sauerstoffreiches Blut im Herzen vermischen?',
    options: [
      { id: 'herzscheidewand', label: 'Herzscheidewand' },
      { id: 'taschenklappen', label: 'Taschenklappen' },
      { id: 'hohlvenen', label: 'Hohlvenen' },
    ],
    answer: 'herzscheidewand',
    explain: 'Die Herzscheidewand trennt rechte und linke Herzhälfte vollständig – deshalb arbeitet das Herz als Doppelpumpe.',
    highlightId: 'herzscheidewand',
  },
  {
    prompt: 'Welcher Raum hat die dickste Muskelwand, weil er Blut durch den ganzen Körper pumpen muss?',
    options: [
      { id: 'rechter-vorhof', label: 'Rechter Vorhof' },
      { id: 'rechte-kammer', label: 'Rechte Herzkammer' },
      { id: 'linke-kammer', label: 'Linke Herzkammer' },
    ],
    answer: 'linke-kammer',
    explain: 'Die linke Herzkammer pumpt Blut über die Aorta bis in Kopf und Füße. Dafür braucht sie deutlich mehr Muskelkraft als die rechte Kammer, die nur bis zur Lunge pumpt.',
    highlightId: 'herzmuskulatur',
  },
  {
    prompt: 'Durch welches große Gefäß verlässt sauerstoffarmes Blut die rechte Herzkammer Richtung Lunge?',
    options: [
      { id: 'lungenarterie', label: 'Lungenarterie' },
      { id: 'lungenvenen', label: 'Lungenvenen' },
      { id: 'aorta', label: 'Aorta' },
    ],
    answer: 'lungenarterie',
    explain: 'Die Lungenarterie führt vom Herzen weg (darum „Arterie“) und bringt das sauerstoffarme Blut in beide Lungenflügel.',
    highlightId: 'lungenarterie',
  },
  {
    prompt: 'Welche Klappen verhindern beim Zusammenziehen der Herzkammern, dass Blut in die Vorhöfe zurückfließt?',
    options: [
      { id: 'segelklappen', label: 'Segelklappen' },
      { id: 'taschenklappen', label: 'Taschenklappen' },
      { id: 'herzscheidewand', label: 'Herzscheidewand' },
    ],
    answer: 'segelklappen',
    explain: 'Die Segelklappen sitzen zwischen Vorhöfen und Kammern. Sobald der Kammerdruck steigt, werden sie passiv zugedrückt und von Sehnenfäden gehalten.',
    highlightId: 'segelklappen',
  },
];

/**
 * Station 2 Übung: Ablauf eines Herzschlags in die richtige Reihenfolge bringen.
 */
export const HEARTBEAT_SEQUENCE = [
  {
    id: 'fill',
    label: 'Kammermuskeln sind entspannt – Segelklappen öffnen sich, Kammern füllen sich',
    explain: 'Bei entspannten Kammern ist der Druck niedrig; der höhere Druck in den Vorhöfen öffnet die Segelklappen passiv.',
  },
  {
    id: 'close-av',
    label: 'Kammermuskeln spannen sich an – steigender Druck schließt die Segelklappen',
    explain: 'Sobald der Druck in den Kammern höher ist als in den Vorhöfen, schlagen die Segelklappen passiv zu.',
  },
  {
    id: 'eject',
    label: 'Kammerdruck übersteigt Gefäßdruck – Taschenklappen öffnen sich, Blut strömt aus',
    explain: 'Die sich verkleinernden Kammern drücken die Taschenklappen auf und treiben das Blut in Lungenarterie und Aorta.',
  },
  {
    id: 'relax',
    label: 'Kammermuskeln entspannen sich – zurückdrückendes Blut schließt die Taschenklappen',
    explain: 'Sinkt der Kammerdruck unter den Gefäßdruck, schließen die Taschenklappen passiv und verhindern einen Rückfluss.',
  },
];

/**
 * Station 3 Übung: Arterie vs. Vene & Sauerstoffgehalt (löst gezielt die Arterien-Fehlvorstellung auf).
 */
export const CIRCULATION_EXERCISES = [
  {
    prompt: 'Ein rotes Blutkörperchen fließt aus der rechten Herzkammer in Richtung Lunge. Durch welches Gefäß strömt es?',
    options: [
      { id: 'la', label: 'Lungenarterie (sauerstoffarm)' },
      { id: 'lv', label: 'Lungenvene (sauerstoffreich)' },
      { id: 'ao', label: 'Aorta (sauerstoffreich)' },
    ],
    answer: 'la',
    explain: 'Vom Herzen weg = Arterie. Da das Blut erst zur Lunge muss, um Sauerstoff aufzunehmen, führt die Lungenarterie sauerstoffarmes Blut.',
    stationId: 'lungenarterien',
  },
  {
    prompt: 'Wo nimmt ein rotes Blutkörperchen frischen Sauerstoff (O₂) aus der Atemluft auf und gibt Kohlenstoffdioxid (CO₂) ab?',
    options: [
      { id: 'lk', label: 'In den Lungenkapillaren' },
      { id: 'hv', label: 'In der linken Herzkammer' },
      { id: 'kk', label: 'In den Körperkapillaren' },
    ],
    answer: 'lk',
    explain: 'Nur über die hauchdünnen Wände der Lungenkapillaren an den Lungenbläschen tritt Sauerstoff ins Blut über. Das Herz pumpt das Blut, tauscht aber selbst keinen Sauerstoff aus.',
    stationId: 'lungenkapillaren',
  },
  {
    prompt: 'Auf dem Rückweg von der Lunge zum linken Vorhof fließt das Blut durch die Lungenvenen. Wie ist es beladen?',
    options: [
      { id: 'reich', label: 'Sauerstoffreich (hellrot)' },
      { id: 'arm', label: 'Sauerstoffarm (dunkelrot)' },
      { id: 'blau', label: 'Ohne rote Blutkörperchen (blau)' },
    ],
    answer: 'reich',
    explain: 'Das Blut kommt frisch aus den Lungenkapillaren und ist daher sauerstoffreich – trotzdem heißen die Gefäße Venen, weil sie zum Herzen hinführen.',
    stationId: 'lungenvenen',
  },
  {
    prompt: 'Wohin fließt das Blut, nachdem es in den Beinkapillaren Sauerstoff an die Muskeln abgegeben hat?',
    options: [
      { id: 'venen', label: 'Über Körpervenen und Hohlvene in den rechten Vorhof' },
      { id: 'direkt-lunge', label: 'Direkt in die Lunge, ohne das Herz zu passieren' },
      { id: 'aorta', label: 'Zurück durch die Aorta in die linke Kammer' },
    ],
    answer: 'venen',
    explain: 'Lungen- und Körperkreislauf sind eine geschlossene Acht: Vom Körper kehrt das Blut immer zuerst in die rechte Herzhälfte zurück, die es zur Lunge pumpt.',
    stationId: 'koerpervenen',
  },
];

/**
 * Station 4 Übung: Vorhersagen zu Ruhe und Belastung.
 */
export const LOAD_EXERCISES = [
  {
    prompt: 'Du rennst schnell eine Treppe hinauf. Warum schlägt dein Herz dabei deutlich schneller als beim ruhigen Sitzen?',
    options: [
      { id: 'o2', label: 'Die arbeitenden Muskeln brauchen mehr Sauerstoff – das Herz muss mehr Blut pro Minute transportieren' },
      { id: 'raum', label: 'Im Körper entsteht bei Bewegung plötzlich doppelt so viel Blut' },
      { id: 'klappen', label: 'Die Herzklappen schlagen beim Laufen von selbst schneller auf und zu' },
    ],
    answer: 'o2',
    explain: 'Deine Blutmenge bleibt gleich – aber die Muskelzellen verbrauchen viel mehr Sauerstoff. Indem das Herz häufiger (und kräftiger) schlägt, kreist das Blut schneller zwischen Lunge und Muskeln.',
    applyLevel: 1.0,
  },
  {
    prompt: 'Wie verändert sich ein einzelner Herzschlag, wenn die Herzfrequenz von etwa 72 Schlägen pro Minute (Ruhe) auf rund 140 Schläge pro Minute (Laufen) steigt?',
    options: [
      { id: 'kuerzer', label: 'Jeder Herzschlag dauert deutlich kürzer – vor allem die Ruhe- und Füllungszeit verkürzt sich' },
      { id: 'laenger', label: 'Jeder Herzschlag dauert länger, damit die Kammern mehr Zeit haben' },
      { id: 'gleich', label: 'Die Dauer eines Herzschlags bleibt genau gleich' },
    ],
    answer: 'kuerzer',
    explain: 'Bei etwa doppelter Schlagzahl pro Minute steht für jeden Schlag nur noch ungefähr die halbe Zeit zur Verfügung (von ca. 0,83 s auf ca. 0,43 s).',
    applyLevel: 0.67,
  },
];

/**
 * 7 „Stimmt das?“-Karten zu den fünf geforderten zentralen Fehlvorstellungen
 * plus zwei Kernzusammenhängen (Wanddicke, Belastung). Jede Karte bietet einen
 * direkten Sprung ins Modell („Im Modell prüfen ›“).
 */
export const QUIZ_CARDS = [
  {
    statement: 'Das Herz besteht aus einer einzigen Pumpe mit einem großen Hohlraum.',
    correct: false,
    explanation: 'Das Herz ist eine Doppelpumpe mit vier Hohlräumen (zwei Vorhöfe, zwei Kammern). Die Herzscheidewand trennt die rechte Hälfte (sauerstoffarm) vollständig von der linken Hälfte (sauerstoffreich).',
    checkLabel: 'Im Schnittpräparat prüfen: Herzscheidewand ›',
    action: { station: 'anatomie', structureId: 'herzscheidewand' },
  },
  {
    statement: 'Die Herzklappen öffnen und schließen sich selbstständig durch eigene Muskeln.',
    correct: false,
    explanation: 'Herzklappen besitzen keine Muskeln, die sie auf- oder zuklappen. Sie wirken wie passive Einwegventile und werden allein durch den Blutdruckunterschied zwischen Vorhof, Kammer und Schlagader bewegt.',
    checkLabel: 'Im Herzschlag-Modell in Zeitlupe prüfen ›',
    action: { station: 'herzschlag', phaseIndex: 1 },
  },
  {
    statement: 'Arterien enthalten grundsätzlich sauerstoffreiches Blut.',
    correct: false,
    explanation: 'Ob ein Gefäß Arterie oder Vene heißt, hängt nur von der Fließrichtung ab: Arterien führen vom Herzen weg, Venen zum Herzen hin. Die Lungenarterien führen deshalb sauerstoffarmes Blut zur Lunge, die Lungenvenen sauerstoffreiches Blut zum Herzen.',
    checkLabel: 'Im Kreislauf prüfen: Lungenarterien ›',
    action: { station: 'kreislauf', circulationStationId: 'lungenarterien' },
  },
  {
    statement: 'Sauerstoffarmes Blut ist in Wirklichkeit blau.',
    correct: false,
    explanation: 'Menschliches Blut ist immer rot – wegen des roten Blutfarbstoffs Hämoglobin. Sauerstoffreiches Blut ist hellrot, sauerstoffarmes Blut dunkelrot. Blau wird in Schulbüchern und Modellen nur als übersichtliche Merkfarbe genutzt.',
    checkLabel: 'Im Kreislauf auf realistische Rottöne umschalten ›',
    action: { station: 'kreislauf', colorMode: 'natural' },
  },
  {
    statement: 'Lungen- und Körperkreislauf arbeiten unabhängig voneinander.',
    correct: false,
    explanation: 'Beide Kreisläufe sind hintereinandergeschaltet und bilden zusammen eine geschlossene Acht. Jedes rote Blutkörperchen durchläuft nach dem Körperkreislauf erst die rechte Herzhälfte und den Lungenkreislauf, bevor die linke Herzhälfte es wieder in den Körper pumpt.',
    checkLabel: 'Ein Blutkörperchen auf der ganzen Acht verfolgen ›',
    action: { station: 'kreislauf', filter: 'all', play: true },
  },
  {
    statement: 'Die linke Herzkammer hat eine deutlich dickere Muskelwand als die rechte.',
    correct: true,
    explanation: 'Die rechte Kammer pumpt Blut nur in die direkt benachbarte Lunge. Die linke Kammer muss dagegen genug Druck aufbauen, um das Blut bis in den Kopf, die Arme und die Füße zu pumpen.',
    checkLabel: 'Wanddicken am Schnittpräparat vergleichen ›',
    action: { station: 'anatomie', structureId: 'herzmuskulatur' },
  },
  {
    statement: 'Bei körperlicher Bewegung schlägt das Herz schneller, damit mehr Sauerstoff zu den Muskeln gelangt.',
    correct: true,
    explanation: 'Arbeitende Muskelzellen brauchen mehr Sauerstoff. Durch eine höhere Herzfrequenz und kräftigeres Pumpen fließt deutlich mehr Blut pro Minute zwischen Lunge und Muskulatur.',
    checkLabel: 'Im Belastungsmodell „Dauerlauf“ einstellen ›',
    action: { station: 'belastung', activityLevel: 0.67 },
  },
];
