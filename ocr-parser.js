/* troxonomika - ocr-parser.js v9
   Διορθώσεις v9 (έγγραφο τύπου «ποιος οδηγούσε», π.χ. Τροχαία Λητής):
   - Ιδιοκτήτης: δέχεται ενδιάμεση φράση («ιδιοκτήτης του παραπάνω οχήματος είναι …») και κόβει στο τέλος της πρότασης
   - Διεύθυνση κατοικίας: ΠΟΤΕ από την κεφαλίδα του εγγράφου (Διεύθυνση Τροχαίας, Ταξιαρχών 1)· αγνοεί το «διεύθυνση κατοικίας του οδηγού»
   - Ημερομηνία παράβασης: «κατά τον χρόνο παράβασης, την 9/4/2026» (χωρίς ώρα)
   - Αριθμός πράξης «αριθμ.», πρωτόκολλο αποστολέα «ΑΡΙΘ.ΠΡΩΤ:», είδος «που αφορά …»
   Διορθώσεις v9.1 (έγγραφο «Επίδοση κλήσης», π.χ. Τροχαία Θέρμης):
   - Πινακίδα με «αριθμ» και μικτά γράμματα (Νκχ-3694)· ημέρες αφαίρεσης «για (20) ημέρες», χωρίς να μπερδεύεται με το «εξήντα (60) ημερολογιακές» της πληρωμής
   - Ιδιοκτήτης μετά το «ανήκει στον/ην»· διεύθυνση «κάτοικο επί της οδού Νικοπόλεως 43, Καλαμαριά»· ο τόπος παράβασης δεν παίρνει ποτέ τη διεύθυνση κατοικίας
   v8
   parseDocument(κείμενο) -> { fields, warnings }
   toForm(αποτέλεσμα) -> τιμές για τη φόρμα
   Διορθώσεις v8:
   - PRE/GAP: σωστά escaped \s (ήταν 's' literal -> καμία εύρεση ημερών)
   - Παρενθέσεις: σωστά \( \) στα regex ημερών
   - Ώρα: capture group για λεπτά (ήταν :. χωρίς group)
   - Πινακίδα: αυστηρό anchor «υπ' αριθ.» + ψηφία-μόνο στο 2ο μέρος
   - Υπηρεσία: δέχεται Τ.Τ./ΤΤ/ΤΜΗΜΑ ΤΡΟΧΑΙΑΣ, επιστρέφει πλήρη ονομασία
   - Άρθρο: προεπιλογή βάσει είδους παράβασης γίνεται στο app.js */
