# Nilo 4D: specifica

## Requisiti utente
- UR-001 Vedere l'antico Egitto su una mappa geografica corretta, nel tempo (4000 a.C. – 642 d.C.).
- UR-002 Confrontare l'Egitto con gli eventi contemporanei in Europa e dintorni.
- UR-003 Passare dai reperti del Museo Egizio al luogo e all'epoca d'origine.
- UR-004 Avere anche una mappa semplificata a esagoni, da gioco di strategia.
- UR-005 Conoscere fonti e incertezza di ogni dato.
- UR-006 Usarla sul telefono, anche senza rete.
- UR-007 Approfondire i luoghi su Wikipedia e Google Maps.
- UR-008 Entrare nelle città con pianta nota e confrontare fonte, mappa ed esagoni.

## Requisiti e tracciabilità
| ID | Requisito | Da | Verifica |
|---|---|---|---|
| SR-01 | I luoghi cadono sulla mappa e sulla terraferma (0,15°) | UR-001 | test SR-01 (2) |
| SR-02 | Periodi continui, regni ordinati, sincronismi noti | UR-001 | test SR-02 (3) |
| SR-03 | Ogni evento e reperto cita una fonte e sta nell'arco del suo luogo | UR-002, UR-005 | test SR-03 (3) |
| SR-04 | Reperti con luogo valido o provenienza ignota dichiarata | UR-003 | test SR-04 |
| SR-05 | Salto all'evento precedente e successivo | UR-002 | test SR-05 |
| SR-06 | Confronto dei progressi per quattro aree | UR-002 | test SR-06 |
| SR-07 | Link Wikipedia e Google Maps per ogni luogo | UR-007 | test SR-07 (2) |
| SR-08 | Divisione mappa/testo regolabile e ricordata su telefono | UR-006 | test SR-08, prova nel browser |
| SR-09 | Otto piante di città con fonte storica, pianta ed esagoni; monumenti nel tempo | UR-008 | test SR-09 (3), prova visiva |
| SR-10 | Scarto medio dei punti di controllo sotto 80 m (Tebe 130 m) | UR-008 | test SR-10 |
| SR-11 | Almeno due tavole per città, fasi datate di mura, strade e quartieri | UR-008 | test SR-11 (4) |
| SSR-06 | Similitudine pixel–metri invertibile | SR-10 | test SSR-06 |
| SSR-01 | Proiezione equirettangolare, parallelo 36° N, invertibile | SR-01 | test SSR-01 |
| SSR-02 | Nessun anno zero | SR-02 | test SSR-02 |
| SSR-03 | Controllo politico per anno e punto | UR-004 | test SSR-03 |
| SSR-04 | Griglia esagonale coerente | UR-004 | test SSR-04 |
| SSR-05 | Payload base64 decodificato dopo il primo rendering | UR-006 | test SSR-05 |

## Rischi
| Rischio | Mitigazione |
|---|---|
| Falsa precisione delle date | Etichette «indicativa», «discussa», «tradizionale»; cronologia dichiarata |
| Confini letti come reali | Bordi sfumati e avviso; zone definite come cerchi |
| Costa moderna presa per antica | Nota nelle Fonti; rimossi lago Nasser e canale di Suez |
| Sale cambiate dopo un riallestimento | Avviso nella scheda Museo |
| Blocco del main thread | Payload non eseguibile, decodifica differita, rendering solo su richiesta |
| WebGL o archivio locale assenti | Testi consultabili senza mappa; accessi protetti da try/catch |
| Ricalco delle piante impreciso | Scarto mostrato nella scheda; per Amarna e Babilonia è dichiarata l'assenza di verifica indipendente |
| Fasi urbane lette come certe | Date dichiarate indicative; estensioni ipotetiche segnalate nelle epoche |
