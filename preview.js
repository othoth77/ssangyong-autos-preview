/* ssangyong.autos — DESIGN PREVIEW. Static, client-side only.
 * Data = local snapshot of the LIVE catalogue (assets/catalog.json, fetched read-only by fetch-assets.sh).
 * No network writes, no orders, no accounts, no calls to the production API at runtime. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var main = $('#main');
  var CAT = null;
  var state = { selected: null, confirmed: null };
  try { state.confirmed = localStorage.getItem('sy-preview-vehicle'); } catch (e) {}

  var AD1 = { href: 'https://wa.me/21698999660?text=Bonjour%2C%20je%20cherche%20une%20pi%C3%A8ce%20pour%20ma%20SsangYong', src: 'assets/ad-1.png', w: 2172, h: 116, alt: 'Contactez-nous sur WhatsApp pour trouver votre pièce SsangYong' };
  var AD2 = { href: 'https://wa.me/21698999660?text=Bonjour%2C%20je%20souhaite%20commander%20une%20pi%C3%A8ce%20SsangYong', src: 'assets/ad-2.png', w: 1804, h: 872, alt: 'Pièces auto et accessoires SsangYong livrés partout en Tunisie, paiement à la livraison, assistance WhatsApp' };
  function ad(slot, a, label) {
    return '<aside class="sy-ad sy-ad--' + slot + (slot === 'sidebar' ? '' : ' sy-container') + '" data-slot="' + slot + '" aria-label="Publicité">' +
      (label ? '<span class="sy-ad__label">Publicité · slot <code>' + slot + '</code></span>' : '') +
      '<div class="sy-ad__frame"><a href="' + a.href + '" target="_blank" rel="noopener" aria-label="WhatsApp ssangyong.autos (nouvelle fenêtre)">' +
      '<img src="' + a.src + '" width="' + a.w + '" height="' + a.h + '" alt="' + esc(a.alt) + '" loading="lazy"></a></div></aside>';
  }

  /* ---------- temporary model imagery (clearly labelled, never presented as catalogue photos) ---------- */
  var BODY = {
    suv:    'M40 150 L60 118 Q72 96 100 92 L150 66 Q160 60 176 60 L292 60 Q308 60 318 70 L352 100 L378 108 Q392 112 392 128 L392 150 Z',
    pickup: 'M30 150 L44 118 Q54 100 80 96 L120 72 Q130 64 146 64 L216 64 Q228 64 232 76 L238 100 L388 100 Q396 100 396 110 L396 150 Z',
    sedan:  'M26 150 L36 126 Q44 112 70 108 L124 80 Q138 72 160 72 L250 72 Q270 72 284 84 L318 106 L374 114 Q394 118 396 136 L396 150 Z',
    mpv:    'M34 150 L46 112 Q54 92 74 82 L112 60 Q122 54 140 54 L330 54 Q352 54 364 74 L388 116 Q394 126 394 138 L394 150 Z',
    cross:  'M40 150 L56 122 Q66 104 92 100 L144 72 Q156 66 172 66 L278 66 Q296 66 308 78 L344 106 L372 112 Q390 116 390 132 L390 150 Z',
    cabrio: 'M40 150 L56 122 Q66 106 92 104 L130 96 L150 82 L176 82 L188 96 L346 102 L374 110 Q390 114 390 130 L390 150 Z'
  };
  var TINT = ['#263E63', '#565D66', '#2A2E34', '#8FA3C7', '#626870', '#16181C', '#001C48', '#B7BCC3'];
  function bodyOf(m) {
    if (/Sports|Musso/.test(m)) return 'pickup';
    if (/Chairman/.test(m)) return 'sedan';
    if (/Rodius/.test(m)) return 'mpv';
    if (/Tivoli|XLV/.test(m)) return 'cross';
    if (/Cabrio/.test(m)) return 'cabrio';
    return 'suv';
  }
  function placeholder(m, i) {
    var c = TINT[i % TINT.length], b = bodyOf(m);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 315">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3F4F6"/><stop offset="1" stop-color="#DADDE2"/></linearGradient></defs>' +
      '<rect width="420" height="315" fill="url(#g)"/><ellipse cx="214" cy="212" rx="190" ry="14" fill="#16181C" opacity=".12"/>' +
      '<g transform="translate(0,46)"><path d="' + BODY[b] + '" fill="' + c + '"/>' +
      '<circle cx="110" cy="150" r="26" fill="#16181C"/><circle cx="110" cy="150" r="11" fill="#C7CBD1"/>' +
      '<circle cx="320" cy="150" r="26" fill="#16181C"/><circle cx="320" cy="150" r="11" fill="#C7CBD1"/></g>' +
      '<text x="210" y="268" text-anchor="middle" font-family="Oswald,Arial Narrow,sans-serif" font-size="22" font-weight="600" fill="#16181C">' + esc(m) + '</text>' +
      '<text x="210" y="292" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="11" fill="#9A5216">SILHOUETTE TEMPORAIRE — PAS UNE PHOTO</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function modelImg(m) {
    var i = CAT.models.indexOf(m);
    if (CAT.modelImages[m]) return { src: 'assets/models/actyon-i.png', real: true };
    return { src: placeholder(m, i), real: false };
  }
  function slug(m) { return CAT.modelSlugs[m]; }
  function bySlug(s) { return CAT.models.filter(function (m) { return slug(m) === s; })[0]; }

  /* ---------- components ---------- */
  var CHECK = '<span class="sy-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></span>';
  function modelCard(m) {
    var im = modelImg(m), sel = state.selected === m;
    return '<button type="button" class="sy-model-card" role="radio" aria-checked="' + sel + '" tabindex="' + (sel ? 0 : -1) + '" data-model="' + esc(m) + '">' +
      '<div class="sy-model-card__img"><img src="' + im.src + '" alt="SsangYong ' + esc(m) + '" loading="lazy">' +
      (im.real ? '' : '<span class="pv-tag">Image temporaire</span>') + '</div>' +
      '<div class="sy-model-card__body"><span class="sy-model-card__name">' + esc(m) + '</span>' + CHECK + '</div></button>';
  }
  function selector(models, opts) {
    opts = opts || {};
    var groups = '';
    if (opts.grouped) {
      var fam = {};
      models.forEach(function (m) { var f = m.split(' ')[0]; (fam[f] = fam[f] || []).push(m); });
      Object.keys(fam).forEach(function (f) {
        groups += '<div class="sy-model-group"><h3>' + esc(f) + '</h3><div class="sy-model-grid" style="--cols:5">' + fam[f].map(modelCard).join('') + '</div></div>';
      });
    } else {
      groups = '<div class="sy-model-grid" style="--cols:' + (opts.cols || 6) + '">' + models.map(modelCard).join('') + '</div>';
    }
    return '<form class="sy-selector" data-selector novalidate>' +
      '<div class="sy-selector__label"><h2 id="selLbl">' + (opts.title || 'Mon véhicule') + '</h2>' + (opts.extra || '') + '</div>' +
      '<div role="radiogroup" aria-labelledby="selLbl">' + groups + '</div>' +
      '<div class="sy-confirm' + (opts.sticky ? ' sy-confirm--sticky' : '') + '">' +
      '<button type="submit" class="sy-btn sy-btn--primary" data-confirm aria-describedby="selStatus">Voir les pièces</button>' +
      '<span class="sy-confirm__status" id="selStatus" aria-live="polite"></span></div></form>';
  }
  function refreshSelector(form) {
    var btn = $('[data-confirm]', form), st = $('#selStatus', form);
    $$('.sy-model-card', form).forEach(function (c, i) {
      var on = c.getAttribute('data-model') === state.selected;
      c.setAttribute('aria-checked', on);
      c.tabIndex = on || (!state.selected && i === 0) ? 0 : -1;
    });
    if (state.selected) {
      btn.removeAttribute('aria-disabled'); btn.textContent = 'Voir les pièces ' + state.selected;
      st.textContent = 'Sélectionné : ' + state.selected + ' — confirmez pour continuer.';
    } else {
      btn.setAttribute('aria-disabled', 'true'); btn.textContent = 'Voir les pièces';
      st.textContent = 'Sélectionnez un modèle.';
    }
  }
  function catCard(c, current) {
    return '<a class="sy-cat-card" href="#/categorie/' + c.id + '"' + (current ? ' aria-current="page"' : '') + '>' +
      '<div class="sy-cat-card__img"><img src="assets/categories/' + c.image.split('/').pop() + '" alt="" loading="lazy"></div>' +
      '<div class="sy-cat-card__body"><div class="sy-cat-card__name">' + esc(c.name) + '</div>' +
      '<div class="sy-cat-card__sub">' + (c.sub.length ? c.sub.length + ' sous-catégories' : 'Toutes les pièces') + '</div></div></a>';
  }
  function crumbs(items) {
    return '<nav class="sy-crumbs" aria-label="Fil d\'Ariane"><ol>' + items.map(function (it, i) {
      return '<li>' + (i < items.length - 1 ? '<a href="' + it[1] + '">' + esc(it[0]) + '</a>' : '<span aria-current="page">' + esc(it[0]) + '</span>') + '</li>';
    }).join('') + '</ol></nav>';
  }
  var ICON_PART = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>';
  function skeletons(n) {
    var s = '';
    for (var i = 0; i < n; i++) s += '<div class="sy-product"><div class="sy-product__img sy-skel"></div><div class="sy-product__body"><div class="sy-skel" style="height:10px;width:40%"></div><div class="sy-skel" style="height:14px;width:85%"></div><div class="sy-skel" style="height:18px;width:30%;margin-top:12px"></div></div></div>';
    return s;
  }
  function exampleCards(cat, subs) {
    var pool = subs.length ? subs : (cat.sub.length ? cat.sub : [cat.name]);
    var out = '';
    for (var i = 0; i < 6; i++) {
      var name = pool[i % pool.length];
      out += '<article class="sy-product"><div class="sy-product__img">' + ICON_PART + '<span>Photo à venir</span><span class="pv-tag">Exemple fictif</span></div>' +
        '<div class="sy-product__body"><span class="sy-ref">RÉF. EXEMPLE-' + String(i + 1).padStart(3, '0') + '</span>' +
        '<span class="sy-product__name">' + esc(name) + ' — carte d\'exemple</span>' +
        (state.confirmed ? '<span class="sy-compat">Compatibilité à vérifier : ' + esc(state.confirmed) + '</span>' : '') +
        '<span class="sy-price">— TND</span>' +
        '<button class="sy-btn sy-btn--ghost" data-demo="Aperçu : aucune commande n\'est possible.">Demander le prix</button></div></article>';
      if (i === 2) out += '';
    }
    return out;
  }
  function emptyState(q) {
    return '<div class="sy-empty"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6"/></svg>' +
      '<h2>' + (q ? 'Aucune pièce pour « ' + esc(q) + ' »' : 'Aucune pièce publiée pour le moment') + '</h2>' +
      '<p>Le catalogue LIVE renvoie actuellement 0 produit (instantané du ' + CAT._date + '). Demandez votre pièce sur WhatsApp, nous la trouvons pour vous.</p>' +
      '<a class="sy-btn sy-btn--whatsapp" href="https://wa.me/21698999660?text=Bonjour%2C%20je%20cherche%20une%20pi%C3%A8ce%20pour%20ma%20SsangYong" target="_blank" rel="noopener">Demander sur WhatsApp</a></div>';
  }

  /* ---------- pages ---------- */
  var TRUST = [['Livraison partout en Tunisie', 'M3 7h11v9H3zM14 10h4l3 3v3h-7'], ['Paiement à la livraison', 'M3 7h18v10H3zM7 12h.01M17 12h.01'], ['Assistance WhatsApp', 'M4 20l1.5-4A8 8 0 1 1 9 19z'], ['Pièces d\'origine et adaptables', 'M12 3l7 4v5c0 4-3 7-7 9-4-2-7-5-7-9V7z']];
  function pageHome() {
    return ad('hero', AD2) +
      '<section class="sy-intro sy-on-inverse"><div class="sy-container"><span class="sy-eyebrow">Pièces détachées SsangYong</span>' +
      '<h1>Toutes les pièces pour votre SsangYong</h1><p class="sy-intro__lead">Trouvez la bonne pièce par modèle, par catégorie ou par référence.</p>' +
      '<form class="sy-search sy-search--hero" role="search" data-search><label class="sy-visually-hidden" for="q-hero">Rechercher</label><input id="q-hero" name="q" type="search" placeholder="Ex. plaquettes de frein, filtre à huile…"><button class="sy-btn sy-btn--primary">Rechercher</button></form>' +
      selector(CAT.models.slice(0, 6), { title: 'Mon véhicule', extra: '<a href="#/modeles" style="color:#fff;font-weight:600">Tous les modèles (' + CAT.models.length + ')</a>' }) +
      '</div></section>' +
      '<div class="sy-container sy-section" style="padding-bottom:0"><div class="sy-trust">' + TRUST.map(function (t) { return '<div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + t[1] + '"/></svg>' + t[0] + '</div>'; }).join('') + '</div></div>' +
      '<section class="sy-section"><div class="sy-container"><div class="sy-section__head"><h2>Trouvez votre pièce par catégorie</h2><a href="#/categories">Toutes les catégories</a></div>' +
      '<div class="sy-cat-grid">' + CAT.categories.slice(0, 8).map(function (c) { return catCard(c); }).join('') + '</div></div></section>' +
      ad('inline', AD2, true) +
      '<section class="sy-section"><div class="sy-container"><div class="sy-section__head"><h2>Pièces les plus demandées</h2></div>' + emptyState() + '</div></section>';
  }
  function pageModels() {
    return '<div class="sy-container">' + crumbs([['Accueil', '#/'], ['Modèles', '#/modeles']]) +
      '<h1 class="sy-page-title">Choisissez votre SsangYong</h1><p style="color:var(--sy-color-text-secondary);margin:0">Sélectionnez votre modèle puis confirmez. La sélection seule ne change pas de page.</p>' +
      '<div class="pv-note">Aperçu : 1 photo réelle sur 17 dans le catalogue LIVE (Actyon I). Les 16 autres cartes montrent une <strong>silhouette temporaire</strong> par type de carrosserie — ce ne sont pas des images officielles (I-1).</div></div>' +
      '<div class="sy-hide-sm">' + ad('inline', AD2, true) + '</div>' +
      '<div class="sy-container">' + selector(CAT.models, { grouped: true, sticky: true, title: CAT.models.length + ' modèles' }) + '</div>';
  }
  function pageModel(s) {
    var m = bySlug(s);
    if (!m) return page404();
    var im = modelImg(m);
    return '<div class="sy-container">' + crumbs([['Accueil', '#/'], ['Modèles', '#/modeles'], [m, '#/modele/' + s]]) +
      '<section class="sy-model-hero"><div class="sy-model-hero__img"><img src="' + im.src + '" alt="SsangYong ' + esc(m) + '" fetchpriority="high">' +
      (im.real ? '<span class="pv-tag" style="background:#E9F4EC;color:#2A7047;border-color:#2A7047">Photo du catalogue LIVE</span>' : '<span class="pv-tag">Silhouette temporaire — pas une photo</span>') + '</div>' +
      '<div><span class="sy-eyebrow">SsangYong</span><h1>' + esc(m) + '</h1>' +
      '<p class="sy-model-hero__meta">Identifiant catalogue : <code class="sy-ref">' + esc(s) + '</code><br>Génération, années et motorisations : non fournies par le catalogue — non inventées ici.</p>' +
      '<form class="sy-search" role="search" data-search><label class="sy-visually-hidden" for="q-model">Rechercher une pièce pour ce modèle</label><input id="q-model" name="q" type="search" placeholder="Pièce pour ' + esc(m) + '…"><button class="sy-icon-btn" aria-label="Rechercher"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg></button></form>' +
      '<div class="sy-model-hero__cta"><a class="sy-btn sy-btn--primary" href="#/categories">Voir toutes les pièces</a><a class="sy-btn sy-btn--ghost" href="#/modeles">Changer de modèle</a></div></div></section></div>' +
      ad('hero', AD2, true) +
      '<section class="sy-section"><div class="sy-container"><div class="sy-section__head"><h2>Catégories pour ' + esc(m) + '</h2></div><div class="sy-cat-grid">' + CAT.categories.map(function (c) { return catCard(c); }).join('') + '</div></div></section>';
  }
  function pageCategories() {
    var cards = CAT.categories.map(function (c) { return catCard(c); });
    cards.splice(8, 0, '<div class="sy-grid-break sy-hide-sm">' + ad('inline', AD2, true).replace(' sy-container', '') + '</div>');
    return '<div class="sy-container">' + crumbs([['Accueil', '#/'], ['Catégories', '#/categories']]) +
      '<h1 class="sy-page-title">Catégories de pièces</h1>' + vehicleSummary() +
      '<div class="sy-cat-grid" style="margin-top:24px">' + cards.join('') + '</div></div>' +
      '<div class="pv-mobile-ad">' + ad('inline', AD2, true) + '</div>';
  }
  function vehicleSummary() {
    return state.confirmed
      ? '<p>Véhicule : <strong>' + esc(state.confirmed) + '</strong> · <a href="#/modeles">Changer</a> · <button class="sy-chip" data-clear-vehicle>Retirer ✕</button></p>'
      : '<p style="color:var(--sy-color-text-secondary)">Aucun véhicule confirmé · <a href="#/modeles">Choisir mon modèle</a></p>';
  }
  function listing(cat, q) {
    var subs = cat ? cat.sub : [];
    return '<div class="sy-toolbar"><button class="sy-btn sy-btn--ghost sy-filter-btn" data-toggle-filters aria-expanded="false" aria-controls="filters">Filtres</button>' +
      '<form class="sy-search" role="search" data-search><label class="sy-visually-hidden" for="q-list">Rechercher</label><input id="q-list" name="q" type="search" value="' + esc(q || '') + '" placeholder="Rechercher dans le catalogue…"><button class="sy-icon-btn" aria-label="Rechercher"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg></button></form>' +
      '<label class="sy-visually-hidden" for="sort">Trier</label><select id="sort" class="sy-select"><option>Pertinence</option><option>Prix croissant</option><option>Prix décroissant</option><option>Référence</option></select>' +
      '<span class="sy-state-switch" role="group" aria-label="État de démonstration"><button aria-pressed="false" data-state="loading">Chargement</button><button aria-pressed="true" data-state="empty">Vide (LIVE)</button><button aria-pressed="false" data-state="example">Exemple de mise en page</button></span></div>' +
      '<div class="sy-listing"><aside><form class="sy-filters" id="filters" aria-label="Filtres">' +
      (subs.length ? '<fieldset><legend>Sous-catégorie</legend>' + subs.map(function (s) { return '<label><input type="checkbox" name="sub" value="' + esc(s) + '"> ' + esc(s) + '</label>'; }).join('') + '</fieldset>' : '') +
      '<fieldset><legend>Véhicule</legend><label><input type="checkbox" name="compat"' + (state.confirmed ? '' : ' disabled') + '> Compatible ' + (state.confirmed ? esc(state.confirmed) : '(confirmez un véhicule)') + '</label></fieldset>' +
      '<fieldset><legend>Disponibilité</legend><label><input type="checkbox" name="stock"> En stock</label></fieldset>' +
      '<fieldset><legend>Qualité</legend><label><input type="checkbox" name="q1"> Origine</label><label><input type="checkbox" name="q2"> Adaptable</label></fieldset>' +
      '<button type="reset" class="sy-btn sy-btn--ghost sy-btn--block">Réinitialiser</button></form>' +
      ad('sidebar', AD2, true) + '</aside>' +
      '<div><div class="sy-active-filters" id="activeFilters" aria-live="polite"></div><div id="results" aria-live="polite"></div></div></div>';
  }
  function pageCategory(id) {
    var c = CAT.categories.filter(function (x) { return x.id === id; })[0];
    if (!c) return page404();
    return '<div class="sy-container">' + crumbs([['Accueil', '#/'], ['Catégories', '#/categories'], [c.name, '#/categorie/' + id]]) +
      '<section class="sy-cat-head"><div class="sy-cat-head__img"><img src="assets/categories/' + c.image.split('/').pop() + '" alt="' + esc(c.name) + '"></div>' +
      '<div><span class="sy-eyebrow">Catégorie</span><h1 class="sy-page-title">' + esc(c.name) + '</h1>' + vehicleSummary() +
      (c.sub.length ? '<ul class="sy-chips">' + c.sub.map(function (s) { return '<li><button class="sy-chip" aria-pressed="false" data-subchip="' + esc(s) + '">' + esc(s) + '</button></li>'; }).join('') + '</ul>' : '') +
      '</div></section>' + listing(c) + '</div>';
  }
  function pageSearch(q) {
    var ql = (q || '').toLowerCase();
    var hits = ql ? CAT.categories.filter(function (c) { return (c.name + ' ' + c.sub.join(' ')).toLowerCase().indexOf(ql) >= 0; }) : [];
    return '<div class="sy-container">' + crumbs([['Accueil', '#/'], ['Recherche', '#/recherche?q=' + encodeURIComponent(q || '')]]) +
      '<h1 class="sy-page-title">' + (q ? 'Résultats pour « ' + esc(q) + ' »' : 'Catalogue') + '</h1>' + vehicleSummary() +
      (hits.length ? '<p style="margin:0 0 12px">Catégories correspondantes :</p><div class="sy-cat-grid" style="margin-bottom:24px">' + hits.map(function (c) { return catCard(c); }).join('') + '</div>' : '') +
      listing(null, q) + '</div>';
  }
  function pageAds() {
    return '<div class="sy-container">' + crumbs([['Aperçu', '#/'], ['Système publicitaire', '#/publicite']]) +
      '<h1 class="sy-page-title">Système publicitaire</h1><p>Les 4 slots du Design System (§7.10). AD-1 et AD-2 sont les fichiers originaux du site LIVE, vérifiés par empreinte, affichés en <code>width:100%; height:auto</code> : ni recadrage, ni étirement, ni surimpression ; lien et <code>target="_blank"</code> identiques au LIVE.</p>' +
      '<div class="pv-table-wrap"><table class="pv-slot-table"><thead><tr><th>Créa</th><th>Fichier LIVE</th><th>Dimensions</th><th>SHA-256 attendu</th><th>Vérification navigateur</th></tr></thead><tbody>' +
      '<tr><td>AD-1</td><td>assets/images/publicité_001.png</td><td>2172×116</td><td class="pv-hash">1df159c5…317fd7df</td><td id="chk-ad1">…</td></tr>' +
      '<tr><td>AD-2</td><td>assets/images/publicité_automobile_moderne_et_dynamique.png</td><td>1804×872</td><td class="pv-hash">b6c9a226…c225bc09</td><td id="chk-ad2">…</td></tr></tbody></table></div>' +
      '<h2 style="margin:32px 0 8px;font-size:var(--sy-text-h2)">Slot <code>top</code></h2><p>Tout en haut de chaque page (voir au-dessus de la barre marine). Défile avec la page ; seul le header blanc est collant.</p>' +
      '<h2 style="margin:32px 0 8px;font-size:var(--sy-text-h2)">Slot <code>hero</code></h2></div>' + ad('hero', AD2, true) +
      '<div class="sy-container"><h2 style="margin:32px 0 8px;font-size:var(--sy-text-h2)">Slot <code>inline</code> et <code>sidebar</code></h2>' +
      '<div class="pv-ad-demo"><div><div class="pv-wire">Contenu (grille)</div>' + ad('inline', AD2, true).replace(' sy-container', '') + '<div class="pv-wire">Contenu (grille, suite)</div></div>' +
      '<div><div class="pv-wire" style="min-height:220px">Filtres</div>' + ad('sidebar', AD2, true) + '</div></div>' +
      '<p class="pv-note">Sidebar : aucune campagne dédiée 1:2 n\'existe ; AD-2 (créa par défaut) y est centrée à son propre ratio, sans recadrage. Masqué sous 1024 px (§7.10).</p></div>';
  }
  function pageContact() {
    return '<div class="sy-container" style="max-width:var(--sy-container-narrow)">' + crumbs([['Accueil', '#/'], ['Contact', '#/contact']]) +
      '<h1 class="sy-page-title">Contact</h1><p>Page secondaire (gabarit §8.8, contenu étroit 820 px). Seuls les canaux déjà publiés sur le site LIVE sont repris ; adresse, téléphone et horaires ne sont pas inventés.</p>' +
      '<a class="sy-btn sy-btn--whatsapp" href="https://wa.me/21698999660?text=Bonjour%2C%20je%20vous%20contacte%20depuis%20ssangyong.autos" target="_blank" rel="noopener">Écrire sur WhatsApp</a></div>' + ad('inline', AD2, true);
  }
  function page404() {
    return '<div class="sy-container sy-section">' + emptyState().replace('Aucune pièce publiée pour le moment', 'Page introuvable') + '</div>';
  }

  /* ---------- results state machine (preview only) ---------- */
  function renderResults(mode) {
    var box = $('#results'); if (!box) return;
    var cat = CAT.categories.filter(function (x) { return location.hash.indexOf('/categorie/' + x.id) >= 0; })[0];
    var subs = $$('#filters input[name=sub]:checked').map(function (i) { return i.value; });
    var chips = $$('#filters input:checked').map(function (i) { return '<button class="sy-chip" aria-pressed="true" data-unfilter="' + esc(i.name + '|' + i.value) + '">' + esc(i.name === 'sub' ? i.value : i.parentNode.textContent.trim()) + ' ✕</button>'; });
    $('#activeFilters').innerHTML = chips.join('');
    $$('[data-subchip]').forEach(function (b) { b.setAttribute('aria-pressed', subs.indexOf(b.getAttribute('data-subchip')) >= 0); });
    var q = ($('#q-list') || {}).value;
    if (mode === 'loading') box.innerHTML = '<div class="sy-product-grid" aria-busy="true">' + skeletons(6) + '</div><p class="sy-visually-hidden">Chargement des pièces…</p>';
    else if (mode === 'example') box.innerHTML = '<div class="pv-note">Mise en page d\'exemple : cartes <strong>fictives</strong>, sans prix ni stock réels. Le catalogue LIVE ne contient aucun produit.</div><div class="sy-product-grid">' + exampleCards(cat || { name: q || 'Pièce', sub: [] }, subs) + '</div>';
    else box.innerHTML = emptyState(q);
    box.setAttribute('data-mode', mode);
  }

  /* ---------- router ---------- */
  function route() {
    var h = location.hash.replace(/^#/, '') || '/';
    var path = h.split('?')[0], qs = h.split('?')[1] || '';
    var q = decodeURIComponent((qs.match(/(?:^|&)q=([^&]*)/) || [])[1] || '').replace(/\+/g, ' ');
    var parts = path.split('/').filter(Boolean), nav = parts[0] || 'home', html;
    state.selected = state.confirmed && CAT.models.indexOf(state.confirmed) >= 0 ? state.confirmed : null;
    if (nav === 'home') html = pageHome();
    else if (nav === 'modeles') html = pageModels();
    else if (nav === 'modele') html = pageModel(parts[1]);
    else if (nav === 'categories') html = pageCategories();
    else if (nav === 'categorie') { html = pageCategory(parts[1]); nav = 'categories'; }
    else if (nav === 'recherche') html = pageSearch(q);
    else if (nav === 'publicite') html = pageAds();
    else if (nav === 'contact') html = pageContact();
    else html = page404();
    main.innerHTML = html;
    $$('.sy-nav a').forEach(function (a) { a.toggleAttribute('aria-current', false); if (a.getAttribute('data-nav') === (nav === 'modele' ? 'modeles' : nav)) a.setAttribute('aria-current', 'page'); });
    $$('[data-selector]').forEach(refreshSelector);
    if ($('#results')) { renderResults('loading'); setTimeout(function () { if ($('#results') && $('#results').getAttribute('data-mode') === 'loading') { renderResults('empty'); setSwitch('empty'); } }, 900); setSwitch('loading'); }
    if (nav === 'publicite') verifyAds();
    $$('[data-search] input').forEach(function (i) { if (q && !i.value) i.value = q; });
    closeDrawer(); window.scrollTo(0, 0); main.focus({ preventScroll: true });
    updateChip();
  }
  function setSwitch(m) { $$('[data-state]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-state') === m); }); }
  function updateChip() {
    var chip = $('#vehicleChip');
    $('#vehicleLabel').textContent = state.confirmed || 'Mon véhicule';
    chip.classList.toggle('is-set', !!state.confirmed);
    chip.href = state.confirmed ? '#/modele/' + slug(state.confirmed) : '#/modeles';
  }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(function () { el.hidden = true; }, 2600); }

  /* protected-asset check in the browser: SHA-256 of the bytes actually served to the page */
  function verifyAds() {
    [['ad-1', AD1.src, '1df159c5213bcd20e96cbcb469f1f8fac1e11ee8f7dc26f6e32f49b0317fd7df'], ['ad-2', AD2.src, 'b6c9a2264b97ff162f79eba76abaffca0f853f97cca4b394ca94b5f2c225bc09']].forEach(function (a) {
      var cell = $('#chk-' + a[0].replace('-', ''));
      if (!window.crypto || !crypto.subtle) { cell.textContent = 'non disponible (contexte non sécurisé)'; return; }
      fetch(a[1]).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return crypto.subtle.digest('SHA-256', b); }).then(function (d) {
        var hex = Array.prototype.map.call(new Uint8Array(d), function (x) { return x.toString(16).padStart(2, '0'); }).join('');
        cell.innerHTML = hex === a[2] ? '<span class="sy-compat">✓ identique</span>' : '<span style="color:var(--sy-color-error)">✗ différent</span>';
        cell.setAttribute('data-ok', hex === a[2]);
      });
    });
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button, a'); if (!t) return;
    if (t.matches('.sy-model-card')) { state.selected = t.getAttribute('data-model'); refreshSelector(t.closest('form')); return; } // select only, never navigate (D-4)
    if (t.matches('[data-confirm]') && t.getAttribute('aria-disabled') === 'true') { e.preventDefault(); toast('Sélectionnez d\'abord un modèle.'); return; }
    if (t.matches('[data-demo]')) { e.preventDefault(); toast(t.getAttribute('data-demo')); return; }
    if (t.matches('[data-state]')) { setSwitch(t.getAttribute('data-state')); renderResults(t.getAttribute('data-state')); return; }
    if (t.matches('[data-toggle-filters]')) { var f = $('#filters'), o = !f.classList.contains('is-open'); f.classList.toggle('is-open', o); t.setAttribute('aria-expanded', o); return; }
    if (t.matches('[data-subchip]')) { var cb = $('#filters input[value="' + CSS.escape(t.getAttribute('data-subchip')) + '"]'); if (cb) { cb.checked = !cb.checked; renderResults(currentMode()); } return; }
    if (t.matches('[data-unfilter]')) { var p = t.getAttribute('data-unfilter').split('|'); $$('#filters input[name="' + p[0] + '"]').forEach(function (i) { if (i.value === p[1]) i.checked = false; }); renderResults(currentMode()); return; }
    if (t.matches('[data-clear-vehicle]')) { state.confirmed = state.selected = null; try { localStorage.removeItem('sy-preview-vehicle'); } catch (x) {} route(); return; }
  });
  function currentMode() { var b = $('[data-state][aria-pressed="true"]'); return b ? b.getAttribute('data-state') : 'empty'; }
  document.addEventListener('change', function (e) { if (e.target.closest('#filters')) renderResults(currentMode() === 'loading' ? 'empty' : currentMode()); });
  document.addEventListener('reset', function (e) { if (e.target.id === 'filters') setTimeout(function () { renderResults(currentMode()); }); });
  document.addEventListener('keydown', function (e) {
    var c = e.target.closest && e.target.closest('.sy-model-card'); if (!c) { if (e.key === 'Escape') closeDrawer(); return; }
    var cards = $$('.sy-model-card', c.closest('form')), i = cards.indexOf(c);
    if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(e.key) >= 0) {
      e.preventDefault(); var n = cards[(i + (/Right|Down/.test(e.key) ? 1 : cards.length - 1)) % cards.length];
      state.selected = n.getAttribute('data-model'); refreshSelector(c.closest('form')); n.focus();
    } else if (e.key === ' ') { e.preventDefault(); c.click(); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.matches('[data-selector]')) {
      e.preventDefault(); if (!state.selected) { toast('Sélectionnez d\'abord un modèle.'); return; }
      var btn = $('[data-confirm]', f); btn.setAttribute('aria-busy', 'true');
      state.confirmed = state.selected; try { localStorage.setItem('sy-preview-vehicle', state.confirmed); } catch (x) {}
      location.hash = '#/modele/' + slug(state.confirmed); return;
    }
    if (f.matches('[data-search]')) { e.preventDefault(); var v = $('input', f).value.trim(); location.hash = '#/recherche?q=' + encodeURIComponent(v); }
  });
  var drawer = $('#drawer'), burger = $('#burger');
  function closeDrawer() { if (!drawer.hidden) { drawer.hidden = true; burger.setAttribute('aria-expanded', 'false'); } }
  burger.addEventListener('click', function () { drawer.hidden = false; burger.setAttribute('aria-expanded', 'true'); $('#drawerClose').focus(); });
  $('#drawerClose').addEventListener('click', function () { closeDrawer(); burger.focus(); });
  drawer.addEventListener('click', function (e) { if (e.target === drawer) closeDrawer(); });
  $('#searchToggle').addEventListener('click', function () { var s = $('#mobileSearch'), o = s.hidden; s.hidden = !o; this.setAttribute('aria-expanded', o); if (o) $('input', s).focus(); });
  window.addEventListener('scroll', function () { $('#header').classList.toggle('is-scrolled', window.scrollY > 80); }, { passive: true });
  window.addEventListener('hashchange', route);

  fetch('assets/catalog.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    CAT = d; CAT._date = '2026-11-28';
    $('#footerCats').innerHTML = CAT.categories.slice(0, 7).map(function (c) { return '<li><a href="#/categorie/' + c.id + '">' + esc(c.name) + '</a></li>'; }).join('');
    route();
  }).catch(function () {
    main.innerHTML = '<div class="sy-container sy-section"><div class="sy-empty"><h2>Données d\'aperçu absentes</h2><p>Lancez <code>./fetch-assets.sh</code> puis servez ce dossier en HTTP (voir README).</p></div></div>';
  });
})();
