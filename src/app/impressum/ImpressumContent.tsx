// Server Component: die Seite ist reiner, statischer Rechtstext ohne jede
// Interaktivität. Früher "use client" allein wegen usePageMeta() — dadurch
// landete der komplette Textbaum zusätzlich im Client-Bundle. Den In-App-
// Titel/Nav-Highlight setzt jetzt der winzige <PageMeta>-Client-Shim.
import PageMeta from "@/components/PageMeta";
import LegalPageLayout from "@/components/lcars/LegalPageLayout";

export default function ImpressumContent() {
  return (
    <>
      <PageMeta title="Impressum" section="impressum" />
      <LegalPageLayout eyebrow="§ 5 TMG" title="Impressum">
        <h2>Angaben gemäß § 5 TMG</h2>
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

        <h2>Hinweis zum Inhalt</h2>
        <p>
          Diese Website ist eine private, nicht-kommerzielle Fansite zur
          Dokumentation einer laufenden Pen-&-Paper-Rollenspielkampagne, die
          Elemente mehrerer Science-Fiction-Franchises miteinander verbindet.
          Sämtliche Inhalte sind fiktional. Die verwendeten Begriffe, Namen und
          das LCARS-Design sind Marken bzw. urheberrechtlich geschützte Werke
          ihrer jeweiligen Rechteinhaber, u. a.:
          <br />
          Star Trek: CBS Studios Inc. / Paramount Global
          <br />
          Stargate: Metro-Goldwyn-Mayer Studios Inc. (MGM)
          <br />
          Perry Rhodan: Pabel-Moewig Verlag KG (Bauer Media Group)
          <br />
          Star Wars: Lucasfilm Ltd. LLC / The Walt Disney Company
          <br />
          Warhammer 40.000: Games Workshop Limited
          <br />
          Star Trek Adventures: Modiphius Entertainment Ltd.
          <br />
          Diese Seite steht in keiner Verbindung zu diesen Unternehmen.
        </p>

        <h2>Funktionen der Plattform</h2>
        <p>
          Datenbank-Einträge können automatisch durch KI aus veröffentlichten
          Missionslogbüchern und Missionsereignissen ergänzt werden. Die
          Ergänzungen sind mit der Quelle versehen und können Fehler enthalten.
          Eine automatische Aktualisierung lässt sich je Eintrag deaktivieren.
        </p>
        <p>
          Angemeldete Personen können auf der Startseite Rückmeldungen zu
          angekündigten Spielterminen abgeben und sehen, wer bereits zu- oder
          abgesagt hat. Die Spielleitung kann Personen ohne Antwort manuell per
          E-Mail erinnern; dabei gelten die persönlichen
          E-Mail-Benachrichtigungseinstellungen. Einzelheiten zur Anzeige und
          Verarbeitung dieser Angaben stehen in der{" "}
          <a href="/datenschutz">Datenschutzerklärung</a>.
        </p>
        <p>
          Die Plattform verwaltet außerdem Charakterwerte, Talente sowie
          freiwillige Angaben zum Aussehen und Geburtsdatum der Spielfiguren.
          Diese Angaben erscheinen auf dem Charakterbogen und in dessen PDF.
          Das dort angezeigte Alter richtet sich nach dem Ingame-Jahr. Bei
          Technomage-Charakteren können Spieler:innen Schulen und Spells
          festlegen. Stufe, Spellkapazität und Power-Point-Maximum folgen der
          STA-2e-AP-Formel und den Attributmodifikatoren. Die Spielleitung kann
          das Technomage-Regelmodul unter „Kampagne“ aktivieren und seinen
          vollständigen Inhalt bearbeiten. Das allgemeine STA-2e-Basismodul ist
          für alle Charaktere aktiv; die Spielleitung kann es bearbeiten und
          auf den Standard zurücksetzen. Weitere Regelmodule lassen sich
          hinzufügen, aktivieren, deaktivieren und löschen. Eigene Module
          können zusätzliche Inhaltslisten mit individuellen Feldern und
          auswählbaren Einträgen enthalten und für passende Charaktere eigene
          Tabs anzeigen. Beim Anlegen und Bearbeiten sind Charakterwerte,
          persönliche Daten, Biografie und Dateien jeweils in eigenen Tabs
          organisiert. Spezies können mehrfach gewählt werden; passende
          Species Abilities sowie STA-2e-Rollenboni werden zum Charakter
          angezeigt. Die Charakterseite führt außerdem
          PP, Chaos Points, Verletzungsstress, Talente und Prestige-Pfade.
          Charakterbogen und PDF enthalten detaillierte Beschreibungen der
          gelernten Spells für Star Trek Adventures (2. Edition) und verwenden
          dafür die aktuelle Spell- und Schuldefinition des Regelmoduls.
        </p>
        <p>
          Unter „Kampagne → Charaktere“ können berechtigte Konten das erste
          Blatt der Bögen veröffentlichter Spielfiguren ansehen, als PDF
          herunterladen und drucken. Mit verfügbaren Gesprächspartnern
          können sie dort ein Gespräch beginnen. Eigene Figuren
          werden unter „Profil → Meine Charaktere“ verwaltet.
        </p>
        <p>
          Für Administrator:innen gibt es ein Statistik-Dashboard mit
          Zugriffszahlen, Anmeldungen der letzten Woche und einer Übersicht
          zuletzt angesehener Inhalte. Die personenbezogene Aufrufliste ist auf
          angemeldete Konten beschränkt und wird nach 90 Tagen gelöscht; Details
          stehen in der <a href="/datenschutz">Datenschutzerklärung</a>.
        </p>
        <p>
          Spieler:innen können Personalakte, Biografie sowie Charakter- und
          Modulwerte auf der eigenen Charakterseite als JSON-Datei herunterladen und in eine
          eigene Figur importieren. Die Datei wird im Browser gespeichert;
          Anhänge und Portraitdateien sind nicht enthalten.
        </p>

        <p>
          Freigegebene Kampagneninhalte können öffentlich gelesen, durchsucht
          und als Markdown oder PDF exportiert werden. Interne Textabschnitte
          hinter der Markierung <code>{"<!-- private -->"}</code> werden in
          öffentlichen Ansichten, Link-Vorschauen, Suchergebnissen, Exporten
          und dem Datenbank-Assistenten ausgelassen. Das gilt auch für
          Session-Log-Ausschnitte in automatisch erstellten Missionsnotizen.
          In autorisierten Bearbeitungsformularen bleibt der vollständige Text
          erhalten.
        </p>

        <h2>Haftung für Inhalte</h2>
        <p>
          Als Diensteanbieter bin ich gemäß § 7 Abs. 1 TMG für eigene Inhalte
          nach den allgemeinen Gesetzen verantwortlich. Eine Pflicht zur
          Überwachung fremder Informationen besteht nicht (§§ 8–10 TMG).
        </p>
        <p>
          Beim Bearbeiten einer bestehenden Mission, eines Logbuchs, eines
          Datenbank-Eintrags oder eines Chronologie-Ereignisses, beim
          Umbenennen eines Charakterdokuments sowie in modalen Formularen für
          neue Inhalte und Sessions sichert der Editor Änderungen automatisch
          als privaten Zwischenstand in der Datenbank. Erst das ausdrückliche
          Speichern übernimmt sie in den Inhalt. Zwischenstände werden nach
          erfolgreicher Anlage oder Bearbeitung entfernt und laufen nach 30
          Tagen ab. Die Einzelheiten
          stehen in der Datenschutzerklärung.
        </p>
        <p>
          Live-Aktualisierungen verwenden den externen Dienst Ably Realtime.
          Welche Verbindungsdaten dabei verarbeitet und welche Inhalte nicht
          übertragen werden, steht in der{" "}
          <a href="/datenschutz">Datenschutzerklärung</a>.
        </p>

        <h2>Urheberrecht</h2>
        <p>
          Die durch den Seitenbetreiber erstellten Inhalte und Werke unterliegen
          dem deutschen Urheberrecht. Vervielfältigung, Bearbeitung, Verbreitung
          oder Verwertung außerhalb der Grenzen des Urheberrechts bedürfen der
          schriftlichen Zustimmung.
        </p>
        <p>
          Die Rechte an den von den Mitspielenden selbst verfassten Inhalten –
          etwa Charakterbiografien, Einsatzberichten, Session-Zusammenfassungen,
          Gesprächen, freien Chronologie-Ereignissen, Datenbank-Einträgen,
          Notizen, Kommentaren und Notizanhängen sowie zusätzlich zu einer Figur
          hinterlegten Dokumenten sowie
          den in der persönlichen Dateiverwaltung gespeicherten Bildern und
          Dokumenten –
          liegen bei den jeweiligen Autor*innen. Das gilt auch für die aus den
          datierten Session-Zusammenfassungen automatisch zusammengestellte
          Missions-Synopsis: Einträge mit gleichem Ingame-Datum stehen dort
          unter einer gemeinsamen Datumsüberschrift. In der Missionschronik
          lassen sich die Session-Zusammenfassungen als „Log-Einträge“ anzeigen
          und nach Datum sortieren. Die optionale Sammelverlinkung ergänzt auf
          Wunsch der angemeldeten Person Verweise auf bekannte Einträge;
          manuelle Wikilinks werden beim Anzeigen ebenfalls zu passenden
          Einträgen aufgelöst, auch wenn deren Name einen Apostroph enthält.
          Diese Verlinkungen ändern nichts an der Autorenschaft oder den
          Rechten am Text.
          Der Seitenbetreiber stellt lediglich die Plattform zur gemeinsamen
          Dokumentation der Kampagne bereit und beansprucht keine darüber
          hinausgehenden Rechte an diesen nutzergenerierten Beiträgen. Der
          Charakter-Owner verwaltet angehängte Dokumente; nicht zugeordnete
          Dokumente und persönliche Bilder verwaltet der hochladende Account.
          Die Spielleitung kann Dateien veröffentlichter Charaktere ansehen und
          herunterladen.
        </p>
        <p>
          In offenen Gesprächen kann der Owner weitere Charaktere und NPCs über
          eine nach Aktivitätsstatus gruppierte, alphabetisch sortierte und
          durchsuchbare Auswahlliste hinzufügen. Die Einladungsfunktion ändert
          nichts an der Autorenschaft der Gesprächsbeiträge. In den Karten
          offener Gespräche werden alle übrigen Teilnehmenden als
          Gesprächspartner angezeigt. Bei aktiver Antwortrecht-Reservierung
          zeigen diese Karten zusätzlich die reservierende Person; die
          Spielleitung sieht sie auch in der offenen Gesprächsübersicht.
        </p>
        <p>
          Der Charakterbogen bildet den Personnel-File-Bogen aus{" "}
          <em>Star Trek Adventures</em> (2. Edition) nach; die Vorlagengrafik
          sowie die Namen, Kategorien, Voraussetzungen und Regeltexte der
          Talente stammen aus diesem Regelwerk. Bei einigen Talenten werden
          zusätzlich Departement, Attribut oder Schwerpunkt gewählt und auf dem
          Charakterbogen angezeigt. Die Rechte daran liegen bei
          Modiphius Entertainment Ltd. bzw. den jeweiligen Rechteinhabern. Sie
          werden hier ausschließlich für den privaten Spielbetrieb dieser
          Kampagne verwendet, nicht öffentlich zugänglich gemacht und nicht
          kommerziell verwertet.
        </p>
      </LegalPageLayout>
    </>
  );
}