(function (root) {
  'use strict';

  // Κατάλογοι (υπηρεσίες, βασικά άρθρα ΚΟΚ): φορτώνονται από το data.js (window.TROX_DATA) ή με OcrParser.setData(...) στα τεστ.
  let DATA = null;
  const getData = () => DATA || root.TROX_DATA || null;
  const upN = (x) => String(x || '').toUpperCase().replace(/[^Α-Ω0-9]/g, '');
  let SVC_CACHE = null, SVC_SRC = null;
  const svcList = () => {
    const d = getData(); if (!d || !d.services) return [];
    if (SVC_SRC !== d.services) { SVC_SRC = d.services; SVC_CACHE = d.services.map(x => ({ name: x.name, key: upN(fold0(x.name)), city: upN(fold0(x.city || '')) })).sort((a, b) => b.key.length - a.key.length); }
    return SVC_CACHE;
  };
  const fold0 = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
  function prepare(text) {
    let cleaned = String(text || '').replace(/\[[^\]]*\]/g, ' ');
    let orig = cleaned.replace(/\s+/g, ' ').trim();
    let flat = '';
    for (const ch of orig) {
      const b = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
      flat += b.length === ch.length ? b : ch;
    }
    if (flat.length !== orig.length) orig = flat;
    return { orig, flat };
  }

  const iso = (d, m, y) => {
    d = +d; m = +m; y = +y;
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  };

  const MONTHS = {
    ιανουαριου:1, φεβρουαριου:2, μαρτιου:3, απριλιου:4, μαιου:5, ιουνιου:6,
    ιουλιου:7, αυγουστου:8, σεπτεμβριου:9, οκτωβριου:10, νοεμβριου:11, δεκεμβριου:12
  };

  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  function hasVowel(s) { return /[ΑΕΗΙΟΥΩ]/.test(s); }
  function consonantRatio(s) {
    const L = [...s].filter(c => /[Α-ΩA-Z]/.test(c));
    if (!L.length) return 1;
    const v = L.filter(c => /[ΑΕΗΙΟΥΩ]/.test(c)).length;   // το Η είναι φωνήεν (Χρήστος, Δήμητρα)
    return 1 - v / L.length;
  }

  /* ---------- ΤΟΠΟΙ ---------- */

  const KNOWN_PLACES = [
    'ΒΟΛΟΥ','ΒΟΛΟ','ΛΑΡΙΣΑΣ','ΛΑΡΙΣΑ','ΛΑΜΙΑΣ','ΛΑΜΙΑ','ΚΑΛΑΜΑΡΙΑΣ','ΚΑΛΑΜΑΡΙΑ',
    'ΘΕΣΣΑΛΟΝΙΚΗΣ','ΘΕΣΣΑΛΟΝΙΚΗ','ΑΘΗΝΩΝ','ΑΘΗΝΑ','ΠΕΙΡΑΙΑΣ','ΠΕΙΡΑΙΑ','ΧΑΝΙΩΝ','ΧΑΝΙΑ',
    'ΗΡΑΚΛΕΙΟΥ','ΗΡΑΚΛΕΙΟ','ΡΟΔΟΥ','ΡΟΔΟΣ','ΙΩΑΝΝΙΝΩΝ','ΙΩΑΝΝΙΝΑ','ΑΡΤΑΣ','ΑΡΤΑ',
    'ΠΡΕΒΕΖΑΣ','ΠΡΕΒΕΖΑ','ΞΑΝΘΗΣ','ΞΑΝΘΗ','ΚΟΜΟΤΗΝΗΣ','ΚΟΜΟΤΗΝΗ','ΡΟΔΟΠΗΣ','ΡΟΔΟΠΗ',
    'ΕΒΡΟΥ','ΕΒΡΟΣ','ΔΡΑΜΑΣ','ΔΡΑΜΑ','ΚΑΒΑΛΑΣ','ΚΑΒΑΛΑ','ΣΕΡΡΩΝ','ΣΕΡΡΕΣ','ΚΙΛΚΙΣ',
    'ΘΕΣΠΡΩΤΙΑΣ','ΘΕΣΠΡΩΤΙΑ','ΜΑΓΝΗΣΙΑΣ','ΜΑΓΝΗΣΙΑ','ΠΙΕΡΙΑΣ','ΠΙΕΡΙΑ','ΚΑΡΔΙΤΣΑΣ',
    'ΚΑΡΔΙΤΣΑ','ΤΡΙΚΑΛΩΝ','ΤΡΙΚΑΛΑ','ΓΡΕΒΕΝΩΝ','ΓΡΕΒΕΝΑ','ΚΟΖΑΝΗΣ','ΚΟΖΑΝΗ','ΦΛΩΡΙΝΑΣ',
    'ΦΛΩΡΙΝΑ','ΚΑΣΤΟΡΙΑΣ','ΚΑΣΤΟΡΙΑ','ΛΗΤΗΣ','ΛΗΤΗ','ΘΕΡΜΗΣ','ΘΕΡΜΗ',
    'ΧΑΛΚΗΔΟΝΑΣ','ΧΑΛΚΗΔΟΝΑ','ΑΣΠΡΟΒΑΛΤΑΣ','ΑΣΠΡΟΒΑΛΤΑ','ΜΟΥΔΑΝΙΩΝ','ΜΟΥΔΑΝΙΑ',
    'ΤΟΥΜΠΑΣ','ΤΟΥΜΠΑ','ΚΑΣΣΑΝΔΡΕΙΑΣ','ΚΑΣΣΑΝΔΡΕΙΑ','ΤΗΝΟΥ','ΤΗΝΟΣ','ΧΑΛΚΙΔΙΚΗΣ',
    'ΧΑΛΚΙΔΙΚΗ','ΠΑΘΕ','ΕΙΣΑΓΓΕΛΙΑ','ΝΙΚΑΙΑΣ','ΝΙΚΑΙΑ','ΚΟΡΥΔΑΛΛΟΥ','ΚΟΡΥΔΑΛΛΟΣ',
    'ΚΗΦΙΣΙΑΣ','ΚΗΦΙΣΙΑ','ΜΑΡΟΥΣΙΟΥ','ΜΑΡΟΥΣΙ','ΧΑΛΑΝΔΡΙΟΥ','ΧΑΛΑΝΔΡΙ',
    'ΖΩΓΡΑΦΟΥ','ΖΩΓΡΑΦΟ','ΝΕΑΣΜΥΡΝΗΣ','ΓΛΥΦΑΔΑΣ','ΓΛΥΦΑΔΑ','ΒΑΡΗΣ',
    'ΑΜΦΙΛΟΧΙΑΣ','ΠΥΛΟΥ','ΠΥΛΟΣ','ΤΡΙΠΟΛΗΣ','ΤΡΙΠΟΛΗ','ΚΑΛΑΜΑΤΑΣ','ΚΑΛΑΜΑΤΑ',
    'ΜΕΣΣΗΝΗΣ','ΑΡΓΟΥΣ','ΝΑΥΠΛΙΟΥ','ΚΟΡΙΝΘΟΥ','ΛΟΥΤΡΑΚΙΟΥ','ΑΜΦΙΣΣΑΣ',
    'ΛΕΒΑΔΕΙΑΣ','ΑΙΓΙΟΥ','ΟΡΕΣΤΙΑΔΑΣ','ΒΕΡΟΙΑΣ','ΕΔΕΣΣΑΣ','ΝΑΟΥΣΑΣ','ΓΙΑΝΝΙΤΣΩΝ',
    'ΑΛΕΞΑΝΔΡΕΙΑΣ','ΚΙΛΚΙΣ','ΠΟΛΥΓΥΡΟΥ','ΑΡΝΑΙΑΣ','ΣΤΑΥΡΟΥ','ΑΣΣΗΡΟΥ'
  ];
  const KNOWN_SET = new Set(KNOWN_PLACES);
  // Επιπλέον πόλεις από το data.js (όταν φορτωθεί): μπαίνουν στις γνωστές, ώστε να αναγνωρίζονται και με μικρά λάθη OCR
  let EXTRA_SRC = null;
  const syncPlaces = () => {
    const d = getData(); if (!d || !d.cityTitle || EXTRA_SRC === d.cityTitle) return;
    EXTRA_SRC = d.cityTitle;
    Object.keys(d.cityTitle).forEach(k => { if (!KNOWN_SET.has(k)) { KNOWN_SET.add(k); KNOWN_PLACES.push(k); } });
  };

  const PLACE_BLACKLIST = new Set([
    'ΙΔΙΟΚΤΗΤΗ','ΙΔΙΟΚΤΗ','ΟΔΟΣ','ΟΔΟΥ','ΚΑΤΟΙΚΟΣ','ΚΑΤΟΙΚΩΝ','ΚΑΤΟΙΚΙΑΣ','ΠΕΡΙΦΕΡΕΙΑ',
    'ΔΙΚΑΙΟΔΟΣΙΑΣ','ΑΥΤΟΚΙΝΗΤΟΥ','ΑΥΤΟΚΙΝΗΤΟ','ΙΧΕ','ΙΧΕΓ','ΑΡΙΘ','ΑΡΙΘΜ','ΑΡΙΘΜΟ',
    'ΠΡΑΞΗ','ΚΛΗΣΗ','ΟΔΗΓΟΣ','ΟΔΗΓΟΥ','ΟΔΗΓΟ','ΙΣΧΥΡΙΣΤΕΙ','ΔΗΛΩΣΗ','ΔΗΛΩΣΗΣ','ΥΠΕΥΘΥΝΗ',
    'ΠΡΟΣΚΛΗΣΗ','ΠΑΡΑΒΑΤΗ','ΠΑΡΑΒΑΤΗΣ','ΠΑΡΑΒΑΣΗΣ','ΠΑΡΑΒΑΣΗ','ΥΠΟΓΡΑΦΟΝΤΑ','ΕΝΣΤΑΣΕΩΣ',
    'ΠΡΟΘΕΣΜΙΑΣ','ΠΡΟΘΕΣΜΙΑ','ΗΜΕΡΟΜΗΝΙΑ','ΗΜΕΡΟΜΗΝΙΑΣ','ΒΕΒΑΙΩΣΗΣ','ΒΕΒΑΙΩΣΗ','ΔΙΑΠΙΣΤΩΣΗΣ',
    'ΤΑΧΥΤΗΤΑ','ΤΑΧΥΤΗΤΑΣ','ΟΡΙΟΥ','ΟΡΙΟ','ΑΝΩΤΑΤΟΥ','ΕΠΙΤΡΕΠΟΜΕΝΟΥ','ΕΠΙΤΡΕΠΟΜΕΝΗ',
    'ΜΕ','ΤΗΝ','ΤΟΝ','ΤΟΥ','ΤΗΣ','ΑΠΟ','ΚΑΙ','ΔΕ','ΓΙΑ',
    'ΜΕΤΑ','ΠΡΙΝ','ΕΦΟΣΟΝ','ΔΙΑΦΟΡΕΤΙΚΑ','ΛΟΓΙΖΕΤΑΙ','ΕΙΝΑΙ','ΠΩΣ','ΔΕΝ','ΟΤΙ','ΠΟΥ',
    'ΠΟΣ','ΠΟΙΟΣ','ΗΤΑΝ','ΚΑΤΑ','ΧΡΟΝΟ','ΣΤΗ','ΣΤΗΝ','ΣΤΟΝ','ΣΤΟ','ΣΕ','ΣΑΣ','ΜΑΣ',
    'ΣΟΥ','ΜΟΥ','ΔΙΑ','ΔΙΑΣΤΗΜΑ','ΔΙΑΣΤΑΣΗ','ΔΙΑΣΗ','ΕΝΑΛΛΑΚΤΙΚΗ','ΣΕΛΙΔΑ','ΚΕΦΑΛΙΔΑ',
    'ΠΑΡΑΓΡΑΦΟΣ','ΤΜΗΜΑ','ΤΡΟΧΑΙΑΣ','ΑΣΤΥΝΟΜΙΚΟ','ΔΙΕΥΘΥΝΣΗ','ΥΠΟΔΙΕΥΘΥΝΣΗ','ΑΡΧΗΓΕΙΟ',
    'ΕΛΛΗΝΙΚΗ','ΔΗΜΟΚΡΑΤΙΑ','ΠΡΟΣ','ΘΕΜΑ','ΣΧΕΤ','ΑΝΤΙΤΥΠΑ','ΕΚΘΕΣΗ','ΑΦΑΙΡΕΣΗ'
  ]);

  const SUFFIX_OK = /(ΑΣ|ΟΥ|ΗΣ|ΩΝ|ΕΩΣ|ΑΔΑΣ|ΙΝΩΝ|ΕΣ|Α|Ο|Η|Ω)$/;

  function cityOk(tok) {
    syncPlaces();
    const t = String(tok || '').toUpperCase().replace(/[^Α-ΩA-Z]/g, '');
    if (t.length < 3 || t.length > 16) return null;
    if (PLACE_BLACKLIST.has(t)) return null;
    if (!hasVowel(t)) return null;
    if (KNOWN_SET.has(t)) return t;
    for (const k of KNOWN_PLACES) {
      if (Math.abs(k.length - t.length) <= 2 && lev(k, t) <= 2) return k;
    }
    if (t.length >= 4 && consonantRatio(t) < 0.8 && SUFFIX_OK.test(t)) return t;
    return null;
  }

  function cityKnownOnly(tok) {
    syncPlaces();
    const t = String(tok || '').toUpperCase().replace(/[^Α-ΩA-Z]/g, '');
    if (t.length < 4 || t.length > 16 || PLACE_BLACKLIST.has(t)) return null;
    if (KNOWN_SET.has(t)) return t;
    if (t.length >= 6) {
      for (const k of KNOWN_PLACES) { if (Math.abs(k.length - t.length) <= 1 && lev(k, t) <= 1) return k; }
    }
    return null;
  }

  /* ---------- ΠΙΝΑΚΙΔΑ ---------- */

  const PLATE_LETTERS = 'ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ';
  const LAT2GR = { A:'Α',B:'Β',E:'Ε',Z:'Ζ',H:'Η',I:'Ι',K:'Κ',M:'Μ',N:'Ν',O:'Ο',P:'Ρ',T:'Τ',Y:'Υ',X:'Χ' };
  const DIG2LET = { '0':'Ο','1':'Ι','2':'Ζ','8':'Β' };
  const LET2DIG = { 'Ο':'0','O':'0','Ι':'1','I':'1','L':'1','|':'1','Ζ':'2','Z':'2','Β':'8','B':'8','S':'5' };

  function fixLetter(c) { c = c.toUpperCase(); c = LAT2GR[c] || DIG2LET[c] || c; return PLATE_LETTERS.includes(c) ? c : null; }
  function fixDigit(c) { if (/\d/.test(c)) return c; return LET2DIG[c.toUpperCase()] || null; }

  function fixPlate(a, b) {
    const L = [...a].map(fixLetter), D = [...b].map(fixDigit);
    if (L.includes(null) || D.includes(null)) return null;
    return L.join('') + '-' + D.join('');
  }

  // Καθαρισμός OCR συγχύσεων σε μικτό token (π.χ. Β0ο -> ΒΟΟ, 57ο1 -> 5701)
  function plateCandidate(raw) {
    const s = String(raw || '').toUpperCase().replace(/[‐‑‒–—−]/g, '-').replace(/\s+/g, '');
    const m = s.match(/([Α-ΩA-Z0-9]{3})-?([Α-ΩA-Z0-9]{4})/);
    if (!m) return null;
    return fixPlate(m[1], m[2]);
  }

  function findPlate(flat) {
    // 1) ΑΥΣΤΗΡΟ anchor: «υπ' αριθ.» / «υπ αριθ.» / «αρ. κυκλοφορίας» / «οδηγός του»
    //    Το επόμενο token μετά το anchor είναι η πινακίδα. Δεν ψάχνουμε αλλού μέσα στο context.
    const anchors = [
      /υπ\s*['’΄`]?\s*αριθμ?\.?\s*/ig,
      /αριθ\.?\s*κυκλοφοριας\s*/ig,
      /οδηγος\s+του\s+υπ\.?\s*αριθ\.?\s*/ig
    ];
    for (const re of anchors) {
      let a;
      while ((a = re.exec(flat))) {
        const tail = flat.slice(a.index + a[0].length, Math.min(flat.length, a.index + a[0].length + 40));
        // Παίρνουμε το ΠΡΩΤΟ token σχήματος XXX-XXXX (όχι αριθμό πράξης 12 ψηφίων)
        const m = tail.match(/^\s*([Α-Ωα-ωA-Za-z0-9]{3})\s*[-‐‑‒–—]?\s*([Α-Ωα-ωA-Za-z0-9]{4})(?![0-9Α-Ωα-ωA-Za-z])/i);
        if (m) {
          const p = plateCandidate(m[1] + '-' + m[2]);
          if (p) return p;
        }
      }
    }
    // 2) Fallback: πινακίδα με παύλα οπουδήποτε (η παύλα είναι ισχυρή ένδειξη)
    let m;
    const dashed = /(?<![A-Za-zΑ-Ωα-ω0-9])([Α-Ωα-ωA-Za-z]{3})\s*[-‐‑‒–—]\s*([0-9]{4})(?![0-9])/g;
    while ((m = dashed.exec(flat))) {
      const p = plateCandidate(m[1] + '-' + m[2]);
      if (p) return p;
    }
    // 3) Τελευταία προσπάθεια: 3 γράμματα + 4 ψηφία χωρίς παύλα
    const plain = /(?<![A-Za-zΑ-Ωα-ω0-9])([Α-ΩA-Z]{3})\s?([0-9]{4})(?![A-Za-zΑ-Ωα-ω0-9])/g;
    while ((m = plain.exec(flat))) {
      const p = plateCandidate(m[1] + '-' + m[2]);
      if (p) return p;
    }
    return null;
  }

  /* ---------- ΗΜΕΡΕΣ ΑΦΑΙΡΕΣΗΣ ---------- */

  const DAY_WORDS = {
    μια:1, δυο:2, τρεις:3, τρια:3, τεσσερις:4, τεσσερα:4, πεντε:5, εξι:6,
    επτα:7, εφτα:7, οκτω:8, οχτω:8, εννια:9, εννεα:9, δεκα:10,
    δεκαπεντε:15, δεκαεξι:16, δεκαεπτα:17, δεκαοκτω:18, δεκαεννια:19,
    εικοσι:20, τριαντα:30, σαραντα:40, πενηντα:50, εξηντα:60,
    εβδομηκοντα:70, εβδομηκοσι:70, ογδοντα:80, ογδοηκοσι:80,
    ενενηντα:90, εκατο:100, εκατον:100, διακοσιες:200, πεντακοσιες:500
  };
  // Μακρύτερες λέξεις πρώτες ώστε να μη «κλέψει» το δεκα από το δεκαπεντε
  const DAY_RE = Object.keys(DAY_WORDS).sort((a, b) => b.length - a.length).join('|');
  const GAP = '[\\s,;:.()]*';

  function parseDays(flat, warnings) {
    // «τριάντα (30) ημερών» / «τριάντα (80). ημερών» / «τριάντα ημερών»
    // Η προθεσμία πληρωμής («εξήντα (60) ημερολογιακές ημέρες», «εντός εξήντα ημερών») δεν είναι διάρκεια αφαίρεσης.
    const reAlone = new RegExp('(' + DAY_RE + ')' + GAP + '(?:\\([^)]{0,8}\\))?' + GAP + 'ημερ(?!ολογιακ)', 'ig');
    const remAt = flat.search(/αφαιρεσ[α-ω]*[^.]{0,60}αδεια|αφαιρεσ[α-ω]*\s+της\s+αδειας/i);
    let m = null, firstAny = null, mm;
    while ((mm = reAlone.exec(flat))) {
      if (/εντος\s*$/i.test(flat.slice(Math.max(0, mm.index - 14), mm.index))) continue;
      if (!firstAny) firstAny = mm;
      if (remAt < 0 || mm.index >= remAt - 220) { m = mm; break; }
    }
    if (!m) m = firstAny;
    if (!m) {
      const reWord = new RegExp(
        '(?:χρονικο|χρονο)' + GAP + '(?:διαστημα|διαστη|διασ|διαση)' + GAP +
        '(' + DAY_RE + ')' + GAP + '(?:\\([^)]{0,8}\\))?' + GAP + 'ημερ', 'i'
      );
      m = flat.match(reWord);
    }
    if (!m) {
      // Εφεδρικό: μόνο αριθμητικά («για 40 ημέρες» ή «χρονικό διάστημα 40 ημερών»), και μόνο κοντά στη φράση της αφαίρεσης, ώστε να μη διαβαστούν άλλες προθεσμίες του εγγράφου.
      const a = flat.search(/αφαιρεσ[α-ω]*[^.]{0,60}αδεια|αφαιρεσ[α-ω]*\s+αδειας/i);
      const near = a >= 0 ? flat.slice(a, a + 260) : '';
      const nm = near.match(/(?:για|διαστημα)\s+\(?\s*(\d{1,3})\s*\)?\s*ημερ(?!ολογιακ)/i);
      if (nm && +nm[1] >= 1 && +nm[1] <= 366) { warnings.push('Ημέρες: βρέθηκαν μόνο αριθμητικά (' + nm[1] + '), όχι ολογράφως — επιβεβαίωσε.'); return +nm[1]; }
      warnings.push('Ημέρες αφαίρεσης: δεν βρέθηκε ολογράφως διάρκεια.'); return null;
    }
    const days = DAY_WORDS[m[1].toLowerCase()] || null;
    // Έλεγχος διαφωνίας με τον αριθμό στην παρένθεση (η ολογράφως υπερισχύει πάντα)
    // Η παρένθεση ελέγχεται μόνο αν είναι ΑΜΕΣΩΣ μετά τη λέξη (όχι κάποια άλλη παρένθεση του εγγράφου). Το «3ο» του OCR διαβάζεται ως 30.
    const par = flat.slice(m.index, m.index + m[0].length + 12).match(/\(\s*([0-9ΟοOo]{1,3})\s*\)/);
    const parN = par ? +String(par[1]).replace(/[ΟοOo]/g, '0') : null;
    if (days && parN && parN !== days) {
      warnings.push('Ημέρες: ολογράφως ' + days + ', στην παρένθεση ' + parN + '. Κρατήθηκαν ' + days + ' — επιβεβαίωσε.');
    }
    return days;
  }

  /* ---------- ΤΟΠΟΣ ---------- */

  function cleanKm(s) { return String(s).replace(/[οΟoO]/g, '0').replace(/[Iιl|]/g, '1').replace(/\s+/g, ''); }

  // Δρόμοι: κεφαλαία, με όρια λέξης (ώστε το «ΑΜ» μέσα στο «ΑΜΕΣΑ» ή το «ΕΟ» μέσα σε άλλη λέξη να μη διαβάζεται ως δρόμος).
  const ROAD_RE = /(?<![Α-Ωα-ωA-Za-z0-9])(Π\.?\s*[ΕE]\.?\s*[ΟO0]\.?|Ν\.?\s*[ΕE]\.?\s*[ΟO0]\.?(?:\s*[ΑA]\.?\s*Κ\.?)?|Π\.?\s*[ΑA]\.?\s*Θ\.?\s*[ΕE]\.?|[ΕE]\.?\s*[ΟO0]\.?|[ΑA]\.?\s*[ΜM]\.?|Θ\.?\s*[ΑA]\.?|[ΟO]\.?\s*[ΑA]\.?)(?![Α-Ωα-ωA-Za-z0-9])/;
  const ROAD_NAMES = [[/^ΠΕΟ$/, 'Π.Ε.Ο.'], [/^ΝΕΟΑΚ$/, 'Ν.Ε.Ο.Α.Κ.'], [/^ΝΕΟ$/, 'Ν.Ε.Ο.'], [/^ΠΑΘΕ$/, 'Π.Α.Θ.Ε.'], [/^ΕΟ$/, 'Ε.Ο.'], [/^ΑΜ$/, 'Α.Μ.'], [/^ΘΑ$/, 'Θ.Α.'], [/^ΟΑ$/, 'Ο.Α.']];
  const LAT_TO_GR = { E: 'Ε', O: 'Ο', A: 'Α', M: 'Μ' };
  function roadName(raw) {
    const k = String(raw).replace(/[\s.]+/g, '').replace(/0/g, 'Ο').replace(/[EOAM]/g, ch => LAT_TO_GR[ch]);
    const r = ROAD_NAMES.find(x => x[0].test(k));
    return r ? r[1] : '';
  }
  // Επαναφέρει τους τόνους από το αρχικό κείμενο (το flat έχει ίδιο μήκος με το orig).
  function tone(flat, orig, str) { const p = flat.indexOf(str); return (p >= 0 && orig && orig.length === flat.length) ? orig.slice(p, p + str.length) : str; }

  function findPlace(flat, orig) {
    const plusM = flat.match(/(\d{1,3})\s*\+\s*(\d{2,3})/);
    const spaceM = !plusM && flat.match(/(\d{1,3})\s+(\d{2,3})\s*χ\s*[\/ήη|]?\s*θ/i);
    const kmM = !plusM && !spaceM && flat.match(/(\d{1,3})\s*(?:ο|η|°)?\s*χλμ/i);
    const anchor = plusM || spaceM || kmM;
    if (!anchor) {
      // Παράβαση σε οδό χωρίς χιλιομετρική θέση: «στην οδό Εγνατία 24». Απαιτείται το «στην/επί της», ώστε να μη διαβαστεί η κατοικία του ιδιοκτήτη.
      const reSt = /(?:στην|στη|επι\s+της|επι)\s+(?:οδ(?:ος|ου|ο)?|λεωφ(?:ορου|ορος)?)\s+([Α-Ωα-ωA-Za-z]{3,}(?:\s+[Α-Ωα-ωA-Za-z]{3,}){0,4}?)\s+(\d{1,3}[Α-Ωα-ω]?)(?![0-9])/ig;
      let st;
      while ((st = reSt.exec(flat))) {
        // «κάτοικο επί της οδού …» / «κάτοικος της οδού …» είναι η κατοικία του ιδιοκτήτη, όχι ο τόπος της παράβασης.
        if (/(?:κα{1,2}τοικ|εδρευ)[α-ωΑ-Ω]*\s*[,.:]?\s*$/i.test(flat.slice(Math.max(0, st.index - 30), st.index))) continue;
        return tone(flat, orig, st[1].trim()) + ' ' + st[2];
      }
      return null;
    }
    // Ο δρόμος αναζητείται μόνο κοντά στη χιλιομετρική θέση (όχι σε όλο το κείμενο)
    const w0 = Math.max(0, anchor.index - 90);
    const win = flat.slice(w0, Math.min(flat.length, anchor.index + 220));
    const rm = win.match(ROAD_RE);
    let road = '', cities = [];
    if (rm) {
      road = roadName(rm[1]);
      const s0 = rm.index + rm[0].length;
      const seg = win.slice(s0, s0 + 130);
      const segO = (orig && orig.length === flat.length) ? orig.slice(w0 + s0, w0 + s0 + seg.length) : seg;
      for (const tm of seg.matchAll(/[Α-Ωα-ωA-Za-z]+/g)) {
        const t = tm[0];
        const c = (t === t.toUpperCase()) ? cityOk(t) : cityKnownOnly(t);
        if (!c) continue;
        // Αν το όνομα του εγγράφου είναι ήδη σωστό και σε μικτά γράμματα (π.χ. «Λάρισας»), κρατιέται όπως γράφεται, με τόνους.
        const o = segO.slice(tm.index, tm.index + t.length);
        const same = t.toUpperCase() === c;
        const name = (same && o !== o.toUpperCase()) ? o : c;
        if (!cities.includes(name)) cities.push(name);
        if (cities.length >= 2) break;
      }
    }
    const pos = plusM || spaceM;
    let result = pos ? (cleanKm(pos[1]) + '+' + cleanKm(pos[2]) + ' χ/θ') : (cleanKm(kmM[1]) + 'ο χλμ.');
    if (road) result += ' της ' + road;
    if (cities.length >= 2) result += ' ' + cities[0] + ' - ' + cities[1];
    else if (cities.length === 1) result += ' ' + cities[0];
    if (!road) {
      // Δρόμος γραμμένος ολογράφως: «της Εθνικής Οδού Αθηνών - Θεσσαλονίκης», «της Αττικής Οδού», «Περιφερειακής Θεσσαλονίκης»…
      const after = win.slice(Math.max(0, anchor.index - w0 + anchor[0].length));
      const pm = after.match(/(?:της|του|επι\s+της|επι\s+του)\s+((?:Εθνικης|Επαρχιακης|Περιφερειακης|Δημοτικης|Αγροτικης|Αττικης|Εγνατιας|Ιονιας|Ολυμπιας|Κεντρικης|Μοριας|Νεας)\s+(?:Οδου|Ελλαδας\s+Οδου|Θεσσαλονικης)?[^,;()]{0,60}?)(?=\s+(?:διαπιστ|κατεγρ|βεβαι|εγινε|με\s+ειδικ|ο\s+οδηγ|οδηγος|ΠΡΟΣ)|[,;]|$)/i);
      if (pm) {
        const ph = pm[1].trim();
        const wo2 = (orig && orig.length === flat.length) ? orig.slice(w0, w0 + win.length) : win;
        return result + ' της ' + tone(win, wo2, ph);
      }
    }
    if (!road && cities.length === 0) return null;   // μόνο χιλιόμετρα, χωρίς δρόμο: το πεδίο μένει κενό (δεν μαντεύουμε)
    return result;
  }

  /* ---------- ΑΡΘΡΟ ---------- */

  function buildArticle(art, par, per) {
    if (!art || +art > 150) return null;
    return { raw: art + (par ? '§' + par : '') + (per || ''), art: String(art),
      par: par || null, per: per || null, short: art + (par ? '§' + par : '') + (per || '') };
  }

  // Βασικά άρθρα ΚΟΚ από τον κατάλογο παραβάσεων (π.χ. 24, 38, 46, 90…)
  const baseSet = () => {
    const d = getData(); if (!d || !d.articleBases) return null;
    return d.articleBases instanceof Set ? d.articleBases : new Set(d.articleBases.map(String));
  };
  const DIG = { 'Ο': '0', 'ο': '0', 'O': '0', 'o': '0', 'Ι': '1', 'ι': '1', 'l': '1', 'I': '1' };
  const digFix = (x) => String(x).replace(/[ΟοOoΙιlI]/g, ch => DIG[ch] || ch);
  // «κατά παράβαση του άρθρου 2489αγ του Ν.5209»: το § διαβάζεται συχνά ως 8 / ς / S. Ενδιαφέρει ΜΟΝΟ ο βασικός αριθμός (24).
  function findArticle(flat) {
    const bases = baseSet();
    const rel = [];
    const rm = flat.match(/αρθρα\s+((?:\d{1,3}\s*(?:,|και|&)\s*)+\d{1,3})\s+του\s+ν\.?\s*\d{4}/i);
    if (rm) rm[1].split(/[^0-9]+/).filter(Boolean).forEach(n => rel.push(String(+n)));
    const ok = (n) => +n >= 1 && +n <= 150 && (!bases || bases.has(String(+n)) || rel.includes(String(+n)));
    const NUMT = '([0-9ΟοOoΙιlI§ςσξβ$S.]{1,8})';
    // 1) «κατά παράβαση του άρθρου 24…» / «άρθρο 24» / «άρθρ. 24» / «αρ. 24» / «των άρθρων 24 και 38»
    // 2) «κατά παράβαση 2459αγ» (χωρίς λέξη «άρθρο»)   3) οπουδήποτε αλλού «άρθρο …»
    const tm = flat.match(new RegExp('παραβασ(?:η|ης)\\s+(?:του\\s+|των\\s+)?(?:αρθρου|αρθρο|αρθρων|αρθρα|αρθρ\\.?|αρ\\.)\\s*' + NUMT, 'i'))
      || flat.match(new RegExp('παραβασ(?:η|ης)\\s+(?:του\\s+)?(\\d[0-9ΟοOoΙιlI§ςσξβ$S.]{1,6})(?=\\s*[α-ω]{1,3}(?![α-ω]))', 'i'));
    const m0 = tm || flat.match(new RegExp('(?:αρθρου|αρθρο|αρθρων|αρθρα|αρθρ\\.|αρ\\.)\\s*(\\d[0-9ΟοOoΙιlI§ςσξβ$S.]{0,7})', 'i'));
    if (m0) {
      const raw = m0[1];
      let sym = /^([0-9ΟοOoΙιlI]{1,3})[§ςσξ$S.]/.exec(raw);          // 24§9…
      if (sym && ok(digFix(sym[1]))) return { art: String(+digFix(sym[1])), raw: m0[0] };
      const digits = digFix(raw).replace(/[^0-9]/g, '');
      const cand = [];
      for (let len = Math.min(3, digits.length); len >= 1; len--) { const n = String(+digits.slice(0, len)); if (ok(n)) cand.push(n); }
      // προτεραιότητα: αυτά που αναφέρει το ίδιο το έγγραφο στο «ΣΧΕΤ.», μετά όσα υπάρχουν στον κατάλογο
      const inRel = cand.filter(n => rel.includes(n));
      const pickN = (inRel.length ? inRel : cand)[0];
      if (pickN) return { art: pickN, raw: m0[0] };
    }
    // Εφεδρικό: μορφή «24§9αγ» οπουδήποτε στο κείμενο
    const m = flat.match(/(?<![0-9])(\d{1,3})\s*(?:παρ\.?\s*|περ\.?\s*|[§ςβ]\s*)(\d{1,2})\s*(?:περ\.?\s*)?([α-ω]{1,3})(?![α-ω])/i);
    if (m && ok(m[1])) return { art: String(+m[1]), raw: m[0] };
    return null;
  }

  /* ---------- ΥΠΗΡΕΣΙΑ ΑΝΑΘΕΣΗΣ ---------- */
  // Επιστρέφει ΠΛΗΡΗ ονομασία («Τμήμα Τροχαίας Βόλου»), όχι συντομογραφία.

  const CITY_TITLE = {
    ΒΟΛΟΥ:'Βόλου', ΒΟΛΟ:'Βόλου', ΛΑΡΙΣΑΣ:'Λάρισας', ΛΑΡΙΣΑ:'Λάρισας',
    ΛΑΜΙΑΣ:'Λαμίας', ΚΑΛΑΜΑΡΙΑΣ:'Καλαμαριάς', ΚΑΛΑΜΑΡΙΑ:'Καλαμαριάς',
    ΘΕΣΣΑΛΟΝΙΚΗΣ:'Θεσσαλονίκης', ΘΕΡΜΗΣ:'Θέρμης', ΘΕΡΜΗ:'Θέρμης',
    ΛΗΤΗΣ:'Λητής', ΛΗΤΗ:'Λητής', ΓΡΕΒΕΝΩΝ:'Γρεβενών', ΧΑΛΚΗΔΟΝΑΣ:'Χαλκηδόνας',
    ΧΑΛΚΗΔΟΝΑ:'Χαλκηδόνας', ΑΣΠΡΟΒΑΛΤΑΣ:'Ασπροβάλτας', ΜΟΥΔΑΝΙΩΝ:'Μουδανιών',
    ΤΟΥΜΠΑΣ:'Τούμπας', ΚΑΣΣΑΝΔΡΕΙΑΣ:'Κασσάνδρειας', ΤΗΝΟΥ:'Τήνου',
    ΧΑΛΚΙΔΙΚΗΣ:'Χαλκιδικής', ΜΑΓΝΗΣΙΑΣ:'Μαγνησίας', ΦΘΙΩΤΙΔΑΣ:'Φθιώτιδας',
    ΠΙΕΡΙΑΣ:'Πιερίας', ΚΑΡΔΙΤΣΑΣ:'Καρδίτσας', ΤΡΙΚΑΛΩΝ:'Τρικάλων',
    ΚΟΖΑΝΗΣ:'Κοζάνης', ΦΛΩΡΙΝΑΣ:'Φλώρινας', ΚΑΣΤΟΡΙΑΣ:'Καστοριάς',
    ΙΩΑΝΝΙΝΩΝ:'Ιωαννίνων', ΑΡΤΑΣ:'Άρτας', ΠΡΕΒΕΖΑΣ:'Πρέβεζας',
    ΘΕΣΠΡΩΤΙΑΣ:'Θεσπρωτίας', ΞΑΝΘΗΣ:'Ξάνθης', ΚΟΜΟΤΗΝΗΣ:'Κομοτηνής',
    ΡΟΔΟΠΗΣ:'Ροδόπης', ΕΒΡΟΥ:'Έβρου', ΔΡΑΜΑΣ:'Δράμας', ΚΑΒΑΛΑΣ:'Καβάλας',
    ΣΕΡΡΩΝ:'Σερρών', ΚΙΛΚΙΣ:'Κιλκίς', ΒΕΡΟΙΑΣ:'Βέροιας', ΕΔΕΣΣΑΣ:'Έδεσσας',
    ΝΑΟΥΣΑΣ:'Νάουσας', ΓΙΑΝΝΙΤΣΩΝ:'Γιαννιτσών', ΑΛΕΞΑΝΔΡΕΙΑΣ:'Αλεξάνδρειας',
    ΠΟΛΥΓΥΡΟΥ:'Πολυγύρου', ΑΡΝΑΙΑΣ:'Αρναίας', ΣΤΑΥΡΟΥ:'Σταυρού',
    ΗΡΑΚΛΕΙΟΥ:'Ηρακλείου', ΧΑΝΙΩΝ:'Χανίων', ΡΟΔΟΥ:'Ρόδου',
    ΑΘΗΝΩΝ:'Αθηνών', ΠΕΙΡΑΙΑΣ:'Πειραιά', ΝΙΚΑΙΑΣ:'Νίκαιας',
    ΚΟΡΥΔΑΛΛΟΥ:'Κορυδαλλού', ΚΗΦΙΣΙΑΣ:'Κηφισίας', ΜΑΡΟΥΣΙΟΥ:'Μαρουσίου',
    ΧΑΛΑΝΔΡΙΟΥ:'Χαλανδρίου', ΖΩΓΡΑΦΟΥ:'Ζωγράφου', ΓΛΥΦΑΔΑΣ:'Γλυφάδας',
    ΒΑΡΗΣ:'Βάρης', ΤΡΙΠΟΛΗΣ:'Τρίπολης', ΚΑΛΑΜΑΤΑΣ:'Καλαμάτας',
    ΜΕΣΣΗΝΗΣ:'Μεσσήνης', ΑΡΓΟΥΣ:'Άργους', ΝΑΥΠΛΙΟΥ:'Ναυπλίου',
    ΚΟΡΙΝΘΟΥ:'Κορίνθου', ΛΟΥΤΡΑΚΙΟΥ:'Λουτρακίου', ΑΜΦΙΣΣΑΣ:'Άμφισσας',
    ΛΕΒΑΔΕΙΑΣ:'Λειβαδιάς', ΑΙΓΙΟΥ:'Αιγίου', ΟΡΕΣΤΙΑΔΑΣ:'Ορεστιάδας',
    ΠΥΛΟΥ:'Πύλου', ΑΜΦΙΛΟΧΙΑΣ:'Αμφιλοχίας'
  };

  function cityTitle(tok) {
    const u = String(tok || '').toUpperCase().replace(/[^Α-Ω]/g, '');
    const dt = getData() && getData().cityTitle;
    if (dt && dt[u]) return dt[u];
    if (CITY_TITLE[u]) return CITY_TITLE[u];
    const known = cityOk(u);
    if (known && CITY_TITLE[known]) return CITY_TITLE[known];
    return u.charAt(0) + u.slice(1).toLowerCase();
  }

  // Επιστρέφει { name, official } ή null. Η υπηρεσία ανάθεσης είναι ΑΥΤΗ που στέλνει το έγγραφο: η τοπική (Καλαμαριά) είναι ο παραλήπτης και αποκλείεται.
  const HOME = /ΚΑΛΑΜΑΡΙΑ/;
  function findService(flat) {
    const T = upN(flat);
    // 1) Επίσημος κατάλογος: ονομασία υπηρεσίας μέσα στο κείμενο (αγνοεί τελείες, κενά, τόνους)
    const hits = [];
    for (const s of svcList()) {
      if (HOME.test(s.key)) continue;
      const i = T.indexOf(s.key);
      if (i >= 0) hits.push({ i, name: s.name, len: s.key.length });
    }
    if (hits.length) { hits.sort((a, b) => a.i - b.i || b.len - a.len); return { name: hits[0].name, official: true }; }
    // 2) Μορφές «ΤΜΗΜΑ ΤΡΟΧΑΙΑΣ X», «Τ.Τ. X», «ΑΣΤΥΝΟΜΙΚΟ ΤΜΗΜΑ X», «Α.Τ. X» κ.λπ.
    const patterns = [
      { re: /ΤΜΗΜΑ\s+ΤΡΟΧΑΙΑΣ\s+([Α-Ω]{3,})/gi, full: 'Τμήμα Τροχαίας' },
      { re: /Τ\s*\.\s*Τ\s*\.\s*([Α-Ω]{3,})/gi,     full: 'Τμήμα Τροχαίας' },
      { re: /\bΤΤ\s+([Α-Ω]{3,})/gi,               full: 'Τμήμα Τροχαίας' },
      { re: /ΑΣΤΥΝΟΜΙΚΟ\s+ΤΜΗΜΑ\s+([Α-Ω]{3,})/gi, full: 'Αστυνομικό Τμήμα' },
      { re: /Α\s*\.\s*Τ\s*\.\s*([Α-Ω]{3,})/gi,     full: 'Αστυνομικό Τμήμα' },
      { re: /\bΑΤ\s+([Α-Ω]{3,})/gi,               full: 'Αστυνομικό Τμήμα' },
      { re: /ΥΠΟΔΙΕΥΘΥΝΣΗ\s+ΤΡΟΧΑΙΑΣ\s+([Α-Ω]{3,})/gi, full: 'Υποδιεύθυνση Τροχαίας' },
      { re: /ΔΙΕΥΘΥΝΣΗ\s+ΤΡΟΧΑΙΑΣ\s+([Α-Ω]{3,})/gi,    full: 'Διεύθυνση Τροχαίας' }
    ];
    const found = [];
    for (const p of patterns) {
      let m;
      while ((m = p.re.exec(flat))) {
        const c = cityOk(m[1]);
        if (c) found.push({ full: p.full + ' ' + cityTitle(c), city: c, i: m.index });
      }
    }
    if (!found.length) return null;
    const sender = found.filter(r => !HOME.test(r.city)).sort((a, b) => a.i - b.i)[0];
    const pick = sender || found[0];
    // Αν υπάρχει επίσημη εγγραφή με το ίδιο κείμενο (πχ. διαφορετική ορθογραφία), προτιμάται αυτή
    const off = svcList().find(s => upN(fold0(pick.full)) === s.key);
    return { name: off ? off.name : pick.full, official: !!off, city: pick.city };
  }

  /* ---------- ΟΝΟΜΑΤΕΠΩΝΥΜΟ ---------- */

  // Λέξεις των οδηγιών του εγγράφου που δεν είναι ποτέ μέρος ονόματος («ο ιδιοκτήτης ισχυρισθεί ότι δεν είναι αυτός…»).
  const OWNER_STOP = /^(ΙΣΧΥΡΙΣ[Α-Ω]*|ΔΗΛΩΣ[Α-Ω]*|ΔΗΛΩΝ[Α-Ω]*|ΟΤΙ|ΔΕΝ|ΑΥΤΟΣ|ΟΔΗΓΟΣ|ΟΔΗΓΟΥ|ΠΑΡΑΒΑΤΗΣ|ΠΑΡΑΒΑΤΗ|ΠΕΡΙΠΤΩΣΗ|ΛΑΒΕΤΕ|ΥΠΕΥΘΥΝΗ|ΜΕΤΑΒΙΒΑΣΕΙ|ΠΑΡΑΧΩΡΗΣΕΙ|ΧΡΗΣΗ|ΟΧΗΜΑΤΟΣ|ΟΧΗΜΑ|ΠΑΡΑΠΑΝΩ|ΕΙΝΑΙ|ΤΗΝ|ΤΟΝ|ΣΤΟΝ|ΣΤΗΝ|ΚΑΤΑ|ΣΑΣ|ΝΑ|ΜΕ|ΟΠΟΙΟΝ|ΟΠΟΙΟΥ)$/;
  function nameTokenOk(t) {
    const u = String(t).toUpperCase();
    if (u.length < 3 || u.length > 16) return false;
    if (!/^[Α-Ω]+$/.test(u)) return false;
    if (PLACE_BLACKLIST.has(u)) return false;
    if (OWNER_STOP.test(u)) return false;
    if (!hasVowel(u)) return false;
    if (consonantRatio(u) > 0.85) return false;
    return true;
  }

  const LAT2GR_N = { A:'Α',B:'Β',E:'Ε',Z:'Ζ',H:'Η',I:'Ι',K:'Κ',M:'Μ',N:'Ν',O:'Ο',P:'Ρ',T:'Τ',Y:'Υ',X:'Χ' };
  const grTok = (t) => String(t).toUpperCase().replace(/[A-Z]/g, ch => LAT2GR_N[ch] || ch);
  // «ΜΑΥΡοΣ Νικόλαος του Γεωργίου»  →  { name: 'ΜΑΥΡΟΣ ΝΙΚΟΛΑΟΣ', father: 'ΓΕΩΡΓΙΟΥ', rel: 'ΤΟΥ' }
  const OWNER_FILLER = /^(ΤΟΥ|ΤΗΣ|ΠΑΡΑΠΑΝΩ|ΟΧΗΜΑΤΟΣ|ΟΧΗΜΑ|ΕΙΝΑΙ|ΑΥΤΟΥ|ΕΙΧ|ΕΙΧΕ|ΟΠΩΣ|ΠΡΟΚΥΠΤΕΙ|ΟΤΙ)$/;
  function parseOwnerSeg(seg) {
    const toks = String(seg).split(/[^Α-Ωα-ωA-Za-z]+/).filter(Boolean).map(grTok);
    const parts = []; let i = 0;
    for (; i < toks.length; i++) {
      if (!parts.length && OWNER_FILLER.test(toks[i])) continue;   // «του παραπάνω οχήματος είναι …»
      if (/^(ΤΟΥ|ΤΗΣ)$/.test(toks[i])) break;
      if (nameTokenOk(toks[i])) parts.push(toks[i]);
      else if (parts.length) break;
    }
    if (parts.length < 2) return null;
    let father = null, rel = null;
    // Το πατρώνυμο μπορεί να είναι και όνομα οδού (π.χ. ΝΙΚΟΛΑΟΥ), γι' αυτό δεν περνά από τη μαύρη λίστα τοπωνυμίων.
    const fatherOk = (t) => /^[Α-Ω]{3,16}$/.test(t) && hasVowel(t) && consonantRatio(t) <= 0.85 && !/^(ΤΟΥ|ΤΗΣ|ΚΑΙ|ΚΑΤΟΙΚΟΣ|ΚΑΤΟΙΚΟΙ|ΚΑΤΟΙΚΟ|ΟΔΟΣ|ΟΔΟΥ)$/.test(t);
    if (/^(ΤΟΥ|ΤΗΣ)$/.test(toks[i] || '') && toks[i + 1] && fatherOk(toks[i + 1])) { rel = toks[i]; father = toks[i + 1]; }
    return { name: parts.slice(0, 3).join(' '), father, rel };
  }

  // Επιστρέφει { owners: [ {name, father, rel}, … ], index } με index = θέση της λέξης «ιδιοκτήτη/ιδιοκτητών»
  function findOwner(flat) {
    const anchor = /(?:στοιχεια\s+)?[α-ω]{0,4}διοκ[α-ω]{0,12}|ανηκ(?:ει|ουν)\s+(?:στον|στην|στους)?(?:\s*\/\s*ην)?\s*[,:]?/ig;
    let m;
    while ((m = anchor.exec(flat))) {
      const from = m.index + m[0].length;
      const win = flat.slice(from, Math.min(flat.length, m.index + 330));
      const kat = win.search(/κατοικ/i);
      let region = kat > 0 ? win.slice(0, kat) : win.slice(0, 220);
      // Τέλος πρότασης («… Κωνσταντίνου. 2. Σε περίπτωση …»): ό,τι ακολουθεί δεν είναι όνομα ιδιοκτήτη.
      const se = /[Α-Ωα-ω]{5,}\.(?:\s|$)/.exec(region);
      if (se) region = region.slice(0, se.index + se[0].length - 1);
      // Διαχωρισμός ιδιοκτητών: «α) … και β) …» ή «… και …»
      let segs = region.replace(/(^|\s)[αa]\)\s*/ig, ' ').split(/\s*(?:και\s+)?[βb]\)\s*/i);
      if (segs.length === 1) {
        const k = region.search(/\sκαι\s+(?=[Α-Ωα-ωA-Za-z]{3,}\s+[Α-Ωα-ωA-Za-z]{3,})/i);
        if (k > 0) segs = [region.slice(0, k), region.slice(k).replace(/^\s*και\s+/i, '')];
      }
      // Πρόσωπο χωρίς «ΤΟΥ/ΤΗΣ + πατρώνυμο» δεν γίνεται δεκτό: προτιμάμε κενό πεδίο από λάθος όνομα («ΕΝΕΡΓΗΣΕΤΕ ΣΥΜΦΩΝΑ»).
      const owners = segs.map(parseOwnerSeg).filter(o => o && o.father).slice(0, 2);
      if (owners.length) return { owners, name: owners[0].name, patronymic: owners[0].father, index: m.index, endIndex: from + (kat > 0 ? kat : region.length) };
    }
    return findOwnerStructural(flat) || findCompany(flat);
  }

  // Δομική αναζήτηση: «ΕΠΩΝΥΜΟ Όνομα του Πατρώνυμου» οπουδήποτε στο κείμενο, όποια κι αν είναι η φράση γύρω του
  // («ανήκει στον/ην,», «κατελήφθη ο», «μισθωμένο στον», «ιδιοκτησίας»). Το επώνυμο πρέπει να είναι με κεφαλαία.
  const HEAD_STOP = /^(ΠΡΟΣΤΑΣΙΑΣ|ΥΠΟΥΡΓΕΙΟ|ΥΠΟΥΡΓΟΣ|ΠΟΛΙΤΗ|ΑΣΤΥΝΟΜ|ΔΙΕΥΘΥΝΣ|ΥΠΟΔΙΕΥΘΥΝΣ|ΤΜΗΜΑ|ΤΡΟΧΑΙΑ|ΥΠΗΡΕΣΙΑ|ΕΛΛΗΝΙΚ|ΘΕΣΣΑΛΟΝΙΚ|ΘΕΣ$|ΝΙΚΗΣ|ΚΑΛΑΜΑΡΙ|ΘΕΡΜΗ|ΔΗΜΟΚΡΑΤΙΑ|ΠΕΡΙΦΕΡΕΙΑΚ|ΜΑΚΕΔΟΝΙΑ|ΑΡΧΗΓΕΙΟ|ΥΠΟΥΡΓΕΙΟ|ΔΙΟΙΚΗΤ|ΑΜΕΣΗΣ|ΔΡΑΣΗΣ|ΑΡΜΟΔΙΟΣ|ΑΡΧ$|ΑΝΘ|ΑΣΤΥΝΟΜΟΣ|ΑΝΤΙΣΤΡΑΤΗΓΟΣ|ΥΠΟΣΤΗΡΙΞΗΣ)/;
  function findOwnerStructural(flat) {
    const re = /[Α-Ωα-ωA-Za-z]+/g; const tk = []; let m;
    while ((m = re.exec(flat))) tk.push({ t: m[0], i: m.index, e: m.index + m[0].length });
    for (let k = 2; k < tk.length - 1; k++) {
      const rel = grTok(tk[k].t);
      if (rel !== 'ΤΟΥ' && rel !== 'ΤΗΣ') continue;
      const fa = grTok(tk[k + 1].t);
      if (!(/^[Α-Ω]{3,16}$/.test(fa) && hasVowel(fa) && consonantRatio(fa) <= 0.85 && !OWNER_STOP.test(fa) && !/^(ΟΔΟΥ|ΟΔΟΣ|ΚΑΙ|ΠΟΛΙΤΗ|ΠΟΛΙΤΩΝ|ΠΡΑΞΗΣ|ΥΠΗΡΕΣΙΑΣ|ΔΙΕΥΘΥΝΣΗΣ|ΕΠΙΔΟΣΗΣ|ΠΑΡΑΒΑΣΗΣ|ΕΤΑΙΡΕΙΑΣ|ΑΔΕΙΑΣ|ΝΕΑΣ|ΠΑΡΟΥΣΑΣ|ΚΛΗΣΗΣ|ΑΠΟΦΑΣΗΣ)$/.test(fa))) continue;
      // Όνομα: 2 ή 3 λέξεις πριν το «ΤΟΥ/ΤΗΣ»
      const parts = []; let j = k - 1;
      while (j >= 0 && parts.length < 3) {
        const g = grTok(tk[j].t);
        if (!nameTokenOk(g) || OWNER_FILLER.test(g) || HEAD_STOP.test(g)) break;
        parts.unshift(g); j--;
        if (tk[j + 1].i - (j >= 0 ? tk[j].e : 0) > 4 && j >= 0 && /[.;:]/.test(flat.slice(tk[j].e, tk[j + 1].i))) break;
      }
      if (parts.length < 2) continue;
      const first = tk[k - parts.length];
      if (first.t !== first.t.toUpperCase()) {
        // Το OCR αλλοίωσε ένα γράμμα («ΚΑΝΙΟγΡΑ»): αν η ίδια λέξη υπάρχει καθαρή αλλού στο κείμενο, παίρνουμε εκείνη.
        const clean = tk.find(u => u.t.length === first.t.length && u.t === u.t.toUpperCase() &&
          Array.from(first.t).every((ch, q) => ch === ch.toUpperCase() ? grTok(ch) === grTok(u.t[q]) : true));
        if (clean) parts[0] = grTok(clean.t);
      }
      const up = (first.t.match(/[Α-ΩA-Z]/g) || []).length;
      if (!first || up < 3 || up / first.t.length < 0.75) continue;   // επώνυμο με κεφαλαία (ανεκτικότητα 1 γράμματος OCR: «ΚΑΝΙΟγΡΑ»)
      return { owners: [{ name: parts.join(' '), father: fa, rel }], name: parts.join(' '), patronymic: fa, index: Math.max(0, first.i - 120), endIndex: tk[k + 1].e };
    }
    return null;
  }
  // Νομικό πρόσωπο: «ανήκει στην εταιρεία Β. ΚΑΡΑΧΡΗΣΤΟΥ ΚΑΙ ΣΙΑ Ε.Β. που εδρεύει επί της οδού …»
  const COMPANY_RE = /(?:ανηκει|ανηκουν|ιδιοκτησιας)\s+(?:στον\s*\/\s*ην\s*,?\s*)?(?:[α-ω]{2,5}\s+)?(?:εταιρει?α|εταιρια|επιχειρηση)\s+["“”«»']?([^;]{3,90}?)["“”«»']?\s*[,"“”«»']*\s*(?:[Α-Ωα-ω]\s+)?(?:που\s+εδρευ|εδρευ|με\s+εδρα|ΑΦΜ|Α\.Φ\.Μ)/i;
  function findCompany(flat) {
    const m = COMPANY_RE.exec(flat);
    if (!m) return null;
    const name = m[1].replace(/["“”«»]/g, '').replace(/\s+/g, ' ').replace(/^[,.\s]+|[,\s]+$/g, '');
    if ((name.match(/[Α-Ω]/g) || []).length < 3) return null;
    return { owners: [{ name: grTok(name).replace(/\s+/g, ' '), father: null, rel: null, company: true }], name: grTok(name), patronymic: null, index: m.index, endIndex: m.index + m[0].length, company: true };
  }

  // Διεύθυνση κατοικίας: «κάτοικος Καλαμαριάς, οδός Φιλαδελφείας 22», «κάτοικοι Καλαμαριάς Θεσσαλονίκης, Ανδρούτσου 9»,
  // «κάτοικος Καλαμαριάς Εθν. Αντιστάσεως 12» (χωρίς κόμμα), «κατοίκου Καλαμαριάς (Κυρίλλου και Μεθοδίου 07)», «διεύθυνση κατοικίας: …».
  // Δεν στηρίζεται σε κόμμα ή στο «οδός»: βρίσκει τον τελευταίο αριθμό πριν το τέλος της φράσης και παίρνει ό,τι είναι πριν από αυτόν.
  const LATG = { A:'Α',B:'Β',E:'Ε',Z:'Ζ',H:'Η',I:'Ι',K:'Κ',M:'Μ',N:'Ν',O:'Ο',P:'Ρ',T:'Τ',Y:'Υ',X:'Χ',a:'α',e:'ε',i:'ι',k:'κ',o:'ο',p:'ρ',v:'ν',u:'υ',x:'χ' };
  const fixLat = (w) => /[Α-Ωα-ω]/.test(w) ? w.replace(/[A-Za-z]/g, ch => LATG[ch] || ch) : w;
  // Λέξεις της κεφαλίδας/παραλήπτη: αν εμφανιστούν στο «δρόμο», το αποτέλεσμα είναι διεύθυνση υπηρεσίας και όχι πολίτη.
  const ADDR_BAD = /ΔΙΕΥΘΥΝΣ|ΥΠΟΔΙΕΥΘΥΝΣ|ΤΜΗΜΑ|ΑΣΤΥΝΟΜ|ΤΡΟΧΑΙΑΣ|ΓΕΝΙΚΗ|ΠΡΟΣ$|^ΠΡΟΣ|ΥΠΗΡΕΣΙΑ|ΠΕΡΙΦΕΡΕΙΑΚ|ΘΕΣ\/ΝΙΚΗΣ/;
  // «την διεύθυνση κατοικίας του οδηγού στον οποίο…» είναι οδηγία προς τον αστυνομικό, όχι διεύθυνση.
  const ADDR_INSTR = /^(?:ια[sς]?)?\s*(?:του|της)\s+(?:οδηγου|παραβατη|οδηγων|ιδιοκτητη|οχηματος)/i;
  // «κάτοικο επί της οδού Νικοπόλεως 43, Καλαμαριά Θεσσαλονίκης, περιοχή αρμοδιότητάς σας»: πρώτα ο δρόμος με αριθμό, μετά η πόλη.
  function streetFirst(flat, orig, hasO, start) {
    const rest = flat.slice(start, start + 200);
    const hm = /^\s*\.?\s*(?:επι{1,2}\s+)?(?:της\s+)?οδ(?:ου|ος|ο)\s*(?=[Α-Ωα-ωA-Za-z])/i.exec(rest);
    if (!hm) return null;
    const bs = start + hm[0].length;
    let body = flat.slice(bs, bs + 150);
    const cut = /περιοχη|αρμοδιοτητ|(?:\d|[Α-Ωα-ω]{7,})\.\s|\s\d\)\s/i.exec(body);
    if (cut) body = body.slice(0, cut.index);
    const nm = /^(.+?)\s+(\d{1,3}(?:[-–]\d{1,3})?[Α-Ωα-ω]?)(?![0-9])\s*,?\s*(.*)$/.exec(body);
    if (!nm || !/[Α-Ωα-ωA-Za-z]{3,}/.test(nm[1])) return null;
    const o = (x, off) => hasO ? orig.slice(bs + off, bs + off + x.length) : x;
    const street = fixLat(o(nm[1], 0)).replace(/\s+/g, ' ').trim();
    const number = nm[2].replace(/[a-z]/g, ch => LATG[ch] || ch);
    let city = null;
    for (const t of (nm[3].match(/[Α-Ωα-ωA-Za-z]+/g) || [])) { const c = (t === t.toUpperCase()) ? cityOk(t) : cityKnownOnly(t); if (c) { city = (t !== t.toUpperCase() && t.toUpperCase() === c) ? t : c; break; } }
    if (!city && nm[3]) city = (nm[3].match(/[Α-Ωα-ωA-Za-z]+/) || [null])[0];
    return { city, street, number };
  }
  function findAddress(flat, ownerIndex, orig) {
    const hasO = orig && orig.length === flat.length;
    const from = ownerIndex != null ? Math.max(0, ownerIndex) : 0;
    const win = flat.slice(from, Math.min(flat.length, from + 640));
    let res = null;
    const km = /κα{1,2}τοικ(?:οι|ος|ου|ο|ων|ια|ιας)?(?![α-ω])|εδρευ[α-ω]*(?![α-ω])/ig;
    let am, hit = null;
    while ((am = km.exec(win))) {
      const after = win.slice(am.index + am[0].length, am.index + am[0].length + 40);
      if (ADDR_INSTR.test(after)) continue;
      hit = { start: from + am.index + am[0].length }; break;
    }
    if (hit) res = streetFirst(flat, orig, hasO, hit.start) || addrFrom(flat, orig, hasO, hit.start);
    else if (ownerIndex != null) {
      const dm = /διευθυνση\s+κατοικιας\s*:/i.exec(win);
      if (dm) res = addrFrom(flat, orig, hasO, from + dm.index + dm[0].length);
      else {
        const sm = win.match(/οδ(?:ος|ου|ο)\s+/i);
        if (sm && sm.index < 260) res = addrFrom(flat, orig, hasO, from + sm.index + sm[0].length, true);
      }
    } else {
      // Χωρίς ιδιοκτήτη: μόνο ρητό «κάτοικος/κάτοικοι …» σε όλο το κείμενο, ποτέ «διεύθυνση» της κεφαλίδας.
      const g = /κατοικ(?:οι|ος|ου|ων)(?![α-ω])/ig; let gm;
      while ((gm = g.exec(flat))) {
        const after = flat.slice(gm.index + gm[0].length, gm.index + gm[0].length + 40);
        if (ADDR_INSTR.test(after)) continue;
        res = addrFrom(flat, orig, hasO, gm.index + gm[0].length); break;
      }
    }
    if (res && res.street && ADDR_BAD.test(fold0(res.street).toUpperCase())) return null;
    return res;
  }
  function addrFrom(flat, orig, hasO, start, noCity) {
    const rest = flat.slice(start, Math.min(flat.length, start + 190));
    const em = /ρυθμιστικ|πινακιδα|αποφασιζ|παραβιαζ|περιοχη\s+αρμοδ|περιφερει|δικαιοδοσι|(?:^|\s)στις\s+\d|και\s+ωρα|διαπιστ|παρακαλο|\sο\s+οδηγ/i.exec(rest);
    let seg = em ? rest.slice(0, em.index) : rest;
    // Τέλος πρότασης μετά τον αριθμό («Φιλαδελφείας 22. 2. Σε περίπτωση …»): η διεύθυνση σταματά εκεί.
    const sEnd = /(?:\d|[Α-Ωα-ω]{7,})\.(?:\s|$)/.exec(seg);
    if (sEnd) seg = seg.slice(0, sEnd.index + sEnd[0].length).replace(/\.\s*$/, '');
    const toks = [];
    let boundary = false;
    for (const m of seg.matchAll(/[,;()]|[^\s,;()]+/g)) {
      if (/^[,;()]$/.test(m[0])) { boundary = true; continue; }
      toks.push({ t: m[0], o: hasO ? orig.slice(start + m.index, start + m.index + m[0].length) : m[0], b: boundary }); boundary = false;
    }
    // Αφαίρεση λέξεων-δεικτών και Τ.Κ.
    let out = [];
    for (let i = 0; i < toks.length; i++) {
      const w = toks[i].t;
      if (/^τ\.?\s?κ\.?$/i.test(w)) break;                                  // Τ.Κ. 55132 → τέλος
      if (/^(οδος|οδου|οδο|οδ\.?)$/i.test(w)) { if (out.length) { toks[i + 1] && (toks[i + 1].b = true); } continue; }
      if (/^(αρ\.?|αριθ\.?|αριθμ\.?|αριθμος|νο|ν°|no)$/i.test(w)) continue;
      out.push(toks[i]);
    }
    const NUMR = /^\d{1,3}(?:[-–]\d{1,3})?[Α-Ωα-ω]?$/;
    let ni = -1;
    for (let i = out.length - 1; i >= 1; i--) { if (NUMR.test(out[i].t) && out.slice(0, i).some(x => /[Α-Ωα-ωA-Za-z]{2,}/.test(x.t.replace(/\./g, '')))) { ni = i; break; } }
    if (ni < 1) return null;
    out = out.slice(0, ni + 1);
    // Πόλη: πριν από το πρώτο όριο (κόμμα/παρένθεση), αλλιώς γνωστές πόλεις από την αρχή
    let cityToks = [], streetToks;
    const firstB = out.findIndex((x, i) => i > 0 && x.b);
    if (!noCity && firstB > 0 && firstB < ni) { cityToks = out.slice(0, firstB); streetToks = out.slice(firstB, ni); }
    else if (!noCity) {
      let k = 0;
      while (k < ni && k < 3 && (cityKnownOnly(out[k].t) || (k === 0 && /^[Α-Ωα-ω]{4,}$/.test(out[k].t) && cityOk(out[k].t) && KNOWN_SET.has(cityOk(out[k].t))))) k++;
      cityToks = out.slice(0, k); streetToks = out.slice(k, ni);
    } else streetToks = out.slice(0, ni);
    if (!streetToks.length) { streetToks = cityToks; cityToks = []; }     // «κάτοικος Χ 5» χωρίς πόλη
    if (!streetToks.length) return null;
    const street = streetToks.map(x => fixLat(x.o)).join(' ').replace(/\s+/g, ' ').trim();
    const number = out[ni].o.replace(/[a-z]/g, ch => LATG[ch] || ch);
    let city = null;
    for (const x of cityToks) { const c = (x.t === x.t.toUpperCase()) ? cityOk(x.t) : cityKnownOnly(x.t); if (c) { city = (x.o !== x.o.toUpperCase() && x.t.toUpperCase() === c) ? x.o : c; break; } }
    if (!city && cityToks[0]) city = cityToks[0].o;
    return { city, street, number };
  }

  /* ---------- ΑΝΑ ΠΕΡΑΣΜΑ ---------- */

  function parseOne(rawText) {
    const warnings = [];
    const { flat, orig } = prepare(rawText);
    const f = {};
    let m;

    f.plate = findPlate(flat);

    m = flat.match(/(\d{1,2})\s+(ιανουαριου|φεβρουαριου|μαρτιου|απριλιου|μαιου|ιουνιου|ιουλιου|αυγουστου|σεπτεμβριου|οκτωβριου|νοεμβριου|δεκεμβριου)\s+(20\d\d)/i);
    f.docDate = m ? iso(m[1], MONTHS[m[2].toLowerCase()], m[3]) : null;
    if (!f.docDate) {
      // Μορφή «Βόλος, 07/07/2026»: η πρώτη αριθμητική ημερομηνία πριν από το «ΘΕΜΑ» (η ημερομηνία παράβασης έρχεται πάντα μετά).
      const themaAt = flat.search(/θεμα\s*:/i);
      const head = themaAt > 0 ? flat.slice(0, themaAt) : flat.slice(0, 700);
      const dm = head.match(/(?:^|[^0-9])([0-3]?[0-9])\s*\/\s*([01]?[0-9])\s*\/\s*(20[0-9]{2})(?![0-9])/);
      f.docDate = dm ? iso(dm[1], dm[2], dm[3]) : null;
    }

    const svc = findService(flat);
    f.service = svc ? svc.name : null;
    const dsv = getData();
    f.serviceOfficial = !!(svc && (svc.official || (svc.city && dsv && dsv.cities && dsv.cities.includes(svc.city))));

    m = flat.match(/αρ\S{0,2}θμ\.?\s*πρωτ\.?\s*:?\s*([0-9A-Za-zΑ-Ωα-ω]+(?:\/[0-9A-Za-zΑ-Ωα-ω]+){1,5})/i)
     || flat.match(/αρι?θ\S{0,2}\.?\s*πρωτ\.?\s*:?\s*['’΄`]?\s*([0-9A-Za-zΑ-Ωα-ω]+(?:\/[0-9A-Za-zΑ-Ωα-ω]+){1,5})/i);
    f.senderProtocol = m ? m[1] : null;

    m = flat.match(/αριθμ?\.?\s*([0-9ΟοOo]{8,14})\s+απο\s+(\d{1,2})\/(\d{1,2})\/(\d{4})\s+πραξη/i);
    f.type = /πραξη\s+βεβαιωσης/i.test(flat) ? 'Κλήση' : null;
    f.actNumber = m ? m[1].replace(/[ΟοOo]/g, '0') : null;
    f.actDate = m ? iso(m[2], m[3], m[4]) : null;

    // Ημερομηνία + ώρα παράβασης: «30/05/2026 και ώρα 16:45». Δεν απαιτείται το «στις» (το OCR το διαβάζει «συς»).
    // Τα ψηφία δέχονται τα συνηθισμένα λάθη OCR (Ο→0, Α→4, Ι→1, Β→8). Η ημερομηνία του ίδιου του εγγράφου («Βόλος, 07/07/2026») δεν ταιριάζει ποτέ εδώ, γιατί δεν ακολουθεί «ώρα».
    const NC = '[0-9ΟοOo]', dn = (x) => String(x).replace(/[ΟοOo]/g, '0');
    const tn = (x) => String(x).replace(/[ΟοOo]/g, '0').replace(/Α/g, '4').replace(/[Ιι]/g, '1').replace(/Β/g, '8');
    m = flat.match(new RegExp('(' + NC + '{1,2})\\s*[\\/.\\-]\\s*(' + NC + '{1,2})\\s*[\\/.\\-]\\s*(2' + NC + '{3})\\s*(?:και\\s*)?ωρα\\s*(' + NC + '{1,2})\\s*[:.]\\s*([0-9ΟοOoΑΙιΒ]{2})', 'i'));
    f.violationDate = m ? iso(dn(m[1]), dn(m[2]), dn(m[3])) : null;
    f.violationTime = (m && /^\d{2}$/.test(tn(m[5]))) ? String(dn(m[4])).padStart(2, '0') + ':' + tn(m[5]) : null;
    if (!f.violationDate) {
      // Έγγραφα χωρίς ώρα: «κατά τον χρόνο παράβασης, την 9/4/2026», «την ημερομηνία παράβασης 9/4/2026»
      const DT = '(' + NC + '{1,2})\\s*[\\/.\\-]\\s*(' + NC + '{1,2})\\s*[\\/.\\-]\\s*(2' + NC + '{3})';
      const dm = flat.match(new RegExp('(?:χρονο|ημερομηνια|ημερα)\\s+(?:της\\s+)?(?:διαπραξης\\s+της\\s+)?παραβασης\\s*[,:]?\\s*(?:την|στις|ητοι)?\\s*' + DT, 'i'));
      if (dm) f.violationDate = iso(dn(dm[1]), dn(dm[2]), dn(dm[3]));
    }
    if (!f.violationDate && f.actDate) { f.violationDate = f.actDate; f.vDateGuess = true; }

    f.place = findPlace(flat, orig);

    m = flat.match(/ταχυτητα\s+(\d{2,3})\s*\S{0,5}\s+αντι\s+του\s+ανωτατου\s+επιτρεπομενου\s+οριου\s+των\s+(\d{2,3})/i);
    f.speed = m ? { measured: +m[1], limit: +m[2] } : null;

    m = flat.match(/διαπιστωθηκε\s+(.+?)\s*,?\s*κατα\s+παραβαση/i);
    f.violationText = m ? m[1] : null;
    if (!f.violationText) { const vm = flat.match(/που\s+αφορα\s+(.{3,70}?)\s*\(\s*παραβαση/i); f.violationText = vm ? vm[1] : null; }

    f.article = findArticle(flat);
    m = flat.match(/κατα\s+παραβαση\s+του\s+αρθρου\s+.{1,20}?\s+του\s+Ν\.?\s*(\d{4})\//i);
    f.law = m ? m[1] : null;

    // Πρόστιμο: «διοικητικό πρόστιμο 350 ευρώ»
    m = flat.match(/προστιμο\w*\s+(?:ποσου\s+)?(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:ευρω|€)/i);
    f.fine = m ? String(m[1]).replace(',', '.').replace(/\.0+$/, '') : null;
    if (!f.type && /(?:διοικητικη\s+)?αποφαση\s+επιβολης|διοικητικη\s+αποφαση/i.test(flat)) f.type = 'Απόφαση';

    const om = findOwner(flat);
    if (om) { f.ownerFull = om.name; f.patronymic = om.patronymic; f.owners = om.owners; f.address = findAddress(flat, om.index, orig); }
    else { f.ownerFull = null; f.owners = []; f.address = findAddress(flat, null, orig); }

    const removal = /αφαιρεση\s+της\s+αδειας\s+ικανοτητας/i.test(flat) ||
                    /αφαιρεση\s+αδειας\s+οδηγησης/i.test(flat) ||
                    /αφαιρεση[^.]{0,60}αδειας/i.test(flat) ||
                    /αφαιρεσ(?:ετε|ει)[^.]{0,60}αδεια/i.test(flat);
    f.removal = {
      required: removal,
      days: removal ? parseDays(flat, warnings) : null,
      circulation: /αφαιρεση[^.]{0,200}?(πινακιδ|αδειας\s+κυκλοφοριας)/i.test(flat)
    };

    f.clauses = {
      complaint169: /169\s*π\.?\s*κ/i.test(flat) && (/απειθεια/i.test(flat) || /αρνηση\s+προσελευσης/i.test(flat)),
      payNotRequired: /δεν\s+ειναι\s+υποχρεωτικο[^)]{0,80}αποδοση/i.test(flat)
    };

    return { fields: f, warnings };
  }

  /* ---------- ΣΥΓΧΩΝΕΥΣΗ ---------- */

  function splitPasses(text) {
    const parts = String(text || '').split(/\[[^\]]*\]/g).map(x => x.trim()).filter(x => x.length > 15);
    return parts.length ? parts : [String(text || '')];
  }

  function tally(values) {
    const c = new Map();
    values.forEach((v, i) => {
      if (v === null || v === undefined || v === '') return;
      const k = typeof v === 'object' ? JSON.stringify(v) : String(v);
      const e = c.get(k) || { v, n: 0, i }; e.n++; c.set(k, e);
    });
    let best = null;
    c.forEach(e => { if (!best || e.n > best.n || (e.n === best.n && e.i < best.i)) best = e; });
    return best;
  }

  function vote(values, minVotes) {
    const t = tally(values);
    if (!t) return null;
    if (minVotes && t.n < minVotes) return null;
    return t.v;
  }

  function parseDocument(rawText) {
    const rs = splitPasses(rawText).map(parseOne);
    const F = rs.map(r => r.fields);
    const single = rs.length === 1;
    const pick = (fn, ok) => vote(F.map(fn).filter(v => v !== null && v !== undefined && (!ok || ok(v))), single ? 1 : 2);
    const f = {}, w = [];

    f.plate = pick(x => x.plate);
    if (f.plate) w.push('Πινακίδα: ' + f.plate + ' — έλεγξε οπτικά από το έγγραφο.');
    else w.push('Πινακίδα: δεν βρέθηκε. Συμπλήρωσέ τη χειροκίνητα.');

    f.docDate = pick(x => x.docDate);
    f.service = pick(x => x.service);
    f.serviceOfficial = F.some(x => x.service === f.service && x.serviceOfficial);
    if (!f.service) w.push('Υπηρεσία ανάθεσης: δεν βρέθηκε.');
    else if (getData() && !f.serviceOfficial) w.push('Υπηρεσία: ' + f.service + ' — δεν υπάρχει στον κατάλογο υπηρεσιών. Έλεγξέ την.');

    f.senderProtocol = pick(x => x.senderProtocol);
    f.type = pick(x => x.type);
    f.fine = pick(x => x.fine);
    f.actNumber = pick(x => x.actNumber);
    f.actDate = pick(x => x.actDate);

    f.violationDate = vote(F.filter(x => x.violationDate && !x.vDateGuess).map(x => x.violationDate), single ? 1 : 2);
    if (!f.violationDate) {
      f.violationDate = pick(x => x.violationDate);
      if (f.violationDate) w.push('Ημερομηνία παράβασης: εικασία από την πράξη — έλεγξέ την.');
    }
    f.violationTime = pick(x => x.violationTime);

    f.place = pick(x => x.place, p => p && p.length >= 4 && p.length <= 90);
    if (!f.place) w.push('Τόπος: δεν βρέθηκε με βεβαιότητα.');

    f.speed = pick(x => x.speed);
    f.violationText = pick(x => x.violationText, t => t && t.length <= 160);
    f.article = pick(x => x.article);
    f.law = pick(x => x.law);
    if (!f.article) w.push('Άρθρο: δεν βρέθηκε.');

    f.ownerFull = pick(x => x.ownerFull, n => n && (/(?:ΑΕΒΕ|ΑΒΕΕ|ΒΕ|ΑΕ|ΕΠΕ|ΜΕΠΕ|ΙΚΕ|ΟΕ|ΕΕ|ΕΒ|ΣΙΑ)$/.test(n.replace(/[.\s]/g, '')) || n.split(' ').every(nameTokenOk)));
    f.ownerName = f.ownerFull;
    const same = F.filter(x => x.ownerFull === f.ownerFull);
    f.address = (same.find(x => x.address && x.address.street) || same.find(x => x.address) || {}).address || null;
    f.owners = (same.find(x => x.owners && x.owners.length) || {}).owners || [];
    const isCo = !!(f.owners && f.owners[0] && f.owners[0].company);
    if (f.ownerFull) w.push((isCo ? 'Ιδιοκτήτης: εταιρεία «' : 'Ονοματεπώνυμο: ') + f.ownerFull + (isCo ? '» — έλεγξε την επωνυμία και τη νομική μορφή.' : ' — επιβεβαίωσε γράμμα προς γράμμα.'));
    else w.push('Ονοματεπώνυμο: δεν βρέθηκε με βεβαιότητα (το έγγραφο ή το OCR δεν δίνει «επώνυμο όνομα ΤΟΥ πατρώνυμο»).');
    // Το OCR μπερδεύει συχνά το Υ με Ν στο τέλος του επωνύμου («ΣΑΡΑΝΤΟΥ» -> «ΣΑΡΑΝΤΟΝ»)· επώνυμα σε -ΟΝ είναι σπάνια, οπότε μόνο προειδοποίηση (καμία αυτόματη αλλαγή).
    f.owners.forEach(o => { const sn = String(o.name || '').split(/\s+/)[0]; if (/[Α-Ω]ΟΝ$/.test(sn) && !/ΩΝ$/.test(sn)) w.push('Επώνυμο «' + sn + '» τελειώνει σε -ΟΝ — πιθανό λάθος OCR (Υ→Ν). Έλεγξέ το στο έγγραφο.'); });
    f.owners.forEach(o => { const fn = String(o.name || '').split(/\s+/)[1] || ''; if (!o.company && /(?:Ο|ΟΥ)$/.test(fn) && !/ΟΣ$/.test(fn)) w.push('Το μικρό όνομα «' + fn + '» φαίνεται σε αιτιατική/γενική (όπως στο έγγραφο: «στον …»). Αν η εφαρμογή θέλει ονομαστική, διόρθωσέ το.'); });
    if (f.owners.length > 1) w.push('Το όχημα έχει ' + f.owners.length + ' ιδιοκτήτες. Και οι δύο περάστηκαν — έλεγξε τα ονόματα.');
    if (f.ownerFull && !(f.address && f.address.street)) w.push('Διεύθυνση κατοικίας: δεν βρέθηκε.');
    else if (f.address && f.address.street) w.push('Διεύθυνση κατοικίας: έλεγξε την ορθογραφία του δρόμου (το OCR αλλοιώνει συχνά τα γράμματα).');

    const required = F.some(x => x.removal && x.removal.required);
    const days = vote(F.map(x => (x.removal && x.removal.days) || null), single ? 1 : 2);
    f.removal = { required, days: required ? days : null, circulation: F.some(x => x.removal && x.removal.circulation) };
    if (required && !days) w.push('Ημέρες αφαίρεσης: δεν βρέθηκαν.');
    rs.forEach(r => r.warnings.forEach(x => { if (/^Ημέρες:/.test(x) && !w.includes(x)) w.push(x); }));

    f.clauses = {
      complaint169: F.some(x => x.clauses && x.clauses.complaint169),
      payNotRequired: F.some(x => x.clauses && x.clauses.payNotRequired)
    };

    return { fields: f, warnings: w, passes: rs.length };
  }

  /* ---------- ΜΕΤΑΤΡΟΠΗ ΣΕ ΠΕΔΙΑ ΦΟΡΜΑΣ ---------- */

  function violationKind(text, speed) {
    const t = String(text || '');
    if (speed || /ταχυτητ/i.test(t)) return 'Υπερβολική ταχύτητα';
    if (/κτεο|τεχνικο\s+ελεγχο/i.test(t)) return 'ΚΤΕΟ';
    if (/διοδι/i.test(t)) return 'Διόδια';
    if (/σταθμευ/i.test(t)) return 'Στάθμευση';
    if (/μεθ|αλκοολ|αιθυλικ/i.test(t)) return 'Μέθη';
    return '';
  }

  function toForm(res) {
    const f = res.fields;
    const o = { notes: [], info: [] };
    if (f.plate) o.plate = f.plate.replace('-', '');
    // Στην κάρτα φαίνεται το ονοματεπώνυμο· το πατρώνυμο («ΤΟΥ …») χρησιμοποιείται στην πρόσκληση.
    const full = (ow) => ow.name + (ow.father ? ' ' + (ow.rel || 'ΤΟΥ') + ' ' + ow.father : '');
    const ows = (f.owners && f.owners.length) ? f.owners : (f.ownerFull ? [{ name: f.ownerFull, father: f.patronymic || null, rel: 'ΤΟΥ' }] : []);
    if (ows[0]) o.name = full(ows[0]);
    if (ows[1]) o.name2 = full(ows[1]);
    if (f.service) o.service = f.service;
    if (f.address && f.address.street) o.address = f.address.street + (f.address.number ? ' ' + f.address.number : '');
    if (f.address && f.address.city && !/^ΚΑΛΑΜΑΡΙΑ/.test(fold0(f.address.city).toUpperCase())) o.info.push('Πόλη κατοικίας: ' + f.address.city);
    const vt = violationKind(f.violationText, f.speed);
    if (vt) o.violationType = vt;
    if (f.removal.required) {
      if (f.removal.days) o.removalDays = f.removal.days;
      o.removalWhat = f.removal.circulation ? 'both' : 'license';
    }
    if (f.violationDate) o.vDate = f.violationDate;
    if (f.place) o.vPlace = f.place;
    if (f.article) o.vArticle = f.article.art;   // μόνο ο βασικός αριθμός (24), όχι παράγραφος
    if (f.type) o.docType = f.type;
    if (f.fine) o.fine = f.fine;
    if (f.violationTime) o.info.push('Ώρα παράβασης: ' + f.violationTime);
    if (f.clauses.complaint169) { o.endRoute = 'complaint'; o.notes.push('ΜΗΝΥΣΗ 169 Π.Κ.'); }
    if (f.clauses.payNotRequired) o.notes.push('ΑΠΟΔΟΣΗ ΧΩΡΙΣ ΠΛΗΡΩΜΗ');
    return o;
  }

  const api = { parseDocument, toForm, prepare, setData: (d) => { DATA = d; SVC_SRC = null; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OcrParser = api;
})(typeof self !== 'undefined' ? self : this);