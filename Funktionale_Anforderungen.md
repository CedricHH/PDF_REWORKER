# **Funktionale Anforderungen (Lastenheft)**

**Projekt:** Interaktiver PDF Creator

## **1\. Einleitung**

Das System soll es ermöglichen, basierend auf einer Konfigurationsdatei dynamische Formulare im Web darzustellen und diese als identisch aussehende, interaktive PDF-Dateien zu exportieren.

## **2\. Benutzerrollen**

* **Administrator/Entwickler:** Erstellt und pflegt die JSON-Konfigurationen (Strukturdefinition).  
* **Endanwender:** Nutzt das Web-Formular zur Dateneingabe (Vorschau) und lädt das PDF herunter, um es lokal weiterzubearbeiten oder zu archivieren.

## **3\. Kernfunktionen**

### **3.1 Konfigurationssteuerung (Single Source of Truth)**

* **REQ-F-01:** Das Layout und der Inhalt des Dokuments müssen vollständig durch eine JSON-Datei definierbar sein.  
* **REQ-F-02:** Änderungen an der JSON-Datei müssen sich unmittelbar auf Web-Ansicht und PDF-Export auswirken, ohne Code-Anpassungen.

### **3.2 Web-Vorschau (Browser Rendering)**

* **REQ-F-03:** Der Benutzer sieht eine visuelle Repräsentation des Dokuments im Browser.  
* **REQ-F-04:** Die Web-Ansicht muss interaktiv sein (Checkboxen anklickbar, Textfelder beschreibbar).  
* **REQ-F-05:** Die Web-Ansicht muss Layout-getreu zum späteren PDF sein (WYSIWYG \- What You See Is What You Get).

### **3.3 PDF-Export**

* **REQ-F-06:** Der Benutzer kann das Dokument als PDF-Datei herunterladen.  
* **REQ-F-07 (One-to-One):** Das PDF muss visuell exakt der Web-Vorschau entsprechen (Positionierung, Schriftarten, Seitenumbrüche).  
* **REQ-F-08 (Interaktivität):** Formularelemente im PDF müssen als echte AcroForm-Widgets nutzbar sein (keine flachen Bilder).

## **4\. Unterstützte Formularelemente**

### **4.1 Textfelder (Single & Multi-line)**

* Eingabe von Freitext.  
* Unterstützung von Labels (Beschriftungen).

### **4.2 Checkboxen**

* Umschaltbarer Status (An/Aus).  
* Visuelles Feedback (Häkchen oder Kreuz).  
* Export als natives PDF-Checkbox-Widget.

### **4.3 Auswahlfelder (Select / Dropdown)**

* Auswahl einer Option aus einer vordefinierten Liste.  
* Export als natives PDF-Choice-Widget (ComboBox).

### **4.4 Datumswähler (Date Picker)**

* **Web:** Nutzung eines Kalender-Widgets zur komfortablen Auswahl.  
* **PDF:** Darstellung als validiertes Textfeld mit Formatvorgabe (z.B. TT.MM.JJJJ), da PDF keine nativen Kalender-Popups unterstützt.

## **5\. Nicht-Funktionale Anforderungen (User Experience)**

* **REQ-UX-01:** Der Export-Vorgang sollte bei Standard-Dokumenten (1-3 Seiten) unter 2 Sekunden dauern.  
* **REQ-UX-02:** Die Anwendung muss in modernen Browsern (Chrome, Edge, Firefox, Safari) funktionieren.