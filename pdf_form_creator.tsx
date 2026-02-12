// package.json Dependencies:
// npm install pdf-lib pdfjs-dist

import { PDFDocument, PDFTextField, PDFForm, rgb, StandardFonts } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';

// PDF.js Worker Setup
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;

interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TableCell extends Rectangle {
  row: number;
  col: number;
  label?: string;
}

interface DetectedField extends TableCell {
  id: string;
  fieldName: string;
  copyable: boolean;
}

interface DetectionSettings {
  minCellWidth: number;
  minCellHeight: number;
  lineThreshold: number; // Mindestlänge einer Linie um als Umrandung erkannt zu werden
  tolerance: number; // Toleranz für Linienausrichtung
  detectHeaders: boolean;
}

/**
 * Hauptklasse für PDF-Formular-Erstellung mit automatischer Tabellenerkennung
 */
class PDFFormCreator {
  private settings: DetectionSettings;

  constructor(settings?: Partial<DetectionSettings>) {
    this.settings = {
      minCellWidth: 50,
      minCellHeight: 20,
      lineThreshold: 30,
      tolerance: 2,
      detectHeaders: true,
      ...settings
    };
  }

  /**
   * Erkennt horizontale und vertikale Linien im PDF
   */
  private async detectLines(pdfBytes: Uint8Array): Promise<{horizontal: number[], vertical: number[]}> {
    const loadingTask = pdfjsLib.getDocument({ data: pdfBytes });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);
    
    const viewport = page.getViewport({ scale: 1.0 });
    const operatorList = await page.getOperatorList();
    
    const horizontalLines: number[] = [];
    const verticalLines: number[] = [];
    
    // Analysiere PDF-Operationen um Linien zu finden
    for (let i = 0; i < operatorList.fnArray.length; i++) {
      const fn = operatorList.fnArray[i];
      const args = operatorList.argsArray[i];
      
      // PDF Zeichenoperationen: moveTo (21), lineTo (22), stroke (83)
      if (fn === pdfjsLib.OPS.constructPath) {
        const ops = args[0];
        const coords = args[1];
        
        let currentX = 0, currentY = 0;
        let opIndex = 0, coordIndex = 0;
        
        while (opIndex < ops.length) {
          const op = ops[opIndex];
          
          if (op === pdfjsLib.OPS.moveTo) {
            currentX = coords[coordIndex];
            currentY = coords[coordIndex + 1];
            coordIndex += 2;
          } else if (op === pdfjsLib.OPS.lineTo) {
            const targetX = coords[coordIndex];
            const targetY = coords[coordIndex + 1];
            
            const dx = Math.abs(targetX - currentX);
            const dy = Math.abs(targetY - currentY);
            
            // Horizontale Linie
            if (dy < this.settings.tolerance && dx > this.settings.lineThreshold) {
              const y = viewport.height - currentY; // PDF Koordinaten invertieren
              if (!horizontalLines.some(line => Math.abs(line - y) < this.settings.tolerance)) {
                horizontalLines.push(y);
              }
            }
            
            // Vertikale Linie
            if (dx < this.settings.tolerance && dy > this.settings.lineThreshold) {
              if (!verticalLines.some(line => Math.abs(line - currentX) < this.settings.tolerance)) {
                verticalLines.push(currentX);
              }
            }
            
            currentX = targetX;
            currentY = targetY;
            coordIndex += 2;
          }
          opIndex++;
        }
      }
    }
    
    // Sortiere Linien
    horizontalLines.sort((a, b) => b - a); // Top nach Bottom
    verticalLines.sort((a, b) => a - b); // Left nach Right
    
    console.log(`Erkannte Linien: ${horizontalLines.length} horizontal, ${verticalLines.length} vertikal`);
    
