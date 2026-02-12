# **Technische Requirements (Pflichtenheft)**

**Kontext:** Hybrid-Ansatz (React \+ pdf-lib)

## **1\. Systemarchitektur**

* **Client-Side Only:** Die gesamte PDF-Generierung muss im Browser des Clients stattfinden. Es darf kein dedizierter PDF-Backend-Server notwendig sein (Datenschutz, Latenz, Hosting-Kosten).  
* **Framework:** Die Anwendung wird als React-Komponente (oder Hook) realisiert.

## **2\. Tech Stack & Bibliotheken**

* **Layout-Engine:** @react-pdf/renderer zur Berechnung des visuellen Layouts (Nutzung der Yoga Layout Engine).  
* **PDF-Manipulation:** pdf-lib zur Injektion der interaktiven Formularfelder (AcroForms) und Metadaten-Bearbeitung.  
* **Schema-Validierung:** Einsatz von zod oder ajv zur Laufzeit-Validierung der JSON-Konfiguration.

## **3\. Daten & Schema**

* **Maßeinheiten:** Das System muss intern mit abstrakten Einheiten (vorzugsweise Millimeter) arbeiten.  
  * Umrechnung Web: 1 mm ≈ 3.78 px (bei 96 DPI).  
  * Umrechnung PDF: 1 mm ≈ 2.835 pt.  
* **Schriftarten:** Nutzung von ttf oder otf Dateien. System-Fonts (Arial, Times) dürfen nicht ohne Embedding verwendet werden, um Cross-Platform-Konsistenz zu garantieren.

## **4\. Rendering-Pipeline (Hybrid)**

Der Export-Prozess muss in zwei Stufen erfolgen:

1. **Rendering Pass:** Generierung eines statischen PDF-Blobs durch @react-pdf/renderer. Hierbei werden Formularelemente als visuelle Platzhalter (Bounding Boxes) gezeichnet.  
2. **Hydration Pass:** Laden des Blobs in pdf-lib. Iteration über die Konfiguration und Erstellung der Widget Annotations (Form Fields) exakt an den Koordinaten der Platzhalter.

## **5\. AcroForm Spezifika**

* **Appearance Streams (AP):** Für Checkboxen und Radio-Buttons müssen explizite Appearance Streams („On“ und „Off“ States) generiert werden, um die Sichtbarkeit in Apple Preview und PDF.js zu gewährleisten.  
* **JavaScript Injection (AcroJS):** Für Datumsfelder und Validierungen ist (optional) AcroJS einzubetten.  
* **Flattening:** Statische Texte und Layout-Elemente müssen "geflacht" sein, während Formularfelder auf dem Annotation-Layer liegen.

## **6\. Performance & Constraints**

* **Web Workers:** Um das Einfrieren des Main-Threads während der pdf-lib Verarbeitung zu verhindern, sollte die Generierung in einem Web Worker stattfinden.  
* **Speicher:** Optimierung auf geringen Speicherverbrauch (Stream-Verarbeitung wo möglich), um Abstürze auf mobilen Geräten (iOS Safari Resource Limits) zu vermeiden.