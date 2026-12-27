# Kolonie

Tahová osadnická hra pro 3–4 hráče, kteří se střídají u jednoho zařízení (hot-seat).
Běží celá v prohlížeči, bez serveru.

```bash
npm install
npm run dev       # vývojový server
npm test          # testy herního jádra
npm run coverage  # testy + pokrytí (práh 90 % pro src/engine)
npm run build     # statický build do dist/
```

## Struktura

- `src/engine/` – čistá herní logika bez Reactu: `types`, `board` (geometrie, generování), `rules` (validace), `reducer` (`applyAction`), `scoring`, `rng`
- `src/ui/` – React komponenty, vykreslení plánu v SVG se zoomem a posunem
- `src/i18n/cs.ts` – všechny texty UI
- `src/tests/` – testy (Vitest)

## Stav vývoje

- [x] Milník 1: kostra, typy, generování a vykreslení plánu se zoomem, seed
- [x] Milník 2: zakládání a základní tah
- [ ] Milník 3: zloděj a sedmička
- [ ] Milník 4: obchod
- [ ] Milník 5: akční karty a bonusy
- [ ] Milník 6: ukládání a dotáhnutí

## Další hry ve sbírce

- [`flusani/index.html`](flusani/index.html) – retro hra Flusání, jeden soubor bez závislostí. Spustíš ji dvojklikem, obtížnost se ladí v `NASTAVENI` na začátku skriptu.
