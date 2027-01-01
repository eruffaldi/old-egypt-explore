# Nilo 4D

Atlante dell'antico Egitto nello spazio e nel tempo, in un solo file HTML utilizzabile offline.

**Per usarla subito:** scarica [`dist/nilo4d.html`](dist/nilo4d.html) e aprilo nel browser.

Mappa 3D in rilievo e a esagoni dal 4000 a.C. al 642 d.C., reperti del Museo Egizio di Torino, eventi contemporanei in Europa, otto città con tavole storiche e fasi datate.
Codifica: base64 (Option A, priorità alla velocità).

## Uso
- `make test` esegue i test nel container
- `make build` produce `dist/nilo4d.html`
- `make dev` serve la build su http://localhost:3000

Gli asset geografici sono già in `assets/`; `scripts/bake.py` documenta come sono stati generati (sorgenti in `$NILO4D_DATA`, predefinito `./data`).

- `npm run credits` rigenera `CREDITS.md` dai dati

Ogni push su `main` esegue test e build e pubblica l'app con GitHub Pages (`.github/workflows/pages.yml`).

## Licenza

Codice e testi del progetto: [MIT](LICENSE), © 2027 Emanuele Ruffaldi.

Tavole storiche, caratteri, librerie e dati geografici mantengono le proprie licenze. L'elenco completo di fonti, autori e condizioni è in [CREDITS.md](CREDITS.md): due tavole e i ricalchi che ne derivano sono CC BY-SA 3.0, una è CC BY 2.0.

Progetto indipendente, non affiliato al Museo Egizio.
