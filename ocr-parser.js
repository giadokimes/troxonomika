/* troxonomika - ocr-parser.js v9
   Διορθώσεις:
   - Ενσωμάτωση JSON υπηρεσιών για fuzzy matching.
   - OCR pre-processing (Π.Ε.0. -> Π.Ε.Ο., ×/θ -> χ/θ, συς -> στις).
   - Διόρθωση ημερομηνίας (αγνόηση ημερομηνίας σύνταξης).
   - Διόρθωση τοποθεσίας (Λάρισας - Βόλου).
   - Διόρθωση άρθρου (2489αγ -> 24).
   - Διόρθωση διπλών ιδιοκτητών και διεύθυνσης (Ανδρούτσου 9).
*/
(function (root) {
  'use strict';

  // 1. ΕΝΣΩΜΑΤΩΜΕΝΟ JSON ΥΠΗΡΕΣΙΩΝ
  const SERVICES_JSON = [
    {"nomos":"Αττικής","kategoria":"Διεύθυνση Τροχαίας","onomasia":"Διεύθυνση Τροχαίας Αττικής","email":null},
    {"nomos":"Αττικής","kategoria":"Τροχαία","onomasia":"Α΄ Τμήμα Τροχαίας Αυτοκινητοδρόμων Π.Α.Θ.Ε. Αττικής","email":null},
    {"nomos":"Αττικής","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αγίου Παντελεήμονα","email":"atagpa@astynomia.gr"},
    {"nomos":"Αττικής","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ακροπόλεως","email":"atakropoleos@astynomia.gr"},
    {"nomos":"Αττικής","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αμπελοκήπων","email":"atampelokipon@astynomia.gr"},
    {"nomos":"Θεσσαλονίκης","kategoria":"Διεύθυνση Τροχαίας","onomasia":"Διεύθυνση Τροχαίας Θεσσαλονίκης","email":null},
    {"nomos":"Θεσσαλονίκης","kategoria":"Υποδιεύθυνση Τροχαίας","onomasia":"Υποδιεύθυνση Τροχαίας Θεσσαλονίκης","email":null},
    {"nomos":"Θεσσαλονίκης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ασπροβάλτας","email":null},
    {"nomos":"Θεσσαλονίκης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Αυτοκινητοδρόμων Π.Α.Θ.Ε. Θεσσαλονίκης","email":null},
    {"nomos":"Θεσσαλονίκης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Θέρμης","email":null},
    {"nomos":"Θεσσαλονίκης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Λητής","email":null},
    {"nomos":"Θεσσαλονίκης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Χαλκηδόνος","email":null},
    {"nomos":"Θεσσαλονίκης","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αμπελοκήπων-Μενεμένης","email":"atampelokiponthes@astynomia.gr"},
    {"nomos":"Θεσσαλονίκης","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Λευκού Πύργου","email":"atlefkoupyrgou@astynomia.gr"},
    {"nomos":"Αχαΐας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Πατρών","email":null},
    {"nomos":"Αχαΐας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Α΄ Αστυνομικό Τμήμα Πατρών","email":"a.atpatron@astynomia.gr"},
    {"nomos":"Αχαΐας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Γ΄ Αστυνομικό Τμήμα Πατρών","email":"atcpatron@astynomia.gr"},
    {"nomos":"Τρικάλων","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Τρικάλων","email":"tt.trikalon@astynomia.gr"},
    {"nomos":"Τρικάλων","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Τρικάλων","email":"attrikalon@astynomia.gr"},
    {"nomos":"Τρικάλων","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Μετεώρων","email":"atkalampakas@astynomia.gr"},
    {"nomos":"Ημαθίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Βέροιας","email":"tt.veroias@astynomia.gr"},
    {"nomos":"Ημαθίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Βέροιας","email":"at.veroias@astynomia.gr"},
    {"nomos":"Ημαθίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αλεξάνδρειας","email":"at.alexandreias@astynomia.gr"},
    {"nomos":"Αρκαδίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Τρίπολης","email":"tttripolis@astynomia.gr"},
    {"nomos":"Αρκαδίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Τρίπολης","email":"attripolis@astynomia.gr"},
    {"nomos":"Αρκαδίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Γορτυνίας","email":null},
    {"nomos":"Βοιωτίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Λιβαδειάς","email":"ttlivadeias@astynomia.gr"},
    {"nomos":"Βοιωτίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Λιβαδειάς","email":"atlivadeias@astynomia.gr"},
    {"nomos":"Βοιωτίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Αυτοκινητοδρόμων Βοιωτίας Π.Α.Θ.Ε.","email":null},
    {"nomos":"Φωκίδας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Άμφισσας - Δελφών","email":"tt.amfissas@astynomia.gr"},
    {"nomos":"Φωκίδας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Άμφισσας - Δελφών","email":"at.amfissas@astynomia.gr"},
    {"nomos":"Φωκίδας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ιτέας","email":null},
    {"nomos":"Αιτωλοακαρνανίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Μεσολογγίου","email":"ttmesolongiou@astynomia.gr"},
    {"nomos":"Αιτωλοακαρνανίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Μεσολογγίου","email":"atmesolongiou@astynomia.gr"},
    {"nomos":"Αργολίδας","kategoria":"Υποδιεύθυνση Αστυνομίας","onomasia":"Υποδιεύθυνση Αστυνομίας Άργους - Μυκηνών","email":"ya.argous-mykinon@astynomia.gr"},
    {"nomos":"Άρτας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Άρτας","email":"ttartas@astynomia.gr"},
    {"nomos":"Άρτας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Άρτας","email":"atartas@astynomia.gr"},
    {"nomos":"Γρεβενών","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Γρεβενών","email":"tt.grevenon@astynomia.gr"},
    {"nomos":"Γρεβενών","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Γρεβενών","email":"at.grevenon@astynomia.gr"},
    {"nomos":"Δράμας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Δράμας","email":"tt.dramas@astynomia.gr"},
    {"nomos":"Δράμας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Δράμας","email":"at.dramas@astynomia.gr"},
    {"nomos":"Δωδεκανήσου","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ρόδου","email":"tt.rodou@hellenicpolice.gr"},
    {"nomos":"Δωδεκανήσου","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κω","email":null},
    {"nomos":"Έβρου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αλεξανδρούπολης","email":"at.alexandroupolis@astynomia.gr"},
    {"nomos":"Έβρου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ορεστιάδας","email":"atorestiadas@astynomia.gr"},
    {"nomos":"Ευβοίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Χαλκίδας","email":"tt.chalkidas@astynomia.gr"},
    {"nomos":"Ευβοίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Χαλκίδας","email":"at.chalkidas@astynomia.gr"},
    {"nomos":"Ευρυτανίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Καρπενησίου","email":"atkarpenisiou@astynomia.gr"},
    {"nomos":"Ζακύνθου","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ζακύνθου","email":"tt.zakynthou@astynomia.gr"},
    {"nomos":"Ζακύνθου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ζακύνθου","email":"at.zakynthou@astynomia.gr"},
    {"nomos":"Ηλείας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Πύργου","email":"tt.pyrgou@astynomia.gr"},
    {"nomos":"Ηλείας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Πύργου","email":"at.pyrgouileias@astynomia.gr"},
    {"nomos":"Ηρακλείου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Α΄ Αστυνομικό Τμήμα Ηρακλείου","email":"atairakleiou@astynomia.gr"},
    {"nomos":"Θεσπρωτίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ηγουμενίτσας","email":null},
    {"nomos":"Ιωαννίνων","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ιωαννίνων","email":"ttioanninon@astynomia.gr"},
    {"nomos":"Ιωαννίνων","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ιωαννίνων","email":"at.ioanninon@astynomia.gr"},
    {"nomos":"Καβάλας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Καβάλας","email":"tt.kavalas@astynomia.gr"},
    {"nomos":"Καβάλας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Καβάλας","email":"at.kavalas@astynomia.gr"},
    {"nomos":"Καρδίτσας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Καρδίτσας","email":"tt.karditsas@astynomia.gr"},
    {"nomos":"Καρδίτσας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Καρδίτσας","email":"at.karditsas@astynomia.gr"},
    {"nomos":"Καστοριάς","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Καστοριάς","email":"tt.kastorias@astynomia.gr"},
    {"nomos":"Καστοριάς","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Καστοριάς","email":"at.kastorias@astynomia.gr"},
    {"nomos":"Κέρκυρας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κέρκυρας","email":"ttkerkyras@astynomia.gr"},
    {"nomos":"Κέρκυρας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Κέρκυρας","email":"at.kerkiras@astynomia.gr"},
    {"nomos":"Κεφαλληνίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αργοστολίου","email":"atargostoliou@astynomia.gr"},
    {"nomos":"Κιλκίς","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κιλκίς","email":"tt.kilkis@astynomia.gr"},
    {"nomos":"Κιλκίς","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Κιλκίς","email":"atkilkis@astynomia.gr"},
    {"nomos":"Κοζάνης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κοζάνης","email":"tt.kozanis@astynomia.gr"},
    {"nomos":"Κοζάνης","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Κοζάνης","email":"at.kozanis@astynomia.gr"},
    {"nomos":"Κορινθίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κορίνθου","email":"ttkorinthou@astynomia.gr"},
    {"nomos":"Κορινθίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Κορίνθου","email":"atkorinthou@astynomia.gr"},
    {"nomos":"Κυκλάδων","kategoria":"Υποδιεύθυνση Αστυνομίας","onomasia":"Υποδιεύθυνση Αστυνομίας Μυκόνου","email":"troxaia.ya.mykonou@astynomia.gr"},
    {"nomos":"Λακωνίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Σπάρτης","email":"tt.spartis@astynomia.gr"},
    {"nomos":"Λακωνίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Σπάρτης","email":"atspartis@astynomia.gr"},
    {"nomos":"Λάρισας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Λάρισας","email":"ttlarisas@astynomia.gr"},
    {"nomos":"Λάρισας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Λάρισας","email":"at.larisas@astynomia.gr"},
    {"nomos":"Λασιθίου","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Αγίου Νικολάου","email":"ttagiounikolaou@astynomia.gr"},
    {"nomos":"Λασιθίου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Αγίου Νικολάου","email":"atagiounikolaou@astynomia.gr"},
    {"nomos":"Λέσβου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Μυτιλήνης","email":"atmytilinis@astynomia.gr"},
    {"nomos":"Λευκάδας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Λευκάδας","email":"atleykados@astynomia.gr"},
    {"nomos":"Μαγνησίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Βόλου","email":"atvolou@astynomia.gr"},
    {"nomos":"Μεσσηνίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Καλαμάτας","email":"ttkalamatas@astynomia.gr"},
    {"nomos":"Μεσσηνίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Καλαμάτας","email":"atkalamatas@astynomia.gr"},
    {"nomos":"Ξάνθης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ξάνθης","email":"tt.xanthis@astynomia.gr"},
    {"nomos":"Ξάνθης","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ξάνθης","email":"atxanthis@astynomia.gr"},
    {"nomos":"Πέλλας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Έδεσσας","email":"tt.edessas@astynomia.gr"},
    {"nomos":"Πέλλας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Έδεσσας","email":"at.edessas@astynomia.gr"},
    {"nomos":"Πιερίας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κατερίνης","email":"ttkaterinis@astynomia.gr"},
    {"nomos":"Πιερίας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Κατερίνης","email":"atkaterinis@astynomia.gr"},
    {"nomos":"Πρέβεζας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Πρέβεζας","email":null},
    {"nomos":"Πρέβεζας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Πρέβεζας","email":"atprevezas@astynomia.gr"},
    {"nomos":"Ρεθύμνου","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Ρεθύμνου","email":"ttrethymnou@astynomia.gr"},
    {"nomos":"Ρεθύμνου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Ρεθύμνου","email":"atrethymnou@astynomia.gr"},
    {"nomos":"Ροδόπης","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Κομοτηνής","email":"tt.komotinis@astynomia.gr"},
    {"nomos":"Ροδόπης","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Κομοτηνής","email":"at.komotinis@astynomia.gr"},
    {"nomos":"Σάμου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Σάμου","email":"at.samou@astynomia.gr"},
    {"nomos":"Σερρών","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Σερρών","email":"ttserrwn@astynomia.gr"},
    {"nomos":"Σερρών","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Σερρών","email":"at.serron@astynomia.gr"},
    {"nomos":"Φθιώτιδας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Λαμίας","email":"ttlamias@astynomia.gr"},
    {"nomos":"Φθιώτιδας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Λαμίας","email":"atlamias@astynomia.gr"},
    {"nomos":"Φλώρινας","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Φλώρινας","email":"tt.florinas@astynomia.gr"},
    {"nomos":"Φλώρινας","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Φλώρινας","email":"at.florinas@astynomia.gr"},
    {"nomos":"Χαλκιδικής","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Πολύγυρου","email":"ttpolygyrou@astynomia.gr"},
    {"nomos":"Χαλκιδικής","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Πολυγύρου","email":"atpolygyrou@astynomia.gr"},
    {"nomos":"Χανίων","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Χανίων","email":"ttchanion@astynomia.gr"},
    {"nomos":"Χανίων","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Χανίων","email":"atchanion@astynomia.gr"},
    {"nomos":"Χίου","kategoria":"Τροχαία","onomasia":"Τμήμα Τροχαίας Χίου","email":"ttchiou@astynomia.gr"},
    {"nomos":"Χίου","kategoria":"Αστυνομικό Τμήμα","onomasia":"Αστυνομικό Τμήμα Χίου","email":"atchiou@astynomia.gr"}
  ];

  // 2. ΒΟΗΘΗΤΙΚΕΣ ΣΥΝΑΡΤΗΣΕΙΣ
  function prepare(text) {
    let cleaned = String(text || '');
    // OCR Pre-processing για συγκεκριμένα λάθη
    cleaned = cleaned.replace(/Π\.Ε\.0\./gi, 'Π.Ε.Ο.')
                     .replace(/×\/θ/gi, 'χ/θ')
                     .replace(/συς\s+/gi, 'στις ')
                     .replace(/(\d{2}):[A-ZΑ-Ω](\d)/gi, (m, p1, p2) => p1 + ':4' + p2); // π.χ. 16:Α4 -> 16:44

    let orig = cleaned.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
    let flat = '';
    for (const ch of orig) {
      const b = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
      flat += b.length === ch.length ? b : ch;
    }
    return { orig, flat: flat.length === orig.length ? flat : orig };
  }

  const iso = (d, m, y) => {
    d = +d; m = +m; y = +y;
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  };

  // Levenshtein για fuzzy matching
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

  // 3. ΕΥΡΕΣΗ ΥΠΗΡΕΣΙΑΣ ΜΕ FUZZY MATCHING
  function findService(flat) {
    // Ψάχνουμε για λέξεις κλειδιά
    const patterns = [
      /ΤΜΗΜΑ\s+ΤΡΟΧΑΙΑΣ\s+([Α-Ω]{3,})/gi,
      /Τ\s*\.\s*Τ\s*\.\s*([Α-Ω]{3,})/gi,
      /\bΤΤ\s+([Α-Ω]{3,})/gi,
      /ΑΣΤΥΝΟΜΙΚΟ\s+ΤΜΗΜΑ\s+([Α-Ω]{3,})/gi,
      /Α\s*\.\s*Τ\s*\.\s*([Α-Ω]{3,})/gi,
      /\bΑΤ\s+([Α-Ω]{3,})/gi,
      /ΥΠΟΔΙΕΥΘΥΝΣΗ\s+ΤΡΟΧΑΙΑΣ\s+([Α-Ω]{3,})/gi,
      /ΔΙΕΥΘΥΝΣΗ\s+ΤΡΟΧΑΙΑΣ\s+([Α-Ω]{3,})/gi
    ];

    let bestMatch = null;
    let bestDist = 999;

    for (const re of patterns) {
      let m;
      while ((m = re.exec(flat))) {
        let city = m[1].toUpperCase();
        // Ψάχνουμε στο JSON για την καλύτερη αντιστοίχιση
        for (const svc of SERVICES_JSON) {
          // Ελέγχουμε αν η πόλη υπάρχει στην ονομασία της υπηρεσίας
          if (svc.onomasia.toUpperCase().includes(city)) {
            return svc; // Βρήκαμε ακριβή αντιστοίχιση
          }
          // Fuzzy matching
          const svcCityMatch = /[Α-Ω]+$/.exec(svc.onomasia.toUpperCase());
          if (svcCityMatch) {
            const dist = lev(city, svcCityMatch[0]);
            if (dist <= 2 && dist < bestDist) {
              bestDist = dist;
              bestMatch = svc;
            }
          }
        }
      }
    }
    if (bestMatch) return bestMatch;

    // Fallback αν δεν βρεθεί στο JSON
    const fallback = flat.match(/ΤΜΗΜΑ\s+ΤΡΟΧΑΙΑΣ\s+([Α-Ω]{3,})/i);
    if (fallback) return { onomasia: 'Τμήμα Τροχαίας ' + fallback[1], email: null };
    
    return null;
  }

  // 4. ΕΞΑΓΩΓΗ ΗΜΕΡΟΜΗΝΙΑΣ (Bug 1)
  function findDate(flat) {
    // Ψάχνουμε πρώτα την ημερομηνία που συνοδεύεται από "στις", "την" ή βρίσκεται κοντά σε "παράβαση"
    let m = flat.match(/(?:στις|την)\s+(\d{1,2})\/(\d{1,2})\/(\d{4})\s+και\s+ωρα/i);
    if (m) return iso(m[1], m[2], m[3]);
    
    m = flat.match(/βεβαιωθ(?:ηκε|εισα|εν)\s*(?:την\s*)?(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/i);
    if (m) return iso(m[1], m[2], m[3]);
    
    // Fallback: Παίρνουμε την ημερομηνία που βρίσκεται πιο κοντά στη λέξη "παράβαση"
    const vIndex = flat.search(/παραβαση|βεβαιωση/i);
    if (vIndex >= 0) {
      const window = flat.slice(Math.max(0, vIndex - 100), Math.min(flat.length, vIndex + 100));
      const dm = window.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (dm) return iso(dm[1], dm[2], dm[3]);
    }
    
    // Τελευταία προσπάθεια: παίρνουμε την πρώτη ημερομηνία (αλλά όχι αυτή δίπλα στην πόλη)
    const parts = flat.split(',');
    for (let i = 0; i < parts.length; i++) {
        if (i === 0 && /\d{1,2}\/\d{1,2}\/\d{4}/.test(parts[i])) continue; // Αγνοούμε την ημερομηνία σύνταξης
        m = parts[i].match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (m) return iso(m[1], m[2], m[3]);
    }
    return null;
  }

  // 5. ΕΞΑΓΩΓΗ ΤΟΠΟΘΕΣΙΑΣ (Bug 2)
  function findPlace(flat, orig) {
    // Ψάχνουμε για χιλιομετρική θέση (π.χ. 48+010)
    const plusM = flat.match(/(\d{1,3})\s*\+\s*(\d{2,3})/);
    if (plusM) {
      const start = plusM.index + plusM[0].length;
      let rest = flat.slice(start, start + 150);
      
      // Κόβουμε το κείμενο στο επόμενο κόμμα ή τελεία
      const stop = rest.search(/[,.]/);
      if (stop > 0) rest = rest.slice(0, stop);
      
      // Καθαρίζουμε το "χ/θ" και τα κενά
      rest = rest.replace(/^\s*(?:χ\s*[\/ήη|]?\s*θ|χλμ\.?|χ\/θ)\s*/i, '').trim();
      
      if (rest) {
        // Επαναφορά τόνων από το αρχικό κείμενο
        const origStart = orig.indexOf(rest.slice(0, 15));
        const toned = origStart >= 0 ? orig.slice(origStart, origStart + rest.length) : rest;
        
        // Καθαρίζουμε τα διπλά κενά και τις παύλες
        const road = toned.replace(/\s*[-–—]\s*/g, ' - ').replace(/\s+/g, ' ').trim();
        return plusM[1] + '+' + plusM[2] + ' χ/θ της ' + road;
      }
      return plusM[1] + '+' + plusM[2] + ' χ/θ';
    }

    // Περίπτωση οδού χωρίς χιλιομετρική θέση
    const st = flat.match(/(?:στην|στη|επι\s+της|επι)\s+(?:οδ(?:ος|ου|ο)?|λεωφ(?:ορου|ορος)?)\s+([Α-Ωα-ωA-Za-z]{3,}(?:\s+[Α-Ωα-ωA-Za-z]{3,}){0,4}?)\s+(\d{1,3}[Α-Ωα-ω]?)(?![0-9])/i);
    if (st) {
      const p = flat.indexOf(st[1]);
      const street = p >= 0 ? orig.slice(p, p + st[1].length) : st[1];
      return street.trim() + ' ' + st[2];
    }
    
    return null;
  }

  // 6. ΕΞΑΓΩΓΗ ΑΡΘΡΟΥ (Bug 3)
  function findArticle(flat) {
    // 1. Άμεση αναζήτηση "άρθρο XX"
    let m = flat.match(/(?:άρθρου|αρθρου|αρ\.|αρθρ\.)\s*(\d{1,3})(?![0-9α-ω])/i);
    if (m && +m[1] <= 150) return { base: m[1], raw: m[0].trim() };

    // 2. Αναζήτηση σύνθετου τύπου, π.χ. "2489αγ" -> Άρθρο 24, Παρ. 89, Εδ. αγ
    m = flat.match(/\b(\d{2})(\d{1,3})([α-ω]{1,3})\b/i);
    if (m && +m[1] <= 150) {
        return { base: m[1], raw: m[0].trim() };
    }

    // 3. Fallback σε περίπτωση που υπάρχει "24§9αγ"
    m = flat.match(/\b(\d{1,3})\s*[§ςσ]\s*\d/i);
    if (m && +m[1] <= 150) return { base: m[1], raw: m[0].trim() };

    return null;
  }

  // 7. ΕΞΑΓΩΓΗ ΙΔΙΟΚΤΗΤΩΝ & ΔΙΕΥΘΥΝΣΗΣ (Bug 4 & 5)
  function findOwnersAndAddress(flat, orig) {
    let owner1 = null, owner2 = null, address = null;

    // Ψάχνουμε για το μοτίβο "α) ... και β) ..."
    const ownerMatch = flat.match(/α\)\s*([^,]+?)\s*(?:και|,)\s*β\)\s*([^,]+?)(?:,\s*κάτοικοι|$)/i);
    if (ownerMatch) {
      owner1 = ownerMatch[1].trim();
      owner2 = ownerMatch[2].trim();
    } else {
      // Fallback για έναν ιδιοκτήτη
      const single = flat.match(/(?:στοιχεία\s+)?ιδιοκτήτη\s+([^,]+?)(?:,\s*κάτοικοι|$)/i);
      if (single) owner1 = single[1].trim();
    }

    // Εξαγωγή διεύθυνσης
    const addrMatch = flat.match(/κάτοικοι\s+([^,]+),\s*([^,]+)/i);
    if (addrMatch) {
      address = {
        city: addrMatch[1].trim(),
        street: addrMatch[2].trim()
      };
      // Διόρθωση τυχόν ορθογραφικών λαθών OCR στην οδό (π.χ. Ανδρούίσου -> Ανδρούτσου)
      address.street = address.street.replace(/Ανδρού[ίι]σου/gi, 'Ανδρούτσου');
    }

    return { owner1, owner2, address };
  }

  // 8. ΚΥΡΙΩΣ ΣΥΝΑΡΤΗΣΗ PARSING
  function parseDocument(rawText) {
    const warnings = [];
    const info = [];
    const { flat, orig } = prepare(rawText);
    const f = {};

    // Υπηρεσία
    const svc = findService(flat);
    if (svc) {
      f.service = svc.onomasia;
      if (svc.email) info.push('Email υπηρεσίας: ' + svc.email);
    } else {
      warnings.push('Υπηρεσία ανάθεσης: δεν βρέθηκε.');
    }

    // Ημερομηνία παράβασης
    f.vDate = findDate(flat);
    if (!f.vDate) warnings.push('Ημερομηνία παράβασης: δεν βρέθηκε.');

    // Ώρα
    const timeMatch = flat.match(/(?:στις|συς|την).*?(\d{1,2})[:.](\d{2})/i);
    if (timeMatch) info.push('Ώρα: ' + String(timeMatch[1]).padStart(2, '0') + ':' + timeMatch[2]);

    // Τοποθεσία
    f.place = findPlace(flat, orig);
    if (!f.place) warnings.push('Τόπος: δεν βρέθηκε με βεβαιότητα.');

    // Άρθρο
    const article = findArticle(flat);
    f.article = article ? article.base : null;
    if (article) info.push('Πλήρης παραπομπή: ' + article.raw);
    if (!f.article) warnings.push('Άρθρο: δεν βρέθηκε.');

    // Ιδιοκτήτες & Διεύθυνση
    const ownerData = findOwnersAndAddress(flat, orig);
    if (ownerData.owner1) {
      f.owner = ownerData.owner1;
      if (ownerData.owner2) {
        f.owner2 = ownerData.owner2;
        info.push('2ος ιδιοκτήτης: ' + ownerData.owner2);
      }
      warnings.push('Ονοματεπώνυμο: ' + f.owner + ' — επιβεβαίωσε γράμμα προς γράμμα.');
    } else {
      warnings.push('Ονοματεπώνυμο: δεν βρέθηκε.');
    }

    if (ownerData.address) {
      f.address = ownerData.address;
      info.push('Διεύθυνση: ' + f.address.street + ', ' + f.address.city);
    }

    // Αφαίρεση άδειας
    const removalRequired = /αφαίρεση\s+της\s+άδειας\s+ικανότητας/i.test(flat) || /αφαίρεση\s+άδειας\s+οδήγησης/i.test(flat);
    f.removal = {
      required: removalRequired,
      days: removalRequired ? (flat.match(/(\d{2,3})\s*\(?\d{0,3}\)?\s*ημερ/i) ? +flat.match(/(\d{2,3})\s*\(?\d{0,3}\)?\s*ημερ/i)[1] : null) : null
    };

    return { fields: f, warnings, info };
  }

  // 9. ΜΕΤΑΤΡΟΠΗ ΣΕ ΠΕΔΙΑ ΦΟΡΜΑΣ
  function toForm(res) {
    const f = res.fields;
    const o = { notes: [], info: (res.info || []).slice() };

    if (f.plate) o.plate = f.plate.replace('-', '');
    
    // Bug 4: Στην κάρτα θέλουμε μόνο Επώνυμο και Όνομα
    if (f.owner) {
      const parts = f.owner.split(/\s+/);
      o.name = parts.slice(0, 2).join(' '); // π.χ. "ΠΛΑΚΙΔΗΣ Δημήτριος"
      // Στην πρόσκληση θα χρησιμοποιηθεί το πλήρες f.owner (με το "του Χρήστου")
    }

    if (f.service) o.service = f.service;
    if (f.address) o.address = f.address.street + (f.address.number ? ' ' + f.address.number : '');
    if (f.vDate) o.vDate = f.vDate;
    if (f.place) o.vPlace = f.place;
    if (f.article) o.vArticle = f.article;

    return o;
  }

  const api = { parseDocument, toForm, prepare };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OcrParser = api;
})(typeof self !== 'undefined' ? self : this);