    return { horizontal: horizontalLines, vertical: verticalLines };
  }

  /**
   * Erstellt Tabellenzellen aus erkannten Linien
   */
  private createCellsFromLines(
    horizontalLines: number[],
    verticalLines: number[]
  ): TableCell[] {
    const cells: TableCell[] = [];
    
    // Erstelle Zellen aus Schnittpunkten
    for (let row = 0; row < horizontalLines.length - 1; row++) {
      for (let col = 0; col < verticalLines.length - 1; col++) {
        const x = verticalLines[col];
        const y = horizontalLines[row + 1]; // Bottom der Zelle
        const width = verticalLines[col + 1] - x;
        const height = horizontalLines[row] - horizontalLines[row + 1];
        
        // Filtere zu kleine Zellen
        if (width >= this.settings.minCellWidth && height >= this.settings.minCellHeight) {
          cells.push({
            x: x + 2, // Kleine Insets für bessere Darstellung
            y: y + 2,
            width: width - 4,
            height: height - 4,
            row,
            col
          });
        }
      }
    }
    
    return cells;
  }

  /**
   * Versucht Header-Zeilen zu identifizieren
   */
  private identifyHeaders(cells: TableCell[]): TableCell[] {
    if (!this.settings.detectHeaders || cells.length === 0) {
      return cells;
    }
    
    // Erste Zeile als Header markieren
    const firstRowCells = cells.filter(cell => cell.row === 0);
    
    // Entferne Header-Zeile aus den Formularfeldern
    return cells.filter(cell => cell.row > 0);
  }

  /**
   * Generiert sinnvolle Feldnamen basierend auf Position
   */
  private generateFieldName(cell: TableCell, index: number): string {
    // Basierend auf dem Sachkundeerwerb-Formular
    const columnNames = [
      'anwendungsgebiet',
      'anzahl_untersuchungen_a',
      'anzahl_untersuchungen_b', 
      'anzahl_untersuchungen_c',
      'zeitraum',
      'arzt_name',
      'datum_unterschrift'
    ];
    
    if (cell.col < columnNames.length) {
      return `${columnNames[cell.col]}_row${cell.row}`;
    }
    
    return `field_${index}`;
  }

  /**
   * Hauptmethode: Erkennt Tabellen und fügt Formularfelder hinzu
   */
  async detectAndAddFormFields(
    pdfBytes: Uint8Array,
    makeCopyable: boolean = true
  ): Promise<Uint8Array> {
    
    console.log('Starte Tabellenerkennung...');
    
    // 1. Erkenne Linien
    const { horizontal, vertical } = await this.detectLines(pdfBytes);
    
    if (horizontal.length < 2 || vertical.length < 2) {
      throw new Error('Keine ausreichenden Tabellenumrandungen gefunden');
    }
    
    // 2. Erstelle Zellen
    let cells = this.createCellsFromLines(horizontal, vertical);
    console.log(`${cells.length} Tabellenzellen erkannt`);
    
    // 3. Identifiziere und entferne Header
    cells = this.identifyHeaders(cells);
    console.log(`${cells.length} Formularfelder nach Header-Filterung`);
    
    // 4. Konvertiere zu DetectedFields
    const fields: DetectedField[] = cells.map((cell, index) => ({
      ...cell,
      id: `field_${index}`,
      fieldName: this.generateFieldName(cell, index),
      copyable: makeCopyable
    }));
    
    // 5. Lade PDF und füge Formularfelder hinzu
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const form = pdfDoc.getForm();
    const pages = pdfDoc.getPages();
    const firstPage = pages[0];
    
    // Font einbetten
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    
    // Füge jedes Feld hinzu
    for (const field of fields) {
      const textField = form.createTextField(field.fieldName);
      
      textField.addToPage(firstPage, {
        x: field.x,
        y: field.y,
        width: field.width,
        height: field.height,
        borderWidth: 1,
        borderColor: rgb(0.7, 0.7, 0.7),
        backgroundColor: rgb(1, 1, 1),
      });
      
      // Text-Eigenschaften
      textField.setText('');
      textField.setFontSize(10);
      textField.enableReadOnly(false);
      textField.enableMultiline(false);
      
      // Kopierbar machen (wichtig!)
      if (field.copyable) {
        textField.enableCopying();
      }
    }
    
    // Felder nicht flatten - sie sollen editierbar bleiben
    console.log(`${fields.length} Formularfelder erfolgreich hinzugefügt`);
    
    // 6. Speichere PDF
    const modifiedPdfBytes = await pdfDoc.save();
    return modifiedPdfBytes;
  }

  /**
   * Hilfsmethode: Erstellt ein bearbeitbares PDF und lädt es herunter
   */
  async processAndDownload(
    file: File,
    outputFilename: string = 'formular_bearbeitbar.pdf'
  ): Promise<void> {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfBytes = new Uint8Array(arrayBuffer);
      
      const modifiedPdfBytes = await this.detectAndAddFormFields(pdfBytes, true);
      
      // Download
      const blob = new Blob([modifiedPdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = outputFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      console.log('PDF erfolgreich verarbeitet und heruntergeladen!');
    } catch (error) {
      console.error('Fehler beim Verarbeiten des PDFs:', error);
      throw error;
    }
  }
}

// ========================================
// Verwendungsbeispiele
// ========================================

/**
 * Beispiel 1: Einfache Verwendung
 */
async function example1_simple() {
  const formCreator = new PDFFormCreator();
  
  // Von File Input
  const fileInput = document.getElementById('pdfInput') as HTMLInputElement;
  const file = fileInput.files?.[0];
  
  if (file) {
    await formCreator.processAndDownload(file);
  }
}

/**
 * Beispiel 2: Mit benutzerdefinierten Einstellungen
 */
async function example2_customSettings() {
  const formCreator = new PDFFormCreator({
    minCellWidth: 40,
    minCellHeight: 15,
    lineThreshold: 25,
    tolerance: 3,
    detectHeaders: true
  });
  
  const fileInput = document.getElementById('pdfInput') as HTMLInputElement;
  const file = fileInput.files?.[0];
  
  if (file) {
    await formCreator.processAndDownload(file, 'sachkundeerwerb_editierbar.pdf');
  }
}

/**
 * Beispiel 3: Manuelle Verarbeitung
 */
async function example3_manual() {
  const formCreator = new PDFFormCreator();
  
  // PDF laden
  const response = await fetch('sachkundeerwerbstabelle.pdf');
  const arrayBuffer = await response.arrayBuffer();
  const pdfBytes = new Uint8Array(arrayBuffer);
  
  // Verarbeiten
  const modifiedPdfBytes = await formCreator.detectAndAddFormFields(pdfBytes, true);
  
  // Manuell speichern oder weiterverarbeiten
  console.log('PDF verarbeitet, Größe:', modifiedPdfBytes.length);
}

// ========================================
// HTML Integration
// ========================================

/**
 * Beispiel HTML für die Verwendung:
 * 
 * <!DOCTYPE html>
 * <html>
 * <head>
 *   <title>PDF Formular Creator</title>
 * </head>
 * <body>
 *   <h1>PDF Formular-Editor</h1>
 *   <input type="file" id="pdfInput" accept="application/pdf">
 *   <button onclick="processFile()">Verarbeiten</button>
 *   
 *   <script type="module">
 *     import { PDFFormCreator } from './pdf-form-creator.ts';
 *     
 *     window.processFile = async function() {
 *       const formCreator = new PDFFormCreator();
 *       const fileInput = document.getElementById('pdfInput');
 *       const file = fileInput.files[0];
 *       
 *       if (file) {
 *         await formCreator.processAndDownload(file);
 *       }
 *     }
 *   </script>
 * </body>
 * </html>
 */

export { PDFFormCreator, DetectionSettings, DetectedField, TableCell };