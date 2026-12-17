// Server Component: die Seite ist reiner, statischer Rechtstext ohne jede
// Interaktivität. Früher "use client" allein wegen usePageMeta() — dadurch
// landete der komplette Textbaum zusätzlich im Client-Bundle. Den In-App-
// Titel/Nav-Highlight setzt jetzt der winzige <PageMeta>-Client-Shim.
import PageMeta from "@/components/PageMeta";
import LegalPageLayout from "@/components/lcars/LegalPageLayout";

export default function DSGVOContent({ year }: { year: number }) {
  const currentYear = year;

  return (
    <>
      <PageMeta title="Datenschutz" section="dsgvo" />
      <LegalPageLayout eyebrow="Art. 13 DSGVO" title="Datenschutzerklärung">
        <h2>1. Verantwortlicher</h2>
        <address>
          Dominic Zander
          <br />
          Nordsternstr. 6a
          <br />
          45329 Essen
          <br />
          Deutschland
          <br />
          E-Mail:{" "}
          <a href="mailto:kontakt@neo-archiv.de">kontakt@neo-archiv.de</a>
        </address>

        <h2>2. Erhobene Daten & Zweck</h2>
        <p>
          Für die Kampagnen-Teilnehmer:innen gibt es einen passwortgeschützten
          Login-Bereich (<code>/login</code>,{" "}
          <code>/user/…</code>). Dort werden E-Mail-Adresse, Name, Rolle(n)
          sowie ein Passwort-Hash gespeichert (Rechtsgrundlage: Art. 6 Abs. 1
          lit. b DSGVO — Erfüllung des Nutzungsverhältnisses der Kampagne). Zur
          Rechteverwaltung werden pro Konto zusätzlich die zugewiesenen Rollen
          sowie einzelne gezielt gewährte oder entzogene Rechte
          (Rechte-Ausnahmen) gespeichert; sie steuern ausschließlich, welche
          Funktionen der Kampagnen-Anwendung der Person zur Verfügung stehen
          (Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO — berechtigtes Interesse
          an einer geordneten Zugriffsverwaltung). Das Passwort selbst wird
          nicht im Klartext gespeichert, sondern nur als Hash. Zusätzlich werden
          pro Konto persönliche Anzeige-Einstellungen gespeichert (u. a. das
          gewählte Farbschema der Oberfläche samt individuell überschriebener
          Akzentfarben sowie die gewählten Schriftarten), damit sie
          geräteübergreifend erhalten bleiben — reine Komfort-Einstellungen
          ohne Rückschluss auf weitere personenbezogene Daten (Rechtsgrundlage:
          Art. 6 Abs. 1 lit. b DSGVO).
        </p>
        <p>
          Für angemeldete Personen werden außerdem Aufrufe einzelner
          Charaktere, Missionen, Missionsberichte und normaler Archiv-Einträge
          erfasst. Gespeichert werden die Zuordnung zum Konto, Inhaltstyp,
          Inhaltstitel und -adresse sowie der Zeitpunkt. Gesprächsinhalte,
          IP-Adressen und Gerätekennungen werden dabei nicht protokolliert.
          Die Administration kann daraus Nutzungszahlen und eine nach Konto
          aufgeschlüsselte Liste der zuletzt angesehenen Inhalte erstellen.
          Die Aufrufliste ist im Dashboard Administrator:innen vorbehalten;
          Personen mit gesondertem Datenbankzugang können sie außerdem über
          ihre privilegierten Datenbankwerkzeuge einsehen.
          Die Einträge werden nach 90 Tagen automatisch gelöscht. Die
          Verarbeitung dient der Kampagnenverwaltung und der Einschätzung,
          welche Inhalte genutzt werden (Rechtsgrundlage: Art. 6 Abs. 1 lit. f
          DSGVO — berechtigtes Interesse an einer funktionsgerechten
          Kampagnen-Anwendung).
        </p>
        <p>
          Es gibt keine Drittanbieter- oder websiteübergreifenden
          Analyse-Dienste. Die Aufrufstatistik wird serverseitig geführt und
          verwendet keine zusätzlichen Analyse-Cookies.
        </p>
        <p>
          Zum Festlegen eines ersten Passworts (Einladung durch die
          Spielleitung) sowie zum Zurücksetzen eines vergessenen Passworts (
          <code>/forgot-password</code>, oder ausgelöst durch die
          Administration) wird ein einmaliger, zeitlich befristeter Link per
          E-Mail verschickt. Der Link selbst wird nur als Hash gespeichert,
          verliert nach Benutzung, einem Passwortwechsel, nach 7 Tagen oder sobald ein neuer Link für
          dasselbe Konto angefordert wird seine Gültigkeit (Rechtsgrundlage:
          Art. 6 Abs. 1 lit. b DSGVO). Fordert ein Account selbst einen Reset
          an, wird die Administration zusätzlich per E-Mail über die anfragende
          E-Mail-Adresse informiert (berechtigtes Interesse an der Erkennung
          missbräuchlicher Reset-Anfragen, Rechtsgrundlage: Art. 6 Abs. 1 lit. f
          DSGVO). Aus dieser Anfrage selbst lässt sich unabhängig von ihrem
          Ergebnis nicht ableiten, ob zu einer eingegebenen E-Mail-Adresse ein
          Konto existiert.
        </p>
        <p>
          Zum Schutz vor automatisierten Anmelde- bzw. Reset-Versuchen
          (Brute-Force) speichert die Anwendung selbst bei jedem Login-Versuch
          und jeder Anfrage über „Passwort vergessen“ zusätzlich E-Mail-Adresse,
          IP-Adresse und Zeitpunkt (Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO
          — berechtigtes Interesse an der Verhinderung automatisierter
          Angriffsversuche). Diese Einträge werden nach spätestens 24 Stunden
          automatisch gelöscht.
        </p>
        <p>
          Sicherheitsrelevante Aktionen der Administration auf Useraccounts
          (Anlegen, Rollen-/Profiländerung, (De-)Aktivierung, Löschung,
          Passwort-Reset auslösen, Abmelden auf allen Geräten) werden zusammen
          mit Zeitpunkt, ausführendem Account und IP-Adresse dauerhaft in einem
          nur für Administration einsehbaren Protokoll festgehalten
          (Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO — berechtigtes Interesse
          an der Nachvollziehbarkeit privilegierter Kontoaktionen, u. a. zur
          Aufklärung eines vermuteten kompromittierten Admin-Accounts).
        </p>
        <p>
          Änderungen, die berechtigte Personen im Bearbeiten-Overlay des
          Datenbankbereichs vornehmen, werden ebenfalls dauerhaft protokolliert.
          Gespeichert werden die betroffene Tabelle und Zeile, die geänderten
          Spalten sowie deren jeweilige Werte vor und nach der Änderung,
          zusammen mit Zeitpunkt, ausführendem Account und IP-Adresse. Diese
          Einträge sind nur für die Administration einsehbar und ermöglichen,
          die geänderten Spalten später auf den vorherigen Stand zu setzen.
          (Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO — berechtigtes Interesse
          an der Nachvollziehbarkeit privilegierter Datenbankänderungen und der
          Wiederherstellung versehentlich geänderter Werte.)
        </p>
        <p>
          Tritt ein unerwarteter Serverfehler auf, werden Fehlermeldung,
          Stacktrace, betroffene Route und Zeitpunkt dauerhaft in einem nur für
          Administration einsehbaren Protokoll gespeichert (Rechtsgrundlage:
          Art. 6 Abs. 1 lit. f DSGVO — berechtigtes Interesse an der
          Fehlerdiagnose und einem sicheren Betrieb der Anwendung). Diese
          technischen Diagnosedaten können in Einzelfällen personenbezogene
          Daten enthalten, etwa eine E-Mail-Adresse in der Fehlermeldung eines
          fehlgeschlagenen Mail-Versands.
        </p>
        <p>
          Beim nachträglichen Einladen in ein offenes Gespräch sieht dessen
          Owner die für ihn zugänglichen Charaktere und NPCs mit Figuren- und
          Spielernamen. Die Liste ist nach Typ und Aktivitätsstatus gruppiert;
          ein Suchfeld vergleicht die Eingabe direkt im Browser mit diesen
          bereits angezeigten Namen. Der Suchbegriff wird nicht gespeichert und
          nicht an externe Dienste übermittelt. Erst die ausgewählten Personen
          werden als Teilnehmende im Gespräch hinterlegt (Rechtsgrundlage: Art.
          6 Abs. 1 lit. b DSGVO — Erfüllung des Nutzungsverhältnisses der
          Kampagne). Angemeldete Beteiligte sehen im Dashboard und in ihrer
          Inhaltsübersicht die Namen der übrigen Gesprächsteilnehmenden. Bei
          aktiver Antwortrecht-Reservierung wird außerdem der Name des
          reservierenden Kontos dort und in der Übersicht offener Gespräche für
          GM/Admin angezeigt.
        </p>
        <p>
          Zur Charakterakte gehören freiwillige Angaben zur Größe, zum Gewicht,
          zu Haar-, Augen- und Hautfarbe und zum Geburtsdatum der Spielfigur.
          Diese Angaben erscheinen im Charakterbogen und dessen PDF. Das Alter
          ergibt sich aus dem Geburtsjahr der Figur und dem aktuellen Ingame-Jahr.
          Zur Akte gehören außerdem die{" "}
          <strong>Charakterwerte</strong> (Attribute, Disziplinen, Talente,
          Schwerpunkte, ausgewählte Spezies und Species Abilities, die Rolle,
          ihr Role Bonus und die weiteren Angaben des Bogens; dazu zählen auch
          gewählte Departements, Attribute oder Schwerpunkte einzelner Talente).
          Bei Technomage-Charakteren gehören dazu die gewählte Primärschule,
          schwache Schulen, gelernte Spells sowie der aktuelle Power-Point-
          Stand und der anteilige Regenerationsfortschritt. Für die Berechnung
          des Kontostands wird außerdem das PP-Maximum der letzten Buchung
          gespeichert. Stufe, Spellkapazität und aktuelles PP-Maximum ergeben
          sich aus dem Erfahrungspunkte-Konto und den Charakterattributen.
          Wenn ein Regelmodul aktiviert ist, kommen modulabhängige Ressourcen,
          Statuswerte, erworbene Talente und Prestige-Pfade hinzu. Die
          Charakterakte speichert außerdem gewählte Einträge aus individuellen
          Inhaltslisten eines Moduls. Die Technomage-Sektion speichert
          insbesondere Chaos Points und Verletzungsstress. Die
          Spielleitungskonfiguration des Regelmoduls enthält Regeltexte,
          Spell- und Talentdaten sowie eigene Listen mit Feldern und Einträgen;
          ebenfalls gespeichert wird der Account, der die letzte Änderung
          vorgenommen hat. Dazu gehören das gemeinsame STA-2e-Basismodul und
          optionale, von der Spielleitung verwaltete Module.
          Das erste Blatt veröffentlichter Bögen ist unter „Kampagne → Charaktere“
          für angemeldete Konten mit Kampagnenzugriff einsehbar und als PDF
          zum Speichern und Drucken verfügbar. Es enthält Angaben zur
          Spielfigur, ihr Porträt im gespeicherten Ausschnitt und ihre
          Spielwerte. Im Gesprächsformular erscheinen
          die Namen der möglichen Gesprächspartner und ihrer Spieler:innen.
          Die vollständige Fassung können die zugeordnete Person und die
          Spielleitung ansehen und als PDF exportieren. Vorschau und
          PDF nutzen für gelernte Spells die aktuelle Technomage-Moduldefinition.
          Hinzu kommt ein{" "}
          <strong>Erfahrungspunkte-Konto</strong>. Dieses Konto ist ein
          Buchungsjournal: Jede Gutschrift und jede Steigerung wird dauerhaft
          mit Betrag, Grund, Zeitpunkt und dem Account festgehalten, der sie
          gebucht hat (in der Regel die Spielleitung, bei Steigerungen die
          spielende Person selbst). Setzt die Spielleitung eine abgeschlossene
          Charaktererschaffung zurück, bleibt auch das im Journal stehen: die
          zurückgenommenen Steigerungen werden als Gutschrift gebucht und
          zusätzlich am Charakter vermerkt, bis sie beim erneuten Abschließen
          wieder angewandt werden. Ebenso werden gespielte{" "}
          <strong>Sessions</strong> mit Datum, zugehöriger Mission, automatisch
          gebildetem Titel, AP-Buchungen und Teilnehmerliste gespeichert. Die
          Spielleitung kann dazu mehrere datierte Zusammenfassungsblöcke
          erfassen. Bei veröffentlichten Missionen sind diese Texte mit ihrem
          Ingame-Datum in der allgemeinen Chronologie, der Missionschronik und
          der daraus zusammengestellten Synopsis öffentlich sichtbar. Die
          Missionschronik lässt sich nach Datum sortieren und nach Logbüchern
          oder Log-Einträgen filtern; diese Auswahl ändert nur die Anzeige und
          legt keine zusätzlichen Inhalte an. Die Spielleitung kann außerdem
          kampagnenweite Vorgaben für neue Termine
          speichern: Wochentag, Kalenderwochen-Parität, Uhrzeit und Ort. Diese
          Werte werden beim Planen eines Termins vorausgewählt. Zu- und Absagen
          sowie offene Rückmeldungen der eingeplanten Personen werden mit den
          Namen der Teilnehmenden auf der Kampagnen-Startseite angezeigt. Die
          Spielleitung kann aktive Personen ohne Antwort manuell per E-Mail
          erinnern. Die Nachricht wird einzeln und nur versendet, wenn die
          persönliche Einstellung für E-Mail-Benachrichtigungen eingeschaltet
          ist. Diese Nachrichten dienen der Terminplanung. Die
          öffentliche Session-Ansicht enthält keine AP-Buchungen oder realen
          Spieltermine. Die
          Teilnehmerzuordnung wird mit dem Charakter entfernt, die Session und
          ihre Missionschronik bleiben bestehen. Diese Angaben dienen dem
          Kampagnenbetrieb (Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO —
          Erfüllung des Nutzungsverhältnisses der Kampagne).
        </p>
        <p>
          Angemeldete Personen können unter „Meine Dateien“ zusätzlich
          <strong> private Dokumente</strong> im PDF-, Markdown-, DOCX- oder
          Textformat speichern und sie optional einem eigenen Charakter
          zuordnen. Gespeichert werden die Datei, Dateiname,
          Dateityp, Größe, ein für Vorschau und Export extrahierter Text sowie
          Upload-Zeitpunkt und hochladender Account. Die Person, der der
          Charakter gehört, kann die Dokumente ansehen, herunterladen,
          umbenennen und löschen. Ohne Charakterzuordnung verwaltet sie der
          hochladende Account. Die Spielleitung kann Dokumente veröffentlichter
          Charaktere ansehen und herunterladen; bei Entwürfen gilt das nur mit
          dem zusätzlichen Recht, alle Inhalte zu sehen. Der
          Charakterarchiv-PDF- und JSON-Export stehen nur der Person offen,
          der der Charakter gehört. Die JSON-Datei kann dieselbe Person auf
          der eigenen Charakterseite wieder importieren; dabei werden die
          ausgewählten Charakterdaten serverseitig aktualisiert. Beim
          JSON-Transfer werden weder Portraitdateien noch angehängte Dokumente
          übertragen. Mit dem endgültigen Löschen des Charakters werden
          auch die zugeordneten Dokumente und ihre Metadaten entfernt. Ohne
          Charakterzuordnung bleiben Dokumente bis zum Löschen durch den Account
          in dessen Dateiliste. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO —
          Erfüllung des Nutzungsverhältnisses der Kampagne. Die Such-, Filter-
          und Sortierauswahl in der Dateiliste gilt nur für die aktuelle Anzeige
          und wird nicht dauerhaft gespeichert.
        </p>
        <p>
          Hochgeladene Bilder können zusätzlich in einer persönlichen
          Bildbibliothek gespeichert und in mehreren Inhalten verwendet werden.
          Dort liegen Dateiname, Typ, Größe, Upload-Zeitpunkt und der zugehörige
          Account. Die Bilddateien werden über eine öffentliche Asset-Adresse
          ausgeliefert; wer diese Adresse kennt, kann das Bild abrufen. Beim
          Löschen eines Inhalts bleiben Kopien in der persönlichen Bibliothek
          bestehen, bis die Person sie dort selbst löscht. Die gespeicherten
          Kopien werden auch beim Löschen des Accounts entfernt.
        </p>
        <p>
          Für Inhaltsbilder und eigene gespeicherte Portraits erzeugt die
          Anwendung verkleinerte WebP-Vorschaubilder. Die Vorschau-Endpunkte
          prüfen vor der Auslieferung die aktuelle Sichtbarkeit des zugehörigen
          Inhalts. Die öffentliche Asset-Adresse eines Originalbildes bleibt
          davon unabhängig.
        </p>
        <p>
          Von Hand eingetragene <strong>Chronologie-Ereignisse</strong>{" "}
          speichern Datum, Titel, Kategorie, Teaser, Volltext, beteiligte
          Figuren und den anlegenden Account; hochgeladene Ereignisbilder werden
          ebenfalls dem Ereignis zugeordnet. Diese Ereignisse sind als Teil der
          Kampagnenchronik öffentlich sichtbar. Eigene Ereignisse lassen sich
          bearbeiten und löschen, die Inhaltsmoderation darf sie ebenfalls
          entfernen (Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO).
        </p>
        <p>
          Angemeldete Personen können an Charakteren, Missionen, Logbüchern und
          Datenbank-Einträgen <strong>Notizen</strong> hinterlegen oder eine
          Notiz ohne zugeordneten Eintrag anlegen. Gespeichert werden der Text,
          der schreibende Account, ein gegebenenfalls betroffener Eintrag, der
          Zeitpunkt und die gewählte Sichtbarkeit. Eine Notiz mit der
          Sichtbarkeit „Nur ich“ ist ausschließlich für den schreibenden Account
          abrufbar — auch Spielleitung und Administration sehen sie nicht. Eine
          Notiz „Für die Runde“ ist für angemeldete Personen sichtbar, die den
          zugeordneten Eintrag sehen dürfen; ohne Zuordnung ist sie für alle
          angemeldeten Personen sichtbar. Sie kann zusätzlich von der
          Inhalts-Moderation entfernt werden
          (Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO — Erfüllung des
          Nutzungsverhältnisses der Kampagne). Eigene Notizen lassen sich
          jederzeit selbst löschen; mit dem Konto werden alle eigenen Notizen
          entfernt. Beim endgültigen Löschen eines Inhalts werden die ihm
          zugeordneten Notizen entfernt. Notizen ohne Eintrag bleiben bis zum
          Löschen durch den Account bestehen. Die Such-, Filter- und
          Sortierauswahl der persönlichen Notizübersicht bleibt im Browser und
          wird nicht dauerhaft gespeichert.
        </p>
        <p>
          Zu Gruppennotizen können angemeldete Personen Kommentare schreiben;
          dabei werden Text, Account und Zeitpunkt gespeichert. Notizen können
          Dateien enthalten, die in der Datenbank gespeichert werden und denselben
          Sichtbarkeitsregeln wie die Notiz unterliegen. Beim Löschen der Notiz werden ihre Kommentare und
          Anhänge ebenfalls gelöscht. Bei der optionalen Erstellung einer Notiz
          mit dem Datenbank-Assistenten werden die Frage und passende, für den
          anfragenden Account sichtbare Ausschnitte aus Einsatzberichten und
          Session-Logs an Cloudflare Workers AI übertragen; die Frage wird für
          die Suche zusätzlich an OpenAI übermittelt. Text hinter der Markierung
          <code>{"<!-- private -->"}</code> wird dabei ausgeschlossen. Die
          generierte Notiz wird zunächst privat gespeichert.
        </p>
        <p>
          Beim Bearbeiten von Charakteren, Missionen, Logbüchern und
          Datenbank-Einträgen wird der <strong>bisherige Text</strong> als
          frühere Fassung aufbewahrt, zusammen mit dem Zeitpunkt und dem
          Account, der die Bearbeitung ausgelöst hat. Damit lässt sich ein
          versehentliches Überschreiben rückgängig machen (Rechtsgrundlage: Art.
          6 Abs. 1 lit. b DSGVO — Erfüllung des Nutzungsverhältnisses der
          Kampagne). Aufgehoben werden nur die letzten zwanzig Fassungen je
          Inhalt; ältere fallen automatisch weg, und mit dem endgültigen Löschen
          des Inhalts verschwinden auch seine Fassungen. Einsehbar sind sie
          ausschließlich für die Personen, die den Inhalt auch bearbeiten
          dürfen.
        </p>
        <p>
          Wer unter <code>/user/content</code> „Alles verlinken“ startet, kann
          die eigenen Charaktere, Missionen, Session-Zusammenfassungen,
          Logbücher und Datenbank-Einträge automatisch auf Namen bekannter,
          veröffentlichter Inhalte prüfen lassen. Neue Verweise werden in den
          gespeicherten Texten ergänzt; Gespräche bleiben unberührt. Auch
          manuell gesetzte Wikilinks werden in Vorschau und gespeicherten
          Inhalten anhand der vorhandenen Namen und Slugs aufgelöst. Die
          Verarbeitung erfolgt innerhalb der Anwendung und Datenbank. Es werden
          dafür keine Inhalte an einen zusätzlichen Dienst übermittelt
          (Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO — Bereitstellung der
          gewünschten Verknüpfungsfunktion).
        </p>
        <p>
          Für die persönliche „News“-Übersicht auf dem Dashboard wird pro
          Login-Account gespeichert, welche Neuigkeiten bereits gesehen bzw.
          ausgeblendet wurden (Inhaltstyp, Kennung und Zeitpunkt), damit
          erledigte News nicht erneut angezeigt werden (Rechtsgrundlage: Art. 6
          Abs. 1 lit. b DSGVO — Bereitstellung dieser Komfortfunktion). Es
          werden dabei keine Inhalte, sondern nur Verweise auf bereits gesehene
          Einträge gespeichert.
        </p>
        <p>
          Wer im Login-Bereich Push-Benachrichtigungen aktiviert, erlaubt damit
          die Speicherung einer geräteseitigen Push-Subscription (eine vom
          Browser vergebene Endpoint-URL sowie kryptografische Schlüssel zur
          Verschlüsselung der Benachrichtigung) — keine Klartext-Inhalte,
          ausschließlich zur Zustellung von Benachrichtigungen genutzt
          (Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO — Einwilligung durch
          aktives Aktivieren). Die Subscription wird gelöscht, sobald sie in den
          Einstellungen deaktiviert wird, oder automatisch, sobald sie vom
          Browser für ungültig erklärt wird.
        </p>
        <p>
          Beim Bearbeiten einer bestehenden Mission, eines Logbuchs, eines
          Datenbank-Eintrags oder eines Chronologie-Ereignisses, beim
          Umbenennen eines Charakterdokuments sowie in den modalen Formularen
          für neue Inhalte und Sessions speichert der Editor geänderte
          Formularwerte nach fünf
          Sekunden ohne Eingabe und spätestens alle fünf Sekunden bei
          fortlaufender Eingabe als privaten Zwischenstand in der Datenbank
          (Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO — Bereitstellung der
          Bearbeitungsfunktion). Gespeichert wird erst nach der ersten
          Änderung. Der Zwischenstand ist nur für das Konto abrufbar, das ihn
          angelegt hat, und wird nach erfolgreicher Anlage oder beim
          ausdrücklichen Speichern beziehungsweise Wiederherstellen einer
          früheren Fassung entfernt. Nicht verwendete
          Zwischenstände laufen nach 30 Tagen ab. Sie werden nicht an externe
          Dienste übertragen.
        </p>
        <p>
          Ebenfalls nur auf deinem Gerät, dafür dauerhaft, liegen einzelne{" "}
          <strong>Anzeige-Einstellungen</strong> im{" "}
          <strong>lokalen Speicher</strong> (localStorage) des Browsers: ob der
          Hinweis zu Cookies bereits gelesen wurde, ob das Antwortfeld in einem
          laufenden Gespräch am unteren Rand angeheftet bleiben soll und welche
          Abschnitte der Startseite und des Profils auf- bzw. zugeklappt sind
          (Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO — berechtigtes Interesse
          daran, eine einmal getroffene Wahl nicht bei jedem Aufruf erneut
          abzufragen). Diese Angaben werden nicht an den Server oder Dritte
          übertragen, enthalten keine personenbezogenen Daten und lassen sich
          jederzeit durch Leeren der Websitedaten im Browser entfernen.
        </p>
        <p>
          Für den Offline-Betrieb der installierbaren App (PWA) legt ein{" "}
          <strong>Service Worker</strong> Kopien bereits aufgerufener Seiten
          sowie statischer Dateien (Programmcode, Schriften, Symbole) im lokalen
          Browser-Speicher (Cache Storage) des jeweiligen Geräts ab. Diese
          Kopien verbleiben ausschließlich auf dem Gerät, werden nicht an den
          Server oder Dritte übertragen und ermöglichen, dass bereits besuchte
          Seiten auch ohne Internetverbindung angezeigt werden (Rechtsgrundlage:
          Art. 6 Abs. 1 lit. b DSGVO — Bereitstellung der Anwendung, sowie lit.
          f — berechtigtes Interesse an schnellen Ladezeiten). Der Cache lässt
          sich jederzeit durch Leeren der Websitedaten im Browser bzw.
          Deinstallieren der App vollständig entfernen.
        </p>
        <p>
          Beim Aufruf der Website werden durch den Hosting-Anbieter
          <strong> Netlify, Inc.</strong> (512 2nd Street, Suite 200, San
          Francisco, CA 94107, USA) technisch bedingt folgende Daten im
          Server-Log erfasst:
        </p>
        <p>
          IP-Adresse, Datum und Uhrzeit der Anfrage, aufgerufene URL,
          übertragene Datenmenge, Browsertyp und Betriebssystem.
        </p>
        <p>
          Diese Daten sind für den Betrieb der Website technisch notwendig
          (Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO — berechtigtes Interesse
          an einem sicheren Betrieb). Netlify verarbeitet diese Daten als
          Auftragsverarbeiter gemäß Art. 28 DSGVO. Mehr Informationen:{" "}
          <a
            href="https://www.netlify.com/privacy/"
            target="_blank"
            rel="noreferrer"
          >
            netlify.com/privacy
          </a>
        </p>
        <p>
          Für Live-Aktualisierungen der Website nutzen wir{" "}
          <strong>Ably Realtime Ltd.</strong> (London, Vereinigtes Königreich).
          Der Browser verbindet sich dafür über HTTPS und WebSocket mit den
          benötigten Ably-Realtime-Endpunkten; andere externe Verbindungen
          erlaubt die Browserrichtlinie dafür nicht. Beim Aufbau und Betrieb
          verarbeitet Ably technisch notwendige Verbindungsdaten wie IP-Adresse,
          Zeitpunkt und Verbindungsstatus. Übertragen wird ausschließlich ein
          allgemeines, inhaltsloses Signal, dass sich Inhalte geändert haben;
          Nachrichten, Texte, Nutzerkennungen oder andere Kampagnendaten werden
          nicht über Ably gesendet. Der Browser erhält ein kurzlebiges
          Zugriffstoken, das nur das Abonnieren dieses Signals erlaubt
          (Rechtsgrundlage: Art. 6
          Abs. 1 lit. f DSGVO — berechtigtes Interesse an unmittelbar aktuellen
          Seiten). Ably verarbeitet die Verbindungsdaten als
          Auftragsverarbeiter gemäß Art. 28 DSGVO. Mehr Informationen:{" "}
          <a href="https://ably.com/privacy" target="_blank" rel="noreferrer">
            ably.com/privacy
          </a>{" "}
          und{" "}
          <a
            href="https://render.ably.com/data-processing-addendum"
            target="_blank"
            rel="noreferrer"
          >
            Ablys Auftragsverarbeitungsvereinbarung
          </a>
          .
        </p>
        <p>
          Der Inhalt der Datenbank wird einmal täglich automatisch als
          verschlüsselte Sicherungsdatei über eine verschlüsselte Verbindung in einen nicht
          öffentlichen Speicher („R2“) bei <strong>Cloudflare</strong>{" "}
          (Cloudflare, Inc., San Francisco, USA) hochgeladen. Gesichert wird
          derselbe Datenbestand, den diese Erklärung beschreibt — also auch
          eingestellte Inhalte, Notizen, Gesprächsnachrichten, persönliche
          Dateimetadaten und, in einer eigenen Datei, die Nutzerkonten. Auch
          manuelle Datenbank- und Nutzer-Backups werden verschlüsselt. Zweck ist
          allein die Wiederherstellbarkeit nach einem Datenverlust
          (Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO — berechtigtes Interesse
          an einem ausfallsicheren Betrieb). Sicherungen, die älter als 30 Tage
          sind, werden automatisch gelöscht; ein gelöschtes Konto oder ein
          gelöschter Inhalt kann deshalb noch bis zu 30 Tage lang in einer
          Sicherung enthalten sein. Cloudflare verarbeitet die Daten als
          Auftragsverarbeiter gemäß Art. 28 DSGVO.
          Mehr Informationen:{" "}
          <a
            href="https://www.cloudflare.com/privacypolicy/"
            target="_blank"
            rel="noreferrer"
          >
            cloudflare.com/privacypolicy
          </a>
        </p>
        <p>
          Zusätzlich kann die Administration ein vollständiges PostgreSQL-
          Backup mit den lokalen Client-Werkzeugen erstellen. Dabei werden
          Datenbankinhalte und Nutzerkonten auf den Rechner der ausführenden
          Person übertragen und dort verschlüsselt gespeichert; die Anwendung lädt
          diese Datei nicht zu einem weiteren Dienst hoch. Das Backup enthält
          besonders schützenswerte Daten, darunter Kontodaten und
          Kampagneninhalte, und muss entsprechend sicher aufbewahrt und bei
          Bedarf lokal gelöscht werden.
        </p>

        <h2>3. E-Mail-Versand</h2>
        <p>
          Aktivierungs-Links, Passwort-Reset-Links sowie Benachrichtigungen zu
          abonnierten Inhalten und Gesprächsnachrichten werden über den
          E-Mail-Dienstleister <strong>Resend</strong> (San Francisco, USA)
          verschickt. Nicht jede Benachrichtigung setzt ein Abonnement voraus:
          Kündigt die Spielleitung einen Spieltermin an, für den ein Charakter
          eines Kontos eingeplant ist, geht an dieses Konto eine Mail; ebenso an
          die Spielleitung, die in einem Gespräch für einen nachträglich
          hinzugefügten NPC schreiben soll. In beiden Fällen ergibt sich die
          Benachrichtigung aus der Beteiligung selbst. Wer gar keine
          E-Mail-Benachrichtigungen möchte, schaltet sie in den eigenen
          Einstellungen vollständig ab. Dabei werden E-Mail-Adresse, Name und
          der jeweilige Mailinhalt (z. B. der Link oder der Titel des
          betroffenen Inhalts) an Resend übermittelt. Resend verarbeitet diese
          Daten als Auftragsverarbeiter gemäß Art. 28 DSGVO, ausschließlich zum
          Versand der jeweiligen E-Mail (Rechtsgrundlage: Art. 6 Abs. 1 lit. b
          DSGVO). Mehr Informationen:{" "}
          <a href="https://resend.com" target="_blank" rel="noreferrer">
            resend.com
          </a>
        </p>
        <p>
          Zusätzlich erhält die Administration einmal täglich eine
          Zusammenfassungs-Mail mit den Fehler- und Audit-Log-Einträgen der
          letzten 24 Stunden (siehe Abschnitt 2). Diese Mail geht ausschließlich
          an die Administrations-Accounts und dient dem sicheren Betrieb und der
          Nachvollziehbarkeit privilegierter Aktionen (Rechtsgrundlage: Art. 6
          Abs. 1 lit. f DSGVO); der Versand erfolgt ebenfalls über Resend.
        </p>

        <h2>4. KI-gestützter Datenbank-Assistent und Archiv-Aktualisierung</h2>
        <p>
          Die automatische und durch Admins manuell angestoßene Aktualisierung
          bestehender Datenbank-Einträge nutzt ebenfalls Cloudflare Workers AI.
          Zu diesem Zweck werden die veröffentlichten Texte der betroffenen
          Einträge sowie passende öffentliche Logbuch- bzw. Missionsereignistexte,
          Titel und Ingame-Daten an Cloudflare übermittelt. Entwürfe, gelöschte
          Inhalte und als privat markierte Markdown-Abschnitte werden nicht
          übermittelt. Die Aktualisierung kann je Eintrag im Bearbeiten-Formular
          deaktiviert werden; dies schließt manuell angestoßene KI-Läufe ein.
          Die Ergänzung wird mit Quellenverweis gespeichert. Ein Prüfvermerk
          (Eintrags- und Quell-ID sowie Fingerabdruck der öffentlichen Quelle)
          verhindert wiederholte Verarbeitung derselben Quellfassung.
        </p>
        <p>
          Angemeldete Nutzer:innen können über den Datenbank-Assistenten (
          <code>/rag</code> bzw. unterhalb der Suche auf <code>/search</code>)
          Fragen zum Datenbank-Inhalt in natürlicher Sprache stellen. Zur
          Beantwortung werden die eingegebene <strong>Frage</strong> sowie – im
          Rahmen der Indexierung – die betroffenen{" "}
          <strong>Datenbank-Inhalte</strong> (Texte zu Charakteren, Missionen,
          Berichten, Datenbank-Einträgen und abgeschlossenen Gesprächen) an zwei
          Auftragsverarbeiter in den USA übermittelt:
        </p>
        <p>
          <strong>OpenAI</strong> (OpenAI, L.L.C., San Francisco, USA) wandelt
          die Frage und die Inhaltstexte über die OpenAI-API in numerische
          Vektoren („Embeddings“) um, die die semantische Suche ermöglichen.
          Textabschnitte hinter der Markierung <code>{"<!-- private -->"}</code>
          werden vor der Indexierung entfernt. Übermittelt wird der verbleibende
          Text; nach Angaben von OpenAI werden
          über die API gesendete Daten nicht zum Training der Modelle verwendet.
          Mehr Informationen:{" "}
          <a
            href="https://openai.com/policies/privacy-policy"
            target="_blank"
            rel="noreferrer"
          >
            openai.com/policies/privacy-policy
          </a>
        </p>
        <p>
          <strong>Cloudflare</strong> (Cloudflare, Inc., San Francisco, USA)
          erzeugt aus der Frage und den dazu passenden Inhaltsausschnitten über
          „Workers AI“ die formulierte Antwort. Übermittelt werden die Frage und
          die als Kontext genutzten Ausschnitte. Mehr Informationen:{" "}
          <a
            href="https://www.cloudflare.com/privacypolicy/"
            target="_blank"
            rel="noreferrer"
          >
            cloudflare.com/privacypolicy
          </a>
        </p>
        <p>
          Beide verarbeiten die Daten als Auftragsverarbeiter gemäß Art. 28
          DSGVO, ausschließlich zur Beantwortung der jeweiligen Anfrage
          (Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO — berechtigtes Interesse
          an einer komfortablen Recherche in der eigenen Datenbank). In den
          Kontext einer Antwort fließen nur Inhalte ein, die die fragende Person
          nach ihren Leserechten ohnehin einsehen darf. Der Assistent ist ein
          optionales Zusatzangebot für angemeldete Nutzer:innen; wer ihn nicht
          verwendet, löst keine solche Übermittlung aus.
        </p>
        <p>
          Damit der Assistent nicht versehentlich in Dauerschleife Anfragen an
          diese Anbieter auslöst, ist die Zahl der Fragen pro Minute und Konto
          begrenzt. Dafür speichert die Anwendung zu jeder gestellten Frage das
          Konto und den Zeitpunkt — nicht die Frage selbst (Rechtsgrundlage:
          Art. 6 Abs. 1 lit. f DSGVO — berechtigtes Interesse an der Begrenzung
          kostenpflichtiger Fremdanfragen). Diese Einträge werden nach
          spätestens 24 Stunden automatisch gelöscht.
        </p>

        <h2>5. Datenübertragung in Drittländer</h2>
        <p>
          Netlify, Resend, OpenAI und Cloudflare haben Serverstandorte in den
          USA. Für Ably können im Rahmen des Verbindungsbetriebs ebenfalls
          Daten in Drittländer übermittelt werden. Die Übertragung erfolgt auf
          Basis des EU-US Data Privacy Framework (Angemessenheitsbeschluss der
          EU-Kommission vom Juli 2023) bzw., soweit ein Anbieter diesem nicht
          angeschlossen ist, auf Basis der EU-Standardvertragsklauseln.
        </p>

        <h2>6. Cookies</h2>
        <p>
          Diese Website setzt ausschließlich eigene, technisch notwendige
          Cookies und keine Cookies von Dritten:
        </p>
        <ul>
          <li>
            <code>neo_session</code> hält dich für 30 Tage angemeldet und ist
            notwendig, um den Login-Bereich (<code>/login</code>,{" "}
            <code>/user/…</code>) bereitzustellen — ohne dieses Cookie ist kein
            Login möglich. Es ist <code>HttpOnly</code> gesetzt (kein Zugriff
            durch JavaScript).
          </li>
          <li>
            <code>neo_theme</code> und <code>neo_theme_custom</code> speichern
            das von dir im Profil gewählte Farbschema der Oberfläche (Theme-Name
            bzw. deine individuell überschriebenen Akzentfarben), damit es ohne
            Flackern schon beim Seitenaufbau angewendet wird. Sie enthalten nur
            diese Anzeige-Einstellung, keine personenbezogenen Daten, und sind
            bewusst nicht <code>HttpOnly</code> (das Anzeige-Skript liest sie
            vor dem ersten Rendern aus). Sie werden nur gesetzt, wenn du
            angemeldet bist bzw. ein Theme wählst, und beim Abmelden wieder
            entfernt.
          </li>
          <li>
            <code>neo_ui</code> speichert, ob du im Profil das LCARS-Design
            zugunsten eines schlanken, minimalistischen Interfaces (in einer
            dunklen oder hellen Ausführung) deaktiviert hast, damit diese Wahl
            ohne Flackern schon beim Seitenaufbau angewendet wird. Es enthält
            nur diese Anzeige-Einstellung, keine personenbezogenen Daten, ist
            aus demselben Grund nicht <code>HttpOnly</code>, wird nur bei der
            minimalistischen Ansicht gesetzt und beim Abmelden wieder entfernt.
          </li>
          <li>
            <code>neo_mode</code> speichert, ob du im Profil ein helles oder
            dunkles Erscheinungsbild gewählt hast, <code>neo_font_sans</code>{" "}
            und <code>neo_font_mono</code> die dort gewählten Schriftarten — aus
            demselben Grund und mit denselben Eigenschaften wie{" "}
            <code>neo_ui</code>: reine Anzeige-Einstellung ohne personenbezogene
            Daten, nicht <code>HttpOnly</code>, nur gesetzt, wenn du von der
            Vorgabe abweichst, und beim Abmelden wieder entfernt.
          </li>
        </ul>
        <p>
          Da es sich ausschließlich um unbedingt erforderliche bzw. für die von
          dir ausdrücklich gewünschte Anzeige-Einstellung nötige Cookies
          handelt, ist gemäß § 25 Abs. 2 TTDSG keine Einwilligung erforderlich
          (Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO). Der Cookie-Hinweis beim
          ersten Besuch informiert lediglich darüber, ohne eine Wahlmöglichkeit
          anzubieten, da es keine optionalen Cookies für Tracking, Analyse oder
          Marketing gibt, die man ablehnen könnte.
        </p>
        <p>
          Netlify kann darüber hinaus technische Cookies für den sicheren
          Betrieb setzen (z. B. DDoS-Schutz).
        </p>

        {/* Abschnitt "Externe Schriftarten" entfernt: Antonio und Share Tech
          Mono — und seit v1.29.55 ebenso die im Profil wählbaren Alternativen
          (Inter, Roboto, Open Sans, JetBrains Mono, Roboto Mono, Source Code
          Pro) — werden lokal mit der Anwendung ausgeliefert. Der Browser und
          der Build rufen dafür keine Google-Server auf; eine Übertragung der
          IP-Adresse an Google findet nicht statt. */}

        <h2>7. Deine Rechte</h2>
        <p>
          Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art.
          16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18),
          Datenübertragbarkeit (Art. 20) und Widerspruch (Art. 21 DSGVO).
          Beschwerden kannst du an die zuständige Aufsichtsbehörde richten:
          Landesbeauftragte für Datenschutz und Informationsfreiheit NRW,{" "}
          <a href="https://www.ldi.nrw.de" target="_blank" rel="noreferrer">
            ldi.nrw.de
          </a>
        </p>

        <h2>8. Aktualität</h2>
        <p>Stand: {currentYear}</p>
      </LegalPageLayout>
    </>
  );
}
