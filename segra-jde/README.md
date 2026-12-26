# Segra jde

Komediální horor do mobilu. Milda se válí na gauči a chce dopít pivo. Segra chodí po bytě a nakukuje do pokojů.

**Hra:** otevři `index.html`. Nic se neinstaluje, funguje offline.
Drž **PIVO** a pij, před otevřením dveří přepni na **DĚLÁM**. Na počítači `A` a `D`.

| Soubor | Co v něm je |
|---|---|
| `assets/config.js` | všechna čísla, mapa bytu, noci, nápoj (`CONFIG.napoj`) |
| `assets/texty.js` | všechny texty |
| `assets/logika.js` | herní logika bez obrazu a zvuku |
| `assets/zvuk.js` | zvuky generované kódem a hlas segry |
| `assets/scena.js` | kreslení |
| `assets/hra.js` | ovládání a propojení |

- **Vlastní hlas segry:** nahraj ho jako `assets/hlaska.mp3`. Jinak mluví český hlas telefonu, a když chybí, zůstane jen text.
- **Ladění:** `index.html?debug=1` ukáže mapu, polohu a stav segry.
- **Test férovosti:** `node --test test/ferovost.mjs`

## Stav

- [x] 1. Hratelný základ: pátek
- [ ] 2. Celá hra: pět nocí, finty, krknutí, Výdrž, ukládání
- [ ] 3. Atmosféra: světlo, animace, leknutí, konec
- [ ] 4. Navíc: nekonečná noc, další hlášky, ikona na plochu
