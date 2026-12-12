# sprite-sheet-generator

Browser-based sprite sheet generator with PNG export.

## Come funziona

### 1. Carica i frame

![Stato iniziale](demo-screenshots/03-empty-start.png)

Trascina una o più immagini nel pannello **Frames** oppure selezionale con **browse files**. Puoi caricare PNG, JPEG e WebP.

### 2. Genera e rifinisci la sprite sheet

![Frame caricati e disposizione automatica](demo-screenshots/01-loaded-and-arranged.png)

1. I frame appariranno nell'elenco a sinistra.
2. Premi **Auto arrange**: il programma usa le dimensioni maggiori tra i frame e propone colonne e righe con meno spazi inutilizzati.
3. Modifica colonne, righe, dimensioni, padding e margin per affinare il risultato.
4. Trascina i frame nell'elenco per cambiarne l'ordine.
5. Usa zoom, **Fit**, annulla e ripristina mentre lavori sulla preview.

### 3. Controlla proporzioni, sfondo ed export

![Controlli layout](demo-screenshots/02-layout-controls.png)

- Attiva **Square frame** per mantenere larghezza e altezza sincronizzate.
- Usa `128*2`, `64+32` o altre espressioni nei campi numerici.
- **Transparent background** mantiene l'alpha channel nell'export PNG.
- Al termine premi **Export PNG**.

## Caratteristiche

- Disposizione automatica bilanciata usando le dimensioni maggiori dei texture caricati.
- Modifica manuale di griglia, frame, padding e margin.
- Riordino dei frame tramite drag and drop.
- Frame quadrati sincronizzati.
- Zoom, Fit, undo e redo.
- Esportazione PNG con sfondo trasparente opzionale.

## Scorciatoie

- Undo: `Ctrl+Z` / `Cmd+Z`
- Redo: `Ctrl+Y`, `Ctrl+Shift+Z` / `Cmd+Y`, `Cmd+Shift+Z`
