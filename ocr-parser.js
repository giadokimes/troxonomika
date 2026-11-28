/* troxonomika - ocr-parser.js v8.1 (Patched)
   Διορθώσεις πάνω στον V8:
   - OCR pre-processing (Π.Ε.0. -> Π.Ε.Ο., ×/θ -> χ/θ, συς -> στις, 16:Α4 -> 16:44)
   - Άρθρο: αναγνώριση 2489αγ -> 24
   - Διεύθυνση: προσπέραση νομού (Καλαμαριάς Θεσσαλονίκης -> Ανδρούτσου 9)
   - Δεύτερος ιδιοκτήτης (β)
   - Ενσωμάτωση JSON υπηρεσιών για σωστή ονομασία
*/
(function (root) {
  'use strict';

  const SERVICES_JSON = [
    {"nomos":"Αττικής","kategoria":"Διεύθυνση Τροχαίας","onomasia":"Διεύθυνση Τροχαίας Αττικής"},
    {"nomos":"Αττικής","kategoria":"Τροχαία","onomasia":"Α΄ Τμήμα Τροχαίας Αυτοκινητοδρόμων Π.Α.Θ.Ε. Αττικής"},
    {"nomos":"Αττικής","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αγίου Παντελεήμονα"},
    {"nomos":"Αττικής","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ακροπόλεως"},
    {"nomos":"Αττικής","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αμπελοκήπων"},
    {"nomos":"Θεσσαλονίκης","kategoria":"Διεύθυνση Τροχαίας","onomasia":"Διεύθυνση Τροχαίας Θεσσαλονίκης"},
    {"nomos":"Θεσσαλονίκης","kategoria":"Υποδιεύθυνση Τροχαίας","onomasia":"Υποδιεύθυνση Τροχαίας Θεσσαλονίκης"},
    {"nomos":"Θεσσαλονίκης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ασπροβάλτας"},
    {"nomos":"Θεσσαλονίκης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Αυτοκινητοδρόμων Π.Α.Θ.Ε. Θεσσαλονίκης"},
    {"nomos":"Θεσσαλονίκης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Θέρμης"},
    {"nomos":"Θεσσαλονίκης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Λητής"},
    {"nomos":"Θεσσαλονίκης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Χαλκηδόνος"},
    {"nomos":"Θεσσαλονίκης","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αμπελοκήπων-Μενεμένης"},
    {"nomos":"Θεσσαλονίκης","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Λευκού Πύργου"},
    {"nomos":"Αχαΐας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Πατρών"},
    {"nomos":"Αχαΐας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Α΄ Αστυνομικό Τμήμα Πατρών"},
    {"nomos":"Αχαΐας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Γ΄ Αστυνομικό Τμήμα Πατρών"},
    {"nomos":"Τρικάλων","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Τρικάλων"},
    {"nomos":"Τρικάλων","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Τρικάλων"},
    {"nomos":"Τρικάλων","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Μετεώρων"},
    {"nomos":"Ημαθίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Βέροιας"},
    {"nomos":"Ημαθίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Βέροιας"},
    {"nomos":"Ημαθίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αλεξάνδρειας"},
    {"nomos":"Αρκαδίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Τρίπολης"},
    {"nomos":"Αρκαδίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Τρίπολης"},
    {"nomos":"Αρκαδίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Γορτυνίας"},
    {"nomos":"Βοιωτίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Λιβαδειάς"},
    {"nomos":"Βοιωτίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Λιβαδειάς"},
    {"nomos":"Βοιωτίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Αυτοκινητοδρόμων Βοιωτίας Π.Α.Θ.Ε."},
    {"nomos":"Φωκίδας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Άμφισσας - Δελφών"},
    {"nomos":"Φωκίδας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Άμφισσας - Δελφών"},
    {"nomos":"Φωκίδας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ιτέας"},
    {"nomos":"Αιτωλοακαρνανίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Μεσολογγίου"},
    {"nomos":"Αιτωλοακαρνανίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Μεσολογγίου"},
    {"nomos":"Αργολίδας","kategoria":"Υποδιεύθυνση Αστυνομίας","onomasia":"Υποδιεύθυνση Αστυνομίας Άργους - Μυκηνών"},
    {"nomos":"Άρτας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Άρτας"},
    {"nomos":"Άρτας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Άρτας"},
    {"nomos":"Γρεβενών","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Γρεβενών"},
    {"nomos":"Γρεβενών","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Γρεβενών"},
    {"nomos":"Δράμας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Δράμας"},
    {"nomos":"Δράμας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Δράμας"},
    {"nomos":"Δωδεκανήσου","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ρόδου"},
    {"nomos":"Δωδεκανήσου","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κω"},
    {"nomos":"Έβρου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αλεξανδρούπολης"},
    {"nomos":"Έβρου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ορεστιάδας"},
    {"nomos":"Ευβοίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Χαλκίδας"},
    {"nomos":"Ευβοίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Χαλκίδας"},
    {"nomos":"Ευρυτανίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Καρπενησίου"},
    {"nomos":"Ζακύνθου","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ζακύνθου"},
    {"nomos":"Ζακύνθου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ζακύνθου"},
    {"nomos":"Ηλείας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Πύργου"},
    {"nomos":"Ηλείας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Πύργου"},
    {"nomos":"Ηρακλείου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Α΄ Αστυνομικό Τμήμα Ηρακλείου"},
    {"nomos":"Θεσπρωτίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ηγουμενίτσας"},
    {"nomos":"Ιωαννίνων","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ιωαννίνων"},
    {"nomos":"Ιωαννίνων","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ιωαννίνων"},
    {"nomos":"Καβάλας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Καβάλας"},
    {"nomos":"Καβάλας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Καβάλας"},
    {"nomos":"Καρδίτσας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Καρδίτσας"},
    {"nomos":"Καρδίτσας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Καρδίτσας"},
    {"nomos":"Καστοριάς","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Καστοριάς"},
    {"nomos":"Καστοριάς","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Καστοριάς"},
    {"nomos":"Κέρκυρας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κέρκυρας"},
    {"nomos":"Κέρκυρας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Κέρκυρας"},
    {"nomos":"Κεφαλληνίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αργοστολίου"},
    {"nomos":"Κιλκίς","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κιλκίς"},
    {"nomos":"Κιλκίς","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Κιλκίς"},
    {"nomos":"Κοζάνης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κοζάνης"},
    {"nomos":"Κοζάνης","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Κοζάνης"},
    {"nomos":"Κορινθίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κορίνθου"},
    {"nomos":"Κορινθίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Κορίνθου"},
    {"nomos":"Κυκλάδων","kategoria":"Υποδιεύθυνση Αστυνομίας","onomasia":"Υποδιεύθυνση Αστυνομίας Μυκόνου"},
    {"nomos":"Λακωνίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Σπάρτης"},
    {"nomos":"Λακωνίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Σπάρτης"},
    {"nomos":"Λάρισας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Λάρισας"},
    {"nomos":"Λάρισας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Λάρισας"},
    {"nomos":"Λασιθίου","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Αγίου Νικολάου"},
    {"nomos":"Λασιθίου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αγίου Νικολάου"},
    {"nomos":"Λέσβου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Μυτιλήνης"},
    {"nomos":"Λευκάδας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Λευκάδας"},
    {"nomos":"Μαγνησίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Βόλου"},
    {"nomos":"Μεσσηνίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Καλαμάτας"},
    {"nomos":"Μεσσηνίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Καλαμάτας"},
    {"nomos":"Ξάνθης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ξάνθης"},
    {"nomos":"Ξάνθης","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ξάνθης"},
    {"nomos":"Πέλλας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Έδεσσας"},
    {"nomos":"Πέλλας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Έδεσσας"},
    {"nomos":"Πιερίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κατερίνης"},
    {"nomos":"Πιερίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Κατερίνης"},
    {"nomos":"Πρέβεζας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Πρέβεζας"},
    {"nomos":"Πρέβεζας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Πρέβεζας"},
    {"nomos":"Ρεθύμνου","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ρεθύμνου"},
    {"nomos":"Ρεθύμνου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ρεθύμνου"},
    {"nomos":"Ροδόπης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κομοτηνής"},
    {"nomos":"Ροδόπης","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Κομοτηνής"},
    {"nomos":"Σάμου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Σάμου"},
    {"nomos":"Σερρών","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Σερρών"},
    {"nomos":"Σερρών","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Σερρών"},
    {"nomos":"Φθιώτιδας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Λαμίας"},
    {"nomos":"Φθιώτιδας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Λαμίας"},
    {"nomos":"Φλώρινας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Φλώρινας"},
    {"nomos":"Φλώρινας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Φλώρινας"},
    {"nomos":"Χαλκιδικής","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Πολύγυρου"},
    {"nomos":"Χαλκιδικής","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Πολυγύρου"},
    {"nomos":"Χανίων","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Χανίων"},
    {"nomos":"Χανίων","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Χανίων"},
    {"nomos":"Χίου","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Χίου"},
    {"nomos":"Χίου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Χίου"}
  ];

  function prepare(text) {
    let cleaned = String(text || '').replace(/\[[^\]]*\]/g, ' ');
    // OCR Fixes
    cleaned = cleaned.replace(/Π\.Ε\.0\./gi, 'Π.Ε.Ο.')
                     .replace(/×\/θ/gi, 'χ/θ')
                     .replace(/συς\s+/gi, 'στις ')
                     .replace(/(\d{2}):[A-ZΑ-Ω](\d)/gi, (m, p1, p2) => p1 + ':4' + p2);
                     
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

  const MONTHS = { ιανουαριου:1, φεβρουαριου:2, μαρτιου:3, απριλιου:4, μαιου:5, ιουνιου:6, ιουλιου:7, αυγουστου:8, σεπτεμβριου:9, οκτωβριου:10, νοεμβριου:11, δεκεμβριου:12 };

  function lev(a, b) { if (a === b) return 0; const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let prev = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); } prev = cur; } return prev[n]; }

  function hasVowel(s) { return /[ΑΕΙΟΥΩ]/.test(s); }
  function consonantRatio(s) { const L = [...s].filter(c => /[Α-ΩA-Z]/.test(c)); if (!L.length) return 1; const v = L.filter(c => /[ΑΕΙΟΥΩ]/.test(c)).length; return 1 - v / L.length; }

  const KNOWN_PLACES = ['ΒΟΛΟΥ','ΒΟΛΟ','ΛΑΡΙΣΑΣ','ΛΑΡΙΣΑ','ΛΑΜΙΑΣ','ΛΑΜΙΑ','ΚΑΛΑΜΑΡΙΑΣ','ΚΑΛΑΜΑΡΙΑ','ΘΕΣΣΑΛΟΝΙΚΗΣ','ΘΕΣΣΑΛΟΝΙΚΗ','ΑΘΗΝΩΝ','ΑΘΗΝΑ','ΠΕΙΡΑΙΑΣ','ΠΕΙΡΑΙΑ','ΧΑΝΙΩΝ','ΧΑΝΙΑ','ΗΡΑΚΛΕΙΟΥ','ΗΡΑΚΛΕΙΟ','ΡΟΔΟΥ','ΡΟΔΟΣ','ΙΩΑΝΝΙΝΩΝ','ΙΩΑΝΝΙΝΑ','ΑΡΤΑΣ','ΑΡΤΑ','ΠΡΕΒΕΖΑΣ','ΠΡΕΒΕΖΑ','ΞΑΝΘΗΣ','ΞΑΝΘΗ','ΚΟΜΟΤΗΝΗΣ','ΚΟΜΟΤΗΝΗ','ΡΟΔΟΠΗΣ','ΡΟΔΟΠΗ','ΕΒΡΟΥ','ΕΒΡΟΣ','ΔΡΑΜΑΣ','ΔΡΑΜΑ','ΚΑΒΑΛΑΣ','ΚΑΒΑΛΑ','ΣΕΡΡΩΝ','ΣΕΡΡΕΣ','ΚΙΛΚΙΣ','ΘΕΣΠΡΩΤΙΑΣ','ΘΕΣΠΡΩΤΙΑ','ΜΑΓΝΗΣΙΑΣ','ΜΑΓΝΗΣΙΑ','ΠΙΕΡΙΑΣ','ΠΙΕΡΙΑ','ΚΑΡΔΙΤΣΑΣ','ΚΑΡΔΙΤΣΑ','ΤΡΙΚΑΛΩΝ','ΤΡΙΚΑΛΑ','ΓΡΕΒΕΝΩΝ','ΓΡΕΒΕΝΑ','ΚΟΖΑΝΗΣ','ΚΟΖΑΝΗ','ΦΛΩΡΙΝΑΣ','ΦΛΩΡΙΝΑ','ΚΑΣΤΟΡΙΑΣ','ΚΑΣΤΟΡΙΑ','ΛΗΤΗΣ','ΛΗΤΗ','ΘΕΡΜΗΣ','ΘΕΡΜΗ','ΧΑΛΚΗΔΟΝΑΣ','ΧΑΛΚΗΔΟΝΑ','ΑΣΠΡΟΒΑΛΤΑΣ','ΑΣΠΡΟΒΑΛΤΑ','ΜΟΥΔΑΝΙΩΝ','ΜΟΥΔΑΝΙΑ','ΤΟΥΜΠΑΣ','ΤΟΥΜΠΑ','ΚΑΣΣΑΝΔΡΕΙΑΣ','ΚΑΣΣΑΝΔΡΕΙΑ','ΤΗΝΟΥ','ΤΗΝΟΣ','ΧΑΛΚΙΔΙΚΗΣ','ΧΑΛΚΙΔΙΚΗ','ΠΑΘΕ','ΕΙΣΑΓΓΕΛΙΑ','ΝΙΚΑΙΑΣ','ΝΙΚΑΙΑ','ΚΟΡΥΔΑΛΛΟΥ','ΚΟΡΥΔΑΛΛΟΣ','ΚΗΦΙΣΙΑΣ','ΚΗΦΙΣΙΑ','ΜΑΡΟΥΣΙΟΥ','ΜΑΡΟΥΣΙ','ΧΑΛΑΝΔΡΙΟΥ','ΧΑΛΑΝΔΡΙ','ΖΩΓΡΑΦΟΥ','ΖΩΓΡΑΦΟ','ΝΕΑΣΜΥΡΝΗΣ','ΓΛΥΦΑΔΑΣ','ΓΛΥΦΑΔΑ','ΒΑΡΗΣ','ΑΜΦΙΛΟΧΙΑΣ','ΠΥΛΟΥ','ΠΥΛΟΣ','ΤΡΙΠΟΛΗΣ','ΤΡΙΠΟΛΗ','ΚΑΛΑΜΑΤΑΣ','ΚΑΛΑΜΑΤΑ','ΜΕΣΣΗΝΗΣ','ΑΡΓΟΥΣ','ΝΑΥΠΛΙΟΥ','ΚΟΡΙΝΘΟΥ','ΛΟΥΤΡΑΚΙΟΥ','ΑΜΦΙΣΣΑΣ','ΛΕΒΑΔΕΙΑΣ','ΑΙΓΙΟΥ','ΟΡΕΣΤΙΑΔΑΣ','ΒΕΡΟΙΑΣ','ΕΔΕΣΣΑΣ','ΝΑΟΥΣΑΣ','ΓΙΑΝΝΙΤΣΩΝ','ΑΛΕΞΑΝΔΡΕΙΑΣ','ΚΙΛΚΙΣ','ΠΟΛΥΓΥΡΟΥ','ΑΡΝΑΙΑΣ','ΣΤΑΥΡΟΥ','ΑΣΣΗΡΟΥ'];
  const KNOWN_SET = new Set(KNOWN_PLACES);
  const PLACE_BLACKLIST = new Set(['ΙΔΙΟΚΤΗΤΗ','ΙΔΙΟΚΤΗ','ΟΔΟΣ','ΟΔΟΥ','ΚΑΤΟΙΚΟΣ','ΚΑΤΟΙΚΩΝ','ΚΑΤΟΙΚΙΑΣ','ΠΕΡΙΦΕΡΕΙΑ','ΔΙΚΑΙΟΔΟΣΙΑΣ','ΑΥΤΟΚΙΝΗΤΟΥ','ΑΥΤΟΚΙΝΗΤΟ','ΙΧΕ','ΙΧΕΓ','ΑΡΙΘ','ΑΡΙΘΜ','ΑΡΙΘΜΟ','ΠΡΑΞΗ','ΚΛΗΣΗ','ΟΔΗΓΟΣ','ΟΔΗΓΟΥ','ΟΔΗΓΟ','ΙΣΧΥΡΙΣΤΕΙ','ΔΗΛΩΣΗ','ΔΗΛΩΣΗΣ','ΥΠΕΥΘΥΝΗ','ΠΡΟΣΚΛΗΣΗ','ΠΑΡΑΒΑΤΗ','ΠΑΡΑΒΑΤΗΣ','ΠΑΡΑΒΑΣΗΣ','ΠΑΡΑΒΑΣΗ','ΥΠΟΓΡΑΦΟΝΤΑ','ΕΝΣΤΑΣΕΩΣ','ΠΡΟΘΕΣΜΙΑΣ','ΠΡΟΘΕΣΜΙΑ','ΗΜΕΡΟΜΗΝΙΑ','ΗΜΕΡΟΜΗΝΙΑΣ','ΒΕΒΑΙΩΣΗΣ','ΒΕΒΑΙΩΣΗ','ΔΙΑΠΙΣΤΩΣΗΣ','ΤΑΧΥΤΗΤΑ','ΤΑΧΥΤΗΤΑΣ','ΟΡΙΟΥ','ΟΡΙΟ','ΑΝΩΤΑΤΟΥ','ΕΠΙΤΡΕΠΟΜΕΝΟΥ','ΕΠΙΤΡΕΠΟΜΕΝΗ','ΝΙΚΟΛΑΟΥ','ΝΙΚΟΛΑΟ','ΝΙΚΟΛΑΟΣ','ΜΕ','ΤΗΝ','ΤΟΝ','ΤΟΥ','ΤΗΣ','ΑΠΟ','ΚΑΙ','ΔΕ','ΓΙΑ','ΜΕΤΑ','ΠΡΙΝ','ΕΦΟΣΟΝ','ΔΙΑΦΟΡΕΤΙΚΑ','ΛΟΓΙΖΕΤΑΙ','ΕΙΝΑΙ','ΠΩΣ','ΔΕΝ','ΟΤΙ','ΠΟΥ','ΠΟΣ','ΠΟΙΟΣ','ΗΤΑΝ','ΚΑΤΑ','ΧΡΟΝΟ','ΣΤΗ','ΣΤΗΝ','ΣΤΟΝ','ΣΤΟ','ΣΕ','ΣΑΣ','ΜΑΣ','ΣΟΥ','ΜΟΥ','ΔΙΑ','ΔΙΑΣΤΗΜΑ','ΔΙΑΣΤΑΣΗ','ΔΙΑΣΗ','ΕΝΑΛΛΑΚΤΙΚΗ','ΣΕΛΙΔΑ','ΚΕΦΑΛΙΔΑ','ΠΑΡΑΓΡΑΦΟΣ','ΤΜΗΜΑ','ΤΡΟΧΑΙΑΣ','ΑΣΤΥΝΟΜΙΚΟ','ΔΙΕΥΘΥΝΣΗ','ΥΠΟΔΙΕΥΘΥΝΣΗ','ΑΡΧΗΓΕΙΟ','ΕΛΛΗΝΙΚΗ','ΔΗΜΟΚΡΑΤΙΑ','ΠΡΟΣ','ΘΕΜΑ','ΣΧΕΤ','ΑΝΤΙΤΥΠΑ','ΕΚΘΕΣΗ','ΑΦΑΙΡΕΣΗ']);
  const SUFFIX_OK = /(ΑΣ|ΟΥ|ΗΣ|ΩΝ|ΕΩΣ|ΑΔΑΣ|ΙΝΩΝ|ΕΣ|Α|Ο|Η|Ω)$/;

  function cityOk(tok) { const t = String(tok || '').toUpperCase().replace(/[^Α-ΩA-Z]/g, ''); if (t.length < 3 || t.length > 16) return null; if (PLACE_BLACKLIST.has(t)) return null; if (!hasVowel(t)) return null; if (KNOWN_SET.has(t)) return t; for (const k of KNOWN_PLACES) { if (Math.abs(k.length - t.length) <= 2 && lev(k, t) <= 2) return k; } if (t.length >= 4 && consonantRatio(t) < 0.8 && SUFFIX_OK.test(t)) return t; return null; }
  function cityKnownOnly(tok) { const t = String(tok || '').toUpperCase().replace(/[^Α-ΩA-Z]/g, ''); if (t.length < 4 || t.length > 16 || PLACE_BLACKLIST.has(t)) return null; if (KNOWN_SET.has(t)) return t; if (t.length >= 6) { for (const k of KNOWN_PLACES) { if (Math.abs(k.length - t.length) <= 1 && lev(k, t) <= 1) return k; } } return null; }

  /* ---------- ΠΙΝΑΚΙΔΑ ---------- */
  const PLATE_LETTERS = 'ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ';
  const LAT2GR = { A:'Α',B:'Β',E:'Ε',Z:'Ζ',H:'Η',I:'Ι',K:'Κ',M:'Μ',N:'Ν',O:'Ο',P:'Ρ',T:'Τ',Y:'Υ',X:'Χ' };
  const DIG2LET = { '0':'Ο','1':'Ι','2':'Ζ','8':'Β' };
  const LET2DIG = { 'Ο':'0','O':'0','Ι':'1','I':'1','L':'1','|':'1','Ζ':'2','Z':'2','Β':'8','B':'8','S':'5' };
  function fixLetter(c) { c = c.toUpperCase(); c = LAT2GR[c] || DIG2LET[c] || c; return PLATE_LETTERS.includes(c) ? c : null; }
  function fixDigit(c) { if (/\d/.test(c)) return c; return LET2DIG[c.toUpperCase()] || null; }
  function fixPlate(a, b) { const L = [...a].map(fixLetter), D = [...b].map(fixDigit); if (L.includes(null) || D.includes(null)) return null; return L.join('') + '-' + D.join(''); }
  function plateCandidate(raw) { const s = String(raw || '').toUpperCase().replace(/[‐‑‒–—−]/g, '-').replace(/\s+/g, ''); const m = s.match(/([Α-ΩA-Z0-9]{3})-?([Α-ΩA-Z0-9]{4})/); if (!m) return null; return fixPlate(m[1], m[2]); }
  function findPlate(flat) {
    const anchors = [/υπ\s*['’΄`]?\s*αριθ\.?\s*/ig,/αριθ\.?\s*κυκλοφοριας\s*/ig,/οδηγος\s+του\s+υπ\.?\s*αριθ\.?\s*/ig];
    for (const re of anchors) { let a; while ((a = re.exec(flat))) { const tail = flat.slice(a.index + a[0].length, Math.min(flat.length, a.index + a[0].length + 40)); const m = tail.match(/^\s*([Α-ΩA-Z0-9]{3})\s*[-‐‑‒–—]?\s*([Α-ΩA-Z0-9]{4})(?![0-9Α-ΩA-Z])/i); if (m) { const p = plateCandidate(m[1] + '-' + m[2]); if (p) return p; } } }
    let m; const dashed = /(?<![A-Za-zΑ-Ωα-ω0-9])([Α-ΩA-Z]{3})\s*[-‐‑‒–—]\s*([0-9]{4})(?![0-9])/g;
    while ((m = dashed.exec(flat))) { const p = plateCandidate(m[1] + '-' + m[2]); if (p) return p; }
    const plain = /(?<![A-Za-zΑ-Ωα-ω0-9])([Α-ΩA-Z]{3})\s?([0-9]{4})(?![A-Za-zΑ-Ωα-ω0-9])/g;
    while ((m = plain.exec(flat))) { const p = plateCandidate(m[1] + '-' + m[2]); if (p) return p; }
    return null;
  }

  /* ---------- ΗΜΕΡΕΣ ΑΦΑΙΡΕΣΗΣ ---------- */
  const DAY_WORDS = { μια:1, δυο:2, τρεις:3, τρια:3, τεσσερις:4, τεσσερα:4, πεντε:5, εξι:6, επτα:7, εφτα:7, οκτω:8, οχτω:8, εννια:9, εννεα:9, δεκα:10, δεκαπεντε:15, δεκαεξι:16, δεκαεπτα:17, δεκαοκτω:18, δεκαεννια:19, εικοσι:20, τριαντα:30, σαραντα:40, πενηντα:50, εξηντα:60, εβδομηκοντα:70, εβδομηκοσι:70, ογδοντα:80, ογδοηκοσι:80, ενενηντα:90, εκατο:100, εκατον:100, διακοσιες:200, πεντακοσιες:500 };
  const DAY_RE = Object.keys(DAY_WORDS).sort((a, b) => b.length - a.length).join('|'); const GAP = '[\\s,;:.()]*';
  function parseDays(flat, warnings) {
    const reAlone = new RegExp('(' + DAY_RE + ')' + GAP + '(?:\\([^)]{0,8}\\))?' + GAP + 'ημερ', 'i');
    let m = flat.match(reAlone);
    if (!m) { const reWord = new RegExp('(?:χρονικο|χρονο)' + GAP + '(?:διαστημα|διαστη|διασ|διαση)' + GAP + '(' + DAY_RE + ')' + GAP + '(?:\\([^)]{0,8}\\))?' + GAP + 'ημερ', 'i'); m = flat.match(reWord); }
    if (!m) { warnings.push('Ημέρες αφαίρεσης: δεν βρέθηκε ολογράφως διάρκεια.'); return null; }
    const days = DAY_WORDS[m[1].toLowerCase()] || null;
    const par = flat.slice(m.index).match(/\((\d{1,3})\)/);
    if (days && par && +par[1] !== days) { warnings.push('Ημέρες: ολογράφως ' + days + ', στην παρένθεση ' + par[1] + '. Κρατήθηκαν ' + days + ' — επιβεβαίωσε.'); }
    return days;
  }

  /* ---------- ΤΟΠΟΣ ---------- */
  function cleanKm(s) { return String(s).replace(/[οΟoO]/g, '0').replace(/[Iιl|]/g, '1').replace(/\s+/g, ''); }
  const ROAD_RE = /(?<![Α-Ωα-ωA-Za-z])(Π\.?\s*[ΕE]\.?\s*[ΟO]\.?|Ν\.?\s*[ΕE]\.?\s*[ΟO]\.?(?:\s*[ΑA]\.?\s*Κ\.?)?|Π\.?\s*[ΑA]\.?\s*Θ\.?\s*[ΕE]\.?|[ΕE]\.?\s*[ΟO]\.?|[ΑA]\.?\s*[ΜM]\.?|Θ\.?\s*[ΑA]\.?|[ΟO]\.?\s*[ΑA]\.?)(?![Α-Ωα-ωA-Za-z])/;
  const ROAD_NAMES = [[/^ΠΕΟ$/, 'Π.Ε.Ο.'], [/^ΝΕΟΑΚ$/, 'Ν.Ε.Ο.Α.Κ.'], [/^ΝΕΟ$/, 'Ν.Ε.Ο.'], [/^ΠΑΘΕ$/, 'Π.Α.Θ.Ε.'], [/^ΕΟ$/, 'Ε.Ο.'], [/^ΑΜ$/, 'Α.Μ.'], [/^ΘΑ$/, 'Θ.Α.'], [/^ΟΑ$/, 'Ο.Α.']];
  const LAT_TO_GR = { E: 'Ε', O: 'Ο', A: 'Α', M: 'Μ' };
  function roadName(raw) { const k = String(raw).replace(/[\s.]+/g, '').replace(/[EOAM]/g, ch => LAT_TO_GR[ch]); const r = ROAD_NAMES.find(x => x[0].test(k)); return r ? r[1] : ''; }
  function tone(flat, orig, str) { const p = flat.indexOf(str); return (p >= 0 && orig && orig.length === flat.length) ? orig.slice(p, p + str.length) : str; }
  
  function findPlace(flat, orig) {
    const plusM = flat.match(/(\d{1,3})\s*\+\s*(\d{2,3})/);
    const spaceM = !plusM && flat.match(/(\d{1,3})\s+(\d{2,3})\s*χ\s*[\/ήη|]?\s*θ/i);
    const kmM = !plusM && !spaceM && flat.match(/(\d{1,3})\s*(?:ο|η|°)?\s*χλμ/i);
    const anchor = plusM || spaceM || kmM;
    if (!anchor) {
      const st = flat.match(/(?:στην|στη|επι\s+της|επι)\s+(?:οδ(?:ος|ου|ο)?|λεωφ(?:ορου|ορος)?)\s+([Α-Ωα-ωA-Za-z]{3,}(?:\s+[Α-Ωα-ωA-Za-z]{3,}){0,4}?)\s+(\d{1,3}[Α-Ωα-ω]?)(?![0-9])/i);
      return st ? tone(flat, orig, st[1].trim()) + ' ' + st[2] : null;
    }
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
    if (!road && cities.length === 0) return null;
    return result;
  }

  /* ---------- ΑΡΘΡΟ ---------- */
  function buildArticle(art, par, per) { if (!art || +art > 150) return null; return { raw: art + (par ? '§' + par : '') + (per || ''), art: String(art), par: par || null, per: per || null, short: art + (par ? '§' + par : '') + (per || '') }; }
  
  function findArticle(flat) {
    let m = flat.match(/αρθρου\s+(\d{1,3})\s*(?:παρ\.?\s*|περ\.?\s*|[§ςσξβ$S5]\s*)?(\d{1,2})?\s*(?:περ\.?\s*)?([α-ω]{1,3})?/i);
    if (m && m[1]) { const r = buildArticle(m[1], m[2], m[3]); if (r) return r; }
    m = flat.match(/(?<![0-9])(\d{1,3})\s*(?:παρ\.?\s*|περ\.?\s*|[§ςβ]\s*)(\d{1,2})\s*(?:περ\.?\s*)?([α-ω]{1,3})(?![α-ω])/i);
    if (m && m[1]) { const r = buildArticle(m[1], m[2], m[3]); if (r) return r; }
    // NEW: 2489αγ -> Άρθρο 24, Παρ 89, Εδ αγ
    m = flat.match(/\b(\d{2})(\d{2})([α-ω]{2,3})\b/i);
    if (m && +m[1] <= 150) { return buildArticle(m[1], m[2], m[3]); }
    return null;
  }

  /* ---------- ΥΠΗΡΕΣΙΑ ΑΝΑΘΕΣΗΣ ---------- */
  const CITY_TITLE = { ΒΟΛΟΥ:'Βόλου', ΒΟΛΟ:'Βόλου', ΛΑΡΙΣΑΣ:'Λάρισας', ΛΑΡΙΣΑ:'Λάρισας', ΛΑΜΙΑΣ:'Λαμίας', ΚΑΛΑΜΑΡΙΑΣ:'Καλαμαριάς', ΚΑΛΑΜΑΡΙΑ:'Καλαμαριάς', ΘΕΣΣΑΛΟΝΙΚΗΣ:'Θεσσαλονίκης', ΘΕΡΜΗΣ:'Θέρμης', ΘΕΡΜΗ:'Θέρμης', ΛΗΤΗΣ:'Λητής', ΛΗΤΗ:'Λητής', ΓΡΕΒΕΝΩΝ:'Γρεβενών', ΧΑΛΚΗΔΟΝΑΣ:'Χαλκηδόνας', ΧΑΛΚΗΔΟΝΑ:'Χαλκηδόνας', ΑΣΠΡΟΒΑΛΤΑΣ:'Ασπροβάλτας', ΜΟΥΔΑΝΙΩΝ:'Μουδανιών', ΤΟΥΜΠΑΣ:'Τούμπας', ΚΑΣΣΑΝΔΡΕΙΑΣ:'Κασσάνδρειας', ΤΗΝΟΥ:'Τήνου', ΧΑΛΚΙΔΙΚΗΣ:'Χαλκιδικής', ΜΑΓΝΗΣΙΑΣ:'Μαγνησίας', ΦΘΙΩΤΙΔΑΣ:'Φθιώτιδας', ΠΙΕΡΙΑΣ:'Πιερίας', ΚΑΡΔΙΤΣΑΣ:'Καρδίτσας', ΤΡΙΚΑΛΩΝ:'Τρικάλων', ΚΟΖΑΝΗΣ:'Κοζάνης', ΦΛΩΡΙΝΑΣ:'Φλώρινας', ΚΑΣΤΟΡΙΑΣ:'Καστοριάς', ΙΩΑΝΝΙΝΩΝ:'Ιωαννίνων', ΑΡΤΑΣ:'Άρτας', ΠΡΕΒΕΖΑΣ:'Πρέβεζας', ΘΕΣΠΡΩΤΙΑΣ:'Θεσπρωτίας', ΞΑΝΘΗΣ:'Ξάνθης', ΚΟΜΟΤΗΝΗΣ:'Κομοτηνής', ΡΟΔΟΠΗΣ:'Ροδόπης', ΕΒΡΟΥ:'Έβρου', ΔΡΑΜΑΣ:'Δράμας', ΚΑΒΑΛΑΣ:'Καβάλας', ΣΕΡΡΩΝ:'Σερρών', ΚΙΛΚΙΣ:'Κιλκίς', ΒΕΡΟΙΑΣ:'Βέροιας', ΕΔΕΣΣΑΣ:'Έδεσσας', ΝΑΟΥΣΑΣ:'Νάουσας', ΓΙΑΝΝΙΤΣΩΝ:'Γιαννιτσών', ΑΛΕΞΑΝΔΡΕΙΑΣ:'Αλεξάνδρειας', ΠΟΛΥΓΥΡΟΥ:'Πολυγύρου', ΑΡΝΑΙΑΣ:'Αρναίας', ΣΤΑΥΡΟΥ:'Σταυρού', ΗΡΑΚΛΕΙΟΥ:'Ηρακλείου', ΧΑΝΙΩΝ:'Χανίων', ΡΟΔΟΥ:'Ρόδου', ΑΘΗΝΩΝ:'Αθηνών', ΠΕΙΡΑΙΑΣ:'Πειραιά', ΝΙΚΑΙΑΣ:'Νίκαιας', ΚΟΡΥΔΑΛΛΟΥ:'Κορυδαλλού', ΚΗΦΙΣΙΑΣ:'Κηφισίας', ΜΑΡΟΥΣΙΟΥ:'Μαρουσίου', ΧΑΛΑΝΔΡΙΟΥ:'Χαλανδρίου', ΖΩΓΡΑΦΟΥ:'Ζωγράφου', ΓΛΥΦΑΔΑΣ:'Γλυφάδας', ΒΑΡΗΣ:'Βάρης', ΤΡΙΠΟΛΗΣ:'Τρίπολης', ΚΑΛΑΜΑΤΑΣ:'Καλαμάτας', ΜΕΣΣΗΝΗΣ:'Μεσσήνης', ΑΡΓΟΥΣ:'Άργους', ΝΑΥΠΛΙΟΥ:'Ναυπλίου', ΚΟΡΙΝΘΟΥ:'Κορίνθου', ΛΟΥΤΡΑΚΙΟΥ:'Λουτρακίου', ΑΜΦΙΣΣΑΣ:'Άμφισσας', ΛΕΒΑΔΕΙΑΣ:'Λειβαδιάς', ΑΙΓΙΟΥ:'Αιγίου', ΟΡΕΣΤΙΑΔΑΣ:'Ορεστιάδας', ΠΥΛΟΥ:'Πύλου', ΑΜΦΙΛΟΧΙΑΣ:'Αμφιλοχίας' };
  function cityTitle(tok) { const u = String(tok || '').toUpperCase().replace(/[^Α-Ω]/g, ''); if (CITY_TITLE[u]) return CITY_TITLE[u]; const known = cityOk(u); if (known && CITY_TITLE[known]) return CITY_TITLE[known]; return u.charAt(0) + u.slice(1).toLowerCase(); }

  function findService(flat) {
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
        if (c) found.push({ full: p.full + ' ' + cityTitle(c), city: c });
      }
    }
    if (!found.length) return null;
    const sender = found.find(r => !/ΚΑΛΑΜΑΡΙΑ/.test(r.city));
    const svcName = (sender || found[0]).full;
    
    // Map to JSON
    const fName = svcName.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const hit = SERVICES_JSON.find(s => s.onomasia.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'') === fName);
    if (hit) return hit.onomasia;

    return svcName;
  }

  /* ---------- ΟΝΟΜΑΤΕΠΩΝΥΜΟ ---------- */
  function nameTokenOk(t) {
    const u = String(t).toUpperCase();
    if (u.length < 3 || u.length > 16) return false;
    if (!/^[Α-Ω]+$/.test(u)) return false;
    if (PLACE_BLACKLIST.has(u)) return false;
    if (!hasVowel(u)) return false;
    if (consonantRatio(u) > 0.85) return false;
    return true;
  }

  function findOwner(flat) {
    const anchor = /(?:στοιχεια\s+)?[α-ω]{0,4}διοκ[α-ω]{0,12}/ig;
    let m;
    while ((m = anchor.exec(flat))) {
      const tail = flat.slice(m.index + m[0].length, Math.min(flat.length, m.index + 220));
      const toks = tail.split(/[^Α-Ωα-ω]+/).filter(Boolean).map(s => s.toUpperCase());
      const parts = [];
      for (const t of toks) {
        if (/^(ΤΟΥ|ΤΗΣ)$/.test(t)) break;
        if (nameTokenOk(t)) parts.push(t);
        else if (parts.length) break;
      }
      if (parts.length >= 2) {
        const joined = parts.slice(0, 3).join(' ');
        const up = tail.toUpperCase();
        const lastTok = parts[Math.min(parts.length, 3) - 1];
        const idx = up.indexOf(lastTok);
        const rest = idx >= 0 ? up.slice(idx + lastTok.length) : up;
        const pat = rest.match(/(?:ΤΟΥ|ΤΗΣ)\s+([Α-Ω]{3,})/);
        return { name: joined, patronymic: pat ? pat[1] : null, index: m.index };
      }
    }
    return null;
  }

  function findOwner2(flat) {
    const m = flat.match(/β\)\s*([^,]+?)(?:,\s*κάτοικοι|$)/i);
    if (m) {
      const toks = m[1].split(/[^Α-Ωα-ω]+/).filter(Boolean).map(s => s.toUpperCase());
      const parts = [];
      for (const t of toks) {
        if (/^(ΤΟΥ|ΤΗΣ)$/.test(t)) break;
        if (nameTokenOk(t)) parts.push(t);
        else if (parts.length) break;
      }
      if (parts.length >= 2) return parts.slice(0, 3).join(' ');
    }
    return null;
  }

  function findAddress(flat, ownerIndex, orig) {
    if (ownerIndex == null) return null;
    const tail = flat.slice(ownerIndex, Math.min(flat.length, ownerIndex + 400));
    const tailO = (orig && orig.length === flat.length) ? orig.slice(ownerIndex, ownerIndex + tail.length) : tail;
    const tn = (x) => tone(tail, tailO, x);
    // Handle "Καλαμαριάς Θεσσαλονίκης, Ανδρούτσου 9"
    const m = tail.match(/κατοικ(?:ος|ου|ο|οι)?\s+([Α-Ωα-ω]{3,})(?:[\s,]+[Α-Ωα-ω]+)?[\s,]+(?:οδ(?:ος|ου|ο)?\s+)?([^,.\n]{3,50}?)\s+(\d+[Α-Ω]?(?:\s*[-–]\s*\d+)?)/i);
    if (m) return { city: cityOk(m[1]) || m[1], street: tn(m[2].trim()).replace(/Ανδρού[ίι]σου/gi, 'Ανδρούτσου'), number: m[3] };
    const s = tail.match(/οδ(?:ος|ου|ο)?\s+([^,.\n]{3,50}?)\s+(\d+[Α-Ω]?)/i);
    if (s) return { city: null, street: tn(s[1].trim()), number: s[2] };
    return null;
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

    f.service = findService(flat);

    m = flat.match(/αριθμ\.?\s*πρωτ\.?\s*:?\s*(\S+)/i);
    f.senderProtocol = m ? m[1] : null;

    m = flat.match(/αριθ\.?\s*(\d{8,14})\s+απο\s+(\d{1,2})\/(\d{1,2})\/(\d{4})\s+πραξη/i);
    f.type = /πραξη\s+βεβαιωσης/i.test(flat) ? 'Κλήση' : null;
    f.actNumber = m ? m[1] : null;
    f.actDate = m ? iso(m[2], m[3], m[4]) : null;

    // Ώρα
    m = flat.match(/(?:στις|συς|την)\s+(\d{1,2})\/(\d{1,2})\/(\d{4})\s+και\s+ωρα\s+(\d{1,2})[:.](\d{2})/i);
    f.violationDate = m ? iso(m[1], m[2], m[3]) : null;
    f.violationTime = m ? String(m[4]).padStart(2, '0') + ':' + m[5] : null;
    if (!f.violationDate && f.actDate) { f.violationDate = f.actDate; f.vDateGuess = true; }

    f.place = findPlace(flat, orig);

    m = flat.match(/ταχυτητα\s+(\d{2,3})\s*\S{0,5}\s+αντι\s+του\s+ανωτατου\s+επιτρεπομενου\s+οριου\s+των\s+(\d{2,3})/i);
    f.speed = m ? { measured: +m[1], limit: +m[2] } : null;

    m = flat.match(/διαπιστωθηκε\s+(.+?)\s*,?\s*κατα\s+παραβαση/i);
    f.violationText = m ? m[1] : null;

    f.article = findArticle(flat);
    m = flat.match(/κατα\s+παραβαση\s+του\s+αρθρου\s+.{1,20}?\s+του\s+Ν\.?\s*(\d{4})\//i);
    f.law = m ? m[1] : null;

    const om = findOwner(flat);
    if (om) { f.ownerFull = om.name; f.patronymic = om.patronymic; f.address = findAddress(flat, om.index, orig); }
    else { f.ownerFull = null; f.address = null; }

    f.owner2 = findOwner2(flat);

    const removal = /αφαιρεση\s+της\s+αδειας\s+ικανοτητας/i.test(flat) ||
                    /αφαιρεση\s+αδειας\s+οδηγησης/i.test(flat) ||
                    /αφαιρεση[^.]{0,60}αδειας/i.test(flat);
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
    if (!f.service) w.push('Υπηρεσία ανάθεσης: δεν βρέθηκε.');

    f.senderProtocol = pick(x => x.senderProtocol);
    f.type = pick(x => x.type);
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

    f.ownerFull = pick(x => x.ownerFull, n => n && n.split(' ').every(nameTokenOk));
    f.ownerName = f.ownerFull;
    f.owner2 = pick(x => x.owner2);
    const same = F.filter(x => x.ownerFull === f.ownerFull);
    f.address = (same.find(x => x.address && x.address.street) || same.find(x => x.address) || {}).address || null;
    if (f.ownerFull) w.push('Ονοματεπώνυμο: ' + f.ownerFull + ' — επιβεβαίωσε γράμμα προς γράμμα.');
    else w.push('Ονοματεπώνυμο: δεν βρέθηκε.');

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
    // ΣΗΜΑΝΤΙΚΟ: Εδώ κρατάμε ΟΛΟΚΛΗΡΟ το όνομα (μαζί με το πατρώνυμο) για να δουλέψει η πρόσκληση.
    // Η κάρτα θα το κόψει μόνη της.
    if (f.ownerFull) o.name = f.ownerFull;
    if (f.owner2) o.notes.push('2ος ιδιοκτήτης: ' + f.owner2);
    if (f.service) o.service = f.service;
    if (f.address && f.address.street) o.address = f.address.street + (f.address.number ? ' ' + f.address.number : '');
    if (f.address && f.address.city && !/^ΚΑΛΑΜΑΡΙΑ/.test(f.address.city)) o.info.push('Πόλη κατοικίας: ' + f.address.city);
    const vt = violationKind(f.violationText, f.speed);
    if (vt) o.violationType = vt;
    if (f.removal.required) {
      if (f.removal.days) o.removalDays = f.removal.days;
      o.removalWhat = f.removal.circulation ? 'both' : 'license';
    }
    if (f.violationDate) o.vDate = f.violationDate;
    if (f.place) o.vPlace = f.place;
    if (f.article) o.vArticle = f.article.short || f.article.raw;
    if (f.type) o.docType = f.type;
    if (f.clauses.complaint169) { o.endRoute = 'complaint'; o.notes.push('ΜΗΝΥΣΗ 169 Π.Κ.'); }
    if (f.clauses.payNotRequired) o.notes.push('ΑΠΟΔΟΣΗ ΧΩΡΙΣ ΠΛΗΡΩΜΗ');
    return o;
  }

  const api = { parseDocument, toForm, prepare };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OcrParser = api;
})(typeof self !== 'undefined' ? self : this);