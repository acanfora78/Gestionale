# MATPSTORE — Tema Shopify 2.0 "Stadio notturno"

Tema Online Store 2.0 originale (Liquid + JSON templates, sections & blocks, vanilla JS)
per l'e-commerce di maglie da calcio **MATPSTORE**.

## 1. Struttura delle cartelle

```
matpstore-theme/
├── assets/
│   ├── base.css                      # token, reset, tipografia, bottoni, header, drawer, card, footer
│   ├── section-*.css                 # un file CSS per sezione (caricato solo dove serve)
│   ├── global.js                     # drawer, modal, header sticky, menu mobile, quantità, utility
│   ├── cart.js                       # carrello AJAX + cart drawer + barra spedizione
│   ├── product.js                    # galleria/zoom, varianti a pillole, personalizzazione, sticky ATC
│   ├── facets.js                     # filtri AJAX, drawer filtri mobile, "carica altri"
│   ├── predictive-search.js          # ricerca predittiva
│   ├── promo-popup.js                # pulsante "10% di sconto" + popup newsletter (sessionStorage)
│   ├── big-shoulders-display-latin.woff2  # font titoli (OFL)
│   └── inter-latin.woff2                  # font testo (OFL)
├── config/
│   ├── settings_schema.json          # colori, font, carrello, social, WhatsApp, personalizzazione…
│   └── settings_data.json
├── layout/
│   ├── theme.liquid
│   └── password.liquid
├── locales/
│   └── it.default.json               # tutte le stringhe del negozio (pronte per traduzione)
├── sections/
│   ├── header-group.json / footer-group.json
│   ├── announcement-bar, header, footer, promo-popup, cart-drawer, cart-icon-bubble
│   ├── hero, promo-banner, league-chips, featured-collection, dual-banner, usp-strip,
│   │   fan-vs-player, team-grid, testimonials, faq, newsletter, rich-text
│   ├── main-collection-banner, main-collection, main-list-collections
│   ├── main-product, related-products
│   ├── main-cart, main-search, predictive-search, main-404, main-page,
│   │   contact-form, order-tracking, main-blog, main-article, main-password, main-customer
├── snippets/
│   ├── css-variables, meta-tags, icon, logo, product-card, price, facets, pagination,
│   ├── cart-drawer, cart-items, free-shipping-bar, size-guide, social-icons, payment-icons,
│   └── pitch-lines, menu-drawer
└── templates/
    ├── index.json, collection.json, collection.campionato.json, collection.nazionali.json,
    ├── product.json, product.gift-card.json, cart.json, search.json, 404.json,
    ├── page.json, page.contact.json, page.tracking.json, blog.json, article.json,
    ├── list-collections.json, password.json, gift_card.liquid
    └── customers/ login, register, account, order, addresses, activate_account, reset_password
```

## 2. Piano delle sezioni

| Pagina | Sezioni (in ordine) |
|---|---|
| Tutte (gruppi) | `announcement-bar` (stagionale, icona, scorrimento) · `header` (logo centrale, mega menu, drawer mobile 2 livelli, ricerca predittiva, account, camion tracking, carrello) · `footer` · `promo-popup` (10% newsletter) · `cart-drawer` |
| Home | `hero` sotto i riflettori · `promo-banner` stagionale (disattivato di default) · `league-chips` · `featured-collection` "Nuovi arrivi 26/27" · `dual-banner` Retrò/Bambino · `usp-strip` · `team-grid` Serie A · `fan-vs-player` · `testimonials` · `faq` · `newsletter` |
| Collezione | `main-collection-banner` · `main-collection` (filtri laterali → drawer su mobile, ordinamento, griglia 4/2, badge %, paginazione o "carica altri") |
| Collezione campionato / nazionali | come sopra + `team-grid` sopra la griglia |
| Prodotto | `main-product` (galleria+zoom, prezzo/barrato/%, taglie a pillole, Fan/Player, nome+numero, guida taglie, box spedizione, WhatsApp, sticky ATC) · `related-products` |
| Carrello | `main-cart` + cart drawer, barra spedizione gratuita |
| Altre | `main-search`, `main-404`, `main-page`, `contact-form`, `order-tracking`, `main-blog`, `main-article`, `main-list-collections`, `main-customer`, `main-password`, gift card |

## 3. Menu di navigazione (Admin → Contenuti → Menu)

Crea un menu `main-menu` con queste voci, nell'ordine:

1. **Campionati Europei** → sottovoci: Serie A, Premier League, LaLiga, Bundesliga, Ligue 1
2. Serie A
3. Mondiali 2026
4. Nuovi Arrivi
5. Nazionali
6. Retrò
7. VIP Club
8. Basket
9. Contattaci → pagina con template `page.contact`
10. Traccia il tuo ordine → pagina con handle `traccia-il-tuo-ordine` e template `page.tracking`
    (l'icona camion nell'header punta lì di default)
11. Canotte Calcio

Un menu `footer` per i link del footer e il menu `main-menu` viene usato sia nel mega menu desktop
sia nel drawer mobile. Voci con sottovoci = freccia e secondo livello con slide.

## 4. Collezioni consigliate

`nuovi-arrivi`, `serie-a`, `premier-league`, `laliga`, `bundesliga`, `ligue-1`, `nazionali`,
`mondiali-2026`, `retro`, `bambino`, `basket`, `canotte`, `vip-club`, `gift-card`.

- Assegna `collection.campionato` alle collezioni dei campionati e `collection.nazionali` a Nazionali:
  mostrano la griglia squadre prima dei prodotti.
- Filtri: installa l'app gratuita **Shopify Search & Discovery** e aggiungi i filtri
  Campionato e Squadra (metafield o tag prodotto), Taglia e Versione (opzioni variante), Prezzo.
- Varianti prodotto: opzione **Taglia** (S, M, L, XL, XXL) e opzione **Versione** (Fan, Player).
  Il tema le mostra entrambe a pillole.
- Gift card: crea un prodotto gift card con tagli 10, 25, 50, 75, 100 € e assegnagli il template
  `product.gift-card` (nasconde personalizzazione e guida taglie).

## 5. Personalizzazione nome e numero

I campi Nome e Numero vengono salvati come *line item properties* (`Nome`, `Numero`).
Per il sovrapprezzo: crea un prodotto nascosto "Personalizzazione maglia" (es. 15 €) e selezionalo in
**Impostazioni tema → Personalizzazione**. Quando il cliente compila i campi, il tema aggiunge al
carrello anche quel prodotto, collegato alla maglia (rimuovendo la maglia dal carrello viene rimossa
anche la personalizzazione collegata).

## 6. Note e limiti

- La soglia di spedizione gratuita è espressa nella valuta principale del negozio.
- La guida taglie usa la tabella del blocco "Taglie e versione" (misure di esempio da verificare
  con il fornitore) oppure il contenuto di una pagina che selezioni.
- Le recensioni sono blocchi vuoti da compilare solo con recensioni reali.
- Il tracciamento apre il sito del corriere (URL modificabile in Impostazioni tema → Tracciamento ordine).

## 7. Font

Big Shoulders Display e Inter sono inclusi in `assets/` (SIL Open Font License 1.1, Google Fonts).
Dal Theme Editor puoi sostituirli con qualsiasi font della libreria Shopify
(Impostazioni tema → Tipografia → "Usa font della libreria Shopify").

## 8. Comandi

```bash
cd matpstore-theme
shopify theme check                       # controllo statico
shopify theme dev --store TUO-NEGOZIO.myshopify.com      # anteprima locale con hot reload
shopify theme push --unpublished --store TUO-NEGOZIO.myshopify.com   # carica come nuovo tema non pubblicato
shopify theme publish --store TUO-NEGOZIO.myshopify.com              # pubblica (dopo averlo verificato)
```
