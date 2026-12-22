# Tagwerk

![Tagwerk-schermafdruk](Tagwerk-Board.png)

[🇬🇧 English](README.md) | [🇩🇪 Deutsch](README.de.md) | [🇫🇷 Français](README.fr.md) | [🇮🇹 Italiano](README.it.md) | [🇵🇱 Polski](README.pl.md) | [🇪🇸 Español](README.es.md) | [🇳🇱 Nederlands](README.nl.md) | [🇨🇿 Čeština](README.cs.md)

---

Probeer het live: [https://adrianbadertscher.github.io/tagwerk-board/](https://adrianbadertscher.github.io/tagwerk-board/)

Jouw persoonlijke Kanban-bord. Jouw gegevens blijven op jouw apparaat. Punt.

Tagwerk is een privé, local-first Kanban-bord, volledig gebouwd met HTML, JavaScript en CSS — geen server, geen accounts, geen cloud, geen build-stap. Open de bestanden, en het werkt. Je taken verlaten nooit je machine — en daarom is Tagwerk niet bedoeld voor teams. Het is jouw bord, voor jouw werk.

## Met dank aan

- Tagwerk maakt gebruik van het lettertype **[JetBrains Mono](https://www.jetbrains.com/lp/mono/)** van JetBrains (SIL Open Font License).
- Dit project is een fork van [Lewis-P-T/kanban-board](https://github.com/Lewis-P-T/kanban-board) — hartelijk bedankt voor deze uitstekende basis!

## Waarom Tagwerk?

De meeste Kanban-tools willen je gegevens. Ze synchroniseren ze, analyseren ze, hosten ze en verdienen er geld mee. Tagwerk neemt de tegenovergestelde houding aan: er is niets te onderscheppen en niets te lekken, omdat alles lokaal in je browser draait en daar wordt opgeslagen. Privé door ontwerp, niet door beleid.

Als je alleen werkt — als ontwikkelaar, schrijver, onderzoeker of planner — heb je geen samenwerkingsplatform nodig. Je hebt een snel, mooi bord nodig dat je privacy respecteert. Dat is Tagwerk.

## Functies

- **Meerdere borden** — maak, hernoem en verwijder borden; organiseer per project of houd een archiefboard aan
- **Rijke kaarten** — titel, beschrijving in Markdown met live voorbeeld, vervaldatum met weekdag (invoer in formaat DD.MM.JJJJ, of via de ingebouwde kalender met week die op zondag begint, rode zondagen en vette werkdagen), tags en een veld «Betreft» met autocompletie uit bestaande items (eigen waarden altijd toegestaan). De Markdown-editor zet automatisch selectievakjes en opsomming stekens door bij Enter (een lege lijstregel beëindigt de lijst), en screenshots kunnen via Ctrl+V worden geplakt als ingesloten afbeeldingen — automatisch geschaald naar max 800px, lokaal opgeslagen in localStorage en opgenomen in JSON-export. Een zoekveld in de werkbalk laat toe een andere kaart op ID of titel te zoeken en als deep link (`[Titel](index.html?detail-id=c42)`) in te voegen. De 📅-knop plaatst een datummarkering (`---- DD.MM.JJJJ HH:MM ----...`) met de cursor op de volgende regel
- **Prioriteiten met kleurcodes** — elke kaart draagt een prioriteit hoog / middel / laag, weergegeven als gekleurde strook binnenin de kaart aan de linkerrand (groen voor laag, amber voor middel, rood voor hoog) — altijd zichtbaar, onafhankelijk van de datumstatus. Scan een kolom en zie in één oogopslag wat eerst aandacht verdient — en pak weken later precies daar weer op waar je was gebleven
- **Traceerbare geschiedenis per kaart** — elke kaart houdt zijn eigen wijzigingslog bij: wat er veranderde, wanneer, en van wat naar wat — titelbewerkingen, prioriteitswijzigingen, vervaldatum-verschuivingen, tag-updates en kolomovergangen («Verplaatst: Planning → Done»). De log staat in de detailweergave van de kaart, nieuwste eerst, met een limiet van de laatste 30 regels
- **Meervoudige selectie** — vink de selectievakjes van meerdere kaarten tegelijk aan en verschuif de hele batch naar een ander bord met «Naar board verschuiven» (bijv. je archief of een toegewijd projectbord). Verse ID's bij aankomst voorkomen botsingen; drag & drop blijft werken ook als filters kaarten verbergen
- **Zichtbare verbindingen** — gekoppelde kaarten worden verbonden door geanimeerde draden («touwen») over het bord; bij het aanwijzen van een kaart gloeien zijn touwen terwijl de andere vervagen
- **Vier-kolommen-workflow** — To Do (ongedateerde inbox), Planning (gedateerd, gegroepeerd per datum), On Hold (gedateerde parkeerstrook) en Done
- **Groeppering per datum** — kaarten in Planning en On Hold zijn gegroepeerd onder datumkoppen. Planning-groepkoppen tonen `aantal/limiet` en worden rood wanneer het WIP-limiet per groep wordt overschreden; de groep van vandaag is oranje in beide kolommen
- **WIP-limiet per groep voor Planning** — configureerbaar in de statistiekweergave; geldt voor elke datumgroep in de Planning-kolom
- **Slimme datumregels** — To Do-kaarten zijn altijd ongedateerd; een datum invoeren op een To Do-kaart verplaatst deze automatisch naar Planning. Een kaart naar On Hold verplaatsen vereist een datum (anders wordt de verplaatsing geweigerd). Een ongedateerde kaart in Planning laten vallen geeft de datum van de valgroep, of vandaag als fallback. Naar To Do verplaatsen wist de datum
- **Automatische promotie van stilstaande kaarten** — bij het laden van een bord verhuizen gedateerde To Do-kaarten naar Planning en elke kaart met een bereikte vervaldatum migreert naar Planning met de datum op vandaag gezet (gelogd in de geschiedenis)
- **Krachtig filteren en zoeken** — filter op tag, betreft, prioriteit en vervaldatum (achterstallig, vandaag vervallen, komende 7 dagen, zonder datum, plus het selectievakje «vandaag of eerder»); elke actieve datumfilter verbergt ook de Done-kolom. Direct zoeken in titels en beschrijvingen met gemarkeerde treffers. Achterstallige kaarten krijgen een dikke rode rand, vandaag-vervallende een oranje
- **Tweerichtingskoppelingen** — koppel kaarten aan elkaar; beide uiteinden blijven automatisch gesynchroniseerd
- **Ongedaan maken / opnieuw** — Ctrl+Z / Ctrl+Y (of Ctrl+Shift+Z), per sessie per bord
- **WIP-limieten** — per kolom en per datumgroep in Planning in te stellen, met visuele waarschuwingen bij overschrijding
- **Statistiekweergave** — totalen, achterstallig, vandaag vervallen, voltooiingspercentage, prioriteitsverdeling, staafdiagram van kaarten per kolom en WIP-limietconfiguratie. Twee subweergaven: **Overzicht** (standaard) en **Objecten** (interactieve kaart: rechthoekige kaarten met `[ID] – Titel`, `#tags` en `@betreft`, Connections als lijnen, sleep om te herpositioneren, klik opent de kaart. Filterveld en kleurdmodus (Duur / Tag / Betreft) boven)
- **Sneltoetsen overal** — / zoeken, n nieuwe taak, s statistieken, ? hulp, Ctrl+S exporteren
- **Diepe links** — deel een URL-fragment zoals index.html?detail-id=c42 om direct een specifieke kaart te openen
- **Drag & drop** — vloeiend slepen van kaarten tussen en binnen kolommen, met sleepindicator; pijlknoppen zijn een touchvriendelijk alternatief
- **Datumsortering per kolom** — kaarten met vervaldatum staan bovenaan elke kolom, oudste eerst; kaarten zonder datum volgen in hun handmatige volgorde en kaarten met dezelfde datum behouden hun handmatige sleepvolgorde
- **Licht en donker thema** — volgt automatisch je systeemvoorkeur en schakelt op elk moment via de werkbalkknop (keuze wordt bewaard); kaarten in On Hold en Done zijn gedimd om op de achtergrond te blijven — grijs in de lichte, donkerder in de donkere modus
- **Hoekig ontwerp** — bewust geen afgeronde hoeken: kolommen, kaarten, velden en knoppen zijn allemaal strak haaks

## Exporteren en importeren

- **Ctrl+S** of de knop Exporteren maakt een back-up van alle borden tegelijk als één JSON-bestand met tijdstempel — opeenvolgende exporten overschrijven elkaar nooit
- Import accepteert óf een volledige bundel óf een klassieke export van één bord; importen komen altijd aan als nieuwe borden, zodat bestaande data nooit wordt overschreven en één corrupte invoer nooit de rest van de back-up meesleept
- De wijzigingsgeschiedenis per kaart reist mee met elke geëxporteerde en verschoven kaart — je audit-spoor overleeft de reis
- Een diepe link leidt altijd naar gearchiveerde kaarten — verborgen is niet verdwenen

## 8 talen

Duits, Engels, Frans, Italiaans, Pools, Spaans, Nederlands en Tsjechisch — automatisch gedetecteerd uit je browser, altijd omschakelbaar, lokaal bewaard. Zelfs de afkortingen van weekdagen volgen de actieve taal.

## Privacy door ontwerp

- Geen server, geen telemetrie, geen analytics — Tagwerk stuurt niets ergens heen
- Alleen lokale opslag — je borden leven in de localStorage van je browser, op jouw apparaat
- Gevalideerde import — geïmporteerde data wordt gezuiverd en tegen een schema gecontroleerd, niet blindelings vertrouwd
- Nul afhankelijkheden — vier bestanden, pure HTML/CSS/JS; je kunt elke regel lezen

## Aan de slag

Geen installatie. Geen registratie. Geen build-proces.

- Download of kloon deze repository
- Open `index.html` in een moderne browser
- Maak je eerste kaart

Dat is alles. Je gegevens staan op jouw apparaat — en nergens anders.

### Tech-stack

| Laag | Technologie |
| --- | --- |
| Structuur | Semantische HTML met `<dialog>`-modals |
| Logica | Vanilla JavaScript (ES6+) |
| Stijl | Handgeschreven CSS, custom properties, `prefers-color-scheme` |
| Opslag | localStorage (per bord, plus bord-metadata) |
| Afhankelijkheden | Geen |

Werkt offline, vanuit een lokale map of gehost op elke statische bestandsserver (bijv. GitHub Pages).

## Niet voor teams — en trots daarop

Tagwerk is bewust voor één gebruiker. Geen avatars, geen mentions, geen activiteitenfeeds, geen notificaties die om je aandacht vechten. Wil je samenwerken, gebruik dan een teamtool met je team. Als het alleen jij en je werk betreft, geeft Tagwerk je focus — zonder je gegevens weg te geven.

> Geleverd met JetBrains Mono, © The JetBrains Mono Project Authors, SIL Open Font License 1.1 — zie `fonts/OFL.txt`

Eenvoudig, lokaal, en alleen van jou. Probeer Tagwerk vandaag.
