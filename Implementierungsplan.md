# **Implementierungsplan: PDF Creator Engine**

**Version:** 1.0

**Status:** Entwurf

**Basierend auf:** Analysebericht Hybrid-Architektur (React-PDF \+ pdf-lib)

Dieser Plan skizziert die phasenweise Entwicklung der Engine zur Erstellung interaktiver PDFs aus einer JSON-Konfiguration.

## **Phase 1: Fundament & Schema-Definition (Woche 1-2)**

**Ziel:** Definition der "Single Source of Truth" und Aufsetzen der Projektstruktur.

* **1.1 Projekt-Setup:**  
  * Initialisierung des Repositories (Monorepo oder dediziertes Frontend-Repo).  
  * Installation der Kern-Abhängigkeiten: react, @react-pdf/renderer, pdf-lib, zod (für Schema-Validierung).  
* **1.2 JSON-Schema Entwicklung:**  
  * Definition der Datenstruktur für Formularelemente (Input, Checkbox, Select, Date).  
  * Festlegung des Koordinaten-/Layout-Systems (Entscheidung: Millimeter als Basiseinheit vs. Flexbox-Regeln).  
  * *Deliverable:* Ein valides JSON-Schema (TypeScript Interface / Zod Schema) und 3 Beispiel-Konfigurationen (Einfach, Komplex, Mehrseitig).  
* **1.3 Asset-Management:**  
  * Auswahl und Bereitstellung der Schriftarten (TTF/OTF) für Embedding (Web & PDF).

## **Phase 2: Web-Renderer / Preview-Engine (Woche 3-4)**

**Ziel:** Visuelle Darstellung der Konfiguration im Browser (HTML/DOM).

* **2.1 Canvas-Komponente:**  
  * Erstellung eines Containers, der A4-Proportionen (ISO 216\) im Browser simuliert (CSS aspect-ratio).  
  * Implementierung der Umrechnungslogik (mm zu px).  
* **2.2 Komponenten-Bibliothek (Web):**  
  * Entwicklung von React-Komponenten für jeden Feldtyp (TextInput, Checkbox, Select, DatePicker).  
  * Styling der Komponenten, sodass sie dem späteren PDF-Look entsprechen (Rahmen, Padding, Fonts).  
* **2.3 State Management:**  
  * Implementierung eines lokalen States, der Nutzereingaben in der Web-Vorschau erfasst.

## **Phase 3: PDF-Layout Engine (Visuell) (Woche 5-6)**

**Ziel:** Generierung des PDF-Gerüsts mittels @react-pdf/renderer.

* **3.1 Layout-Mapping:**  
  * Implementierung der korrespondierenden @react-pdf Komponenten für das JSON-Schema.  
  * Sicherstellung, dass Layout-Attribute (Flexbox, Margins) von Yoga-Layout korrekt interpretiert werden.  
* **3.2 Font-Registrierung:**  
  * Korrekte Einbindung der Fonts via Font.register zur Vermeidung von Encoding-Fehlern.  
* **3.3 Platzhalter-Strategie:**  
  * Anstatt echter Formularfelder rendert diese Phase visuelle Platzhalter (Rechtecke, Linien), die Layout und Textfluss definieren.  
  * *Meilenstein:* Der PDF-Export sieht optisch perfekt aus, ist aber noch komplett statisch ("flach").

## **Phase 4: Interaktivitäts-Layer (Post-Processing) (Woche 7-8)**

**Ziel:** Injektion der AcroForms mittels pdf-lib.

* **4.1 Pipeline-Integration:**  
  * Abfangen des Blobs/Streams aus Phase 3\.  
  * Laden des Dokuments in pdf-lib.  
* **4.2 Widget-Factory:**  
  * Entwicklung einer Logik, die über das JSON-Schema iteriert und Koordinaten matcht.  
  * Implementierung von form.createTextField(), form.createCheckBox(), etc. an den Positionen der Platzhalter aus Phase 3\.  
* **4.3 Appearance Streams:**  
  * Generierung der visuellen Zustände für Checkboxen (Angekreuzt vs. Leer) mittels Zeichenbefehlen (Drawing Instructions).  
  * Injektion der Optionen für Dropdown-Menüs (Selects).

## **Phase 5: Feinschliff & Qualitätssicherung (Woche 9-10)**

**Ziel:** Edge Cases, Scripts und Performance.

* **5.1 Datums-Logik:**  
  * Hinzufügen von AcroJS-Skripten für Datumsvalidierung/-formatierung in den Textfeldern.  
* **5.2 Performance:**  
  * Auslagerung des Generierungsprozesses in einen Web Worker, um das UI nicht zu blockieren.  
* **5.3 Cross-Reader Testing:**  
  * Validierung der Formulare in Adobe Acrobat, Chrome PDF Viewer, macOS Vorschau und Foxit.  
  * Bugfixing von Darstellungsfehlern (insb. Checkbox-Icons).