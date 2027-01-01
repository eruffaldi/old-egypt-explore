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

## Attribuzioni
- three.js, licenza MIT, https://github.com/mrdoob/three.js. Copyright © 2010-2025 three.js authors
- Natural Earth, pubblico dominio, https://www.naturalearthdata.com
- Immagini NASA Blue Marble e topografia, dal pacchetto three-globe (MIT), https://github.com/vasturiano/three-globe
- Font Marcellus e Alegreya Sans, SIL Open Font License 1.1, via Fontsource
- Fonti storiche: elenco completo nella scheda «Fonti» e in `src/data.ts`

## Piante storiche (Wikimedia Commons)

Le immagini in `assets/plans/` sono ritagliate e ricompresse in WebP. Ogni tavola mantiene la propria licenza.

- Thèbes. Plan général de la portion de la vallée du Nil, Description de l’Égypte, rilievi della spedizione napoleonica (1798–1801). Pubblico dominio. https://commons.wikimedia.org/wiki/File:Th%C3%A8bes._Plan_g%C3%A9n%C3%A9ral_de_la_portion_de_la_Vall%C3%A9e_du_Nil_qui_comprend_les_ruines_(NYPL_b14212718-1267931).jpg
- General Karte von Theben, K. R. Lepsius, Denkmäler, Abth. I Bl. 73 (rilievo 1842–1845). Pubblico dominio. https://commons.wikimedia.org/wiki/File:Lepsius-Projekt_tw_1-2-073.jpg
- Generalplan der Ruinen von El Amarna, K. R. Lepsius, Denkmäler aus Aegypten und Aethiopien, Abth. I Bl. 63 (rilievo 1843–1845). Pubblico dominio. https://commons.wikimedia.org/wiki/File:Lepsius-Projekt_tw_1-1-65.jpg
- Plan des ruines de Tell el-Amarna, É. Prisse d’Avennes, Histoire de l’art égyptien. Riproduzione di rawpixel da New York Public Library (1878). CC BY 2.0. https://commons.wikimedia.org/wiki/File:Plan_of_the_ruins_of_Tell_el-Amarna_from_Histoire_de_l%27art_%C3%A9gyptien_(1878)_by_%C3%89mile_Prisse_d%27Avennes._Original_from_The_New_York_Public_Library._Digitally_enhanced_by_rawpixel._(50623605491).jpg
- Situationsplan des Pyramidenfeldes von Gizeh, K. R. Lepsius, Denkmäler aus Aegypten und Aethiopien, Abth. I Bl. 14 (rilievo 1842–1845). Pubblico dominio. https://commons.wikimedia.org/wiki/File:Lepsius-Projekt_tw_1-1-16.jpg
- Pyramides de Memphis. Plan topographique des pyramides et des environs, Description de l’Égypte, rilievi della spedizione napoleonica (1798–1801). Pubblico dominio. https://commons.wikimedia.org/wiki/File:Pyramides_de_Memphis._Plan_topographique_des_pyramides_et_des_environs_(NYPL_b14212718-1268174).jpg
- Carte de l’antique Alexandrie et de ses faubourgs, Mahmoud Bey el-Falaki, per il viceré d’Egitto (1866). Pubblico dominio. https://commons.wikimedia.org/wiki/File:Mahmoud_Bey,_Memoire_sur_l%27Antique_Alexandrie_(1872),_1866.jpg
- Alexandria, pianta con legenda, O. Puchstein, in Pauly-Wissowa, Realencyclopädie I (1893). Pubblico dominio. https://commons.wikimedia.org/wiki/File:Pauly-Wissowa_I1_1379-Map-Alexandria.png
- Plan of Ruins, City of Babylon, Pianta degli scavi tedeschi, pubblicata nel 1905 (1905). Nessuna restrizione nota. https://commons.wikimedia.org/wiki/File:Plan_of_Ruins_of_Babylon_1905.jpg
- Babylon map, Marco Prins e Jona Lendering, Livius.org (moderna). CC BY-SA 3.0. https://commons.wikimedia.org/wiki/File:Babylon_map.png
- Plan of Athens, approximate date 200 A.D., W. R. Shepherd, Historical Atlas (1911). Pubblico dominio. https://commons.wikimedia.org/wiki/File:Shepherd-c-022-023.jpg
- Plan of the Acropolis of Athens, W. R. Shepherd, Historical Atlas (1911). Pubblico dominio. https://commons.wikimedia.org/wiki/File:Shepherd-c-022-023.jpg
- Plan of Imperial Rome, approximate date 350 A.D., W. R. Shepherd, Historical Atlas (1911). Pubblico dominio. https://commons.wikimedia.org/wiki/File:Shepherd-c-022-023.jpg
- Plan of Republican Rome, approximate date 40 B.C., W. R. Shepherd, Historical Atlas (1911). Pubblico dominio. https://commons.wikimedia.org/wiki/File:Shepherd-c-022-023.jpg
- Pompeji, Maßstab 1:12 000, Meyers Konversations-Lexikon, vol. 13 (fine Ottocento). Pubblico dominio. https://commons.wikimedia.org/wiki/File:Meyers_b13_s0220_b1.png
- Map of settling phases of Pompeii, Marcus Cyron (attribuzione di Commons) (moderna). CC BY-SA 3.0. https://commons.wikimedia.org/wiki/File:Map_of_setteling_phases_of_Pompeii.png
