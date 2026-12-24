/* Reporting réseaux sociaux du BCM Gravelines-Dunkerque — vues, interactions et animations.
   Une vue par route (#…) : vue d'ensemble (générale, types de posts, partenaires), récap semaine par réseau,
   bibliothèque filtrable avec les posts plus anciens à débloquer, fiches en popup avec la capture de chaque post. */
{
const D = window.BCM, N = D.networks;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('main'), nav = $('nav'), dlg = $('#fiche');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- Outils ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (v, d = 0) => v == null || !isFinite(v) ? '–' : v.toLocaleString('fr-FR', {minimumFractionDigits: d, maximumFractionDigits: d});
const k = v => v >= 1000 ? fmt(v / 1000, v % 1000 ? 1 : 0) + ' K' : fmt(v);
const shift = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const span = (a, b) => { const r = []; for (let d = a; d <= b; d = shift(d, 1)) r.push(d); return r; };
const dates = span(D.start, D.end);
const fr = (d, o) => new Date(d.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('fr-FR', {timeZone: 'UTC', ...o});
const dShort = d => fr(d, {day: '2-digit', month: '2-digit'});
const dDay = d => fr(d, {weekday: 'short'}).replace('.', '');
const dLong = d => fr(d, {weekday: 'long', day: 'numeric', month: 'long'});
const hour = d => d.length > 10 ? d.slice(11).replace(':', 'h') : '';
const period = 'Du ' + fr(D.start, {day: 'numeric'}) + ' au ' + fr(D.end, {day: 'numeric', month: 'long', year: 'numeric'});
const inter = p => p.likes + (p.comments || 0) + (p.shares || 0);
const expo = (net, p) => p[N[net].exposure[0]];
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const eng = (net, p) => net === 'tiktok' ? inter(p) / p.views * 100 : inter(p) / N[net].followers * 100;
const dayOf = p => p.date.slice(0, 10);
const posts = (net, ds) => ds ? N[net].posts.filter(p => ds.includes(dayOf(p))) : N[net].posts;
const NETS = ['instagram', 'tiktok', 'facebook', 'x', 'linkedin'];
const recap = net => net === 'linkedin' ? net : net + '-semaine';
const xSum = (ds, i) => sum(ds, d => N.x.days[d][i]);
const totals = (net, ds = dates) => {
  const n = N[net];
  if (net === 'x') { const c = xSum(ds, 0), it = xSum(ds, 1) + xSum(ds, 2) + xSum(ds, 3); return {posts: c, expo: xSum(ds, 1), inter: it, eng: c ? it / c / n.followers * 100 : 0}; }
  const P = posts(net, ds);
  return {posts: P.length, expo: sum(P, p => expo(net, p)), inter: sum(P, inter), eng: P.length ? sum(P, p => eng(net, p)) / P.length : 0};
};
const daySeries = (net, ds = dates) => ds.map(d => {
  const list = posts(net).filter(p => dayOf(p) === d);
  return net === 'x' ? {d, v: N.x.days[d][1], n: N.x.days[d][0], list} : {d, v: sum(list, p => expo(net, p)), n: list.length, list};
});
const groupBy = (P, key) => { const g = {}; P.forEach(p => { (g[p[key]] ??= []).push(p); }); return Object.entries(g); };

/* ---------- Types de posts, expliqués simplement ---------- */
const TYPES = {
  'Espoirs': ['Les jeunes du centre de formation : vidéos, scores, programme.', 'Une vidéo des Espoirs par semaine. Les deux publiées font partie des posts les plus aimés et les plus partagés de la période.'],
  'Photos de joueurs': ['L’arrivée à la salle, l’échauffement, les images du match.', 'Continuer, et en garder une ou deux pour le milieu de semaine, quand il n’y a pas de match.'],
  'Équipe & staff': ['Arrivées, blessures, anniversaires, conférences de presse.', 'Donner un visage à chaque annonce. L’arrivée d’Eiko Potthast a fait 608 likes.'],
  'Résultats': ['Le score final et le meilleur joueur du match.', 'Après une défaite, ajouter une réaction de joueur ou du coach : le score seul ne suffit pas.'],
  'Coulisses & défis': ['L’entraînement, l’intendant, les jeux entre joueurs.', 'En faire un rendez-vous fixe. Le portrait de Jonathan est le post le plus commenté.'],
  'Vie du club': ['Marché de Noël, écoles, associations, événements.', 'Montrer les joueurs avec les gens, plutôt que l’affiche qui annonce l’événement.'],
  'Affiches de match': ['Gameday, veille de match, face à face, cinq de départ, billetterie.', 'Garder une seule affiche par match, et passer le reste en story.'],
  'Partenaires': ['Les visuels au nom d’un partenaire.', 'Mettre le partenaire dans une vidéo de joueurs plutôt que sur une affiche.']
};
const IGP = posts('instagram'), IGM = median(IGP.map(p => p.likes));
const verdict = m => m >= IGM * 1.3 ? ['ok', 'Ça marche'] : m <= IGM * .7 ? ['ko', 'À retravailler'] : ['mid', 'Dans la moyenne'];
const typeStats = P => groupBy(P, 'type').map(([t, l]) => ({t, l, m: median(l.map(p => p.likes)), sh: sum(l, p => p.shares) / l.length, best: l.reduce((a, b) => b.likes > a.likes ? b : a), low: l.reduce((a, b) => b.likes < a.likes ? b : a)})).sort((a, b) => b.m - a.m);

/* ---------- Bilans en clair : [ce qui a marché, ce qui a moins marché, sur quoi se pencher] ---------- */
const BILAN = {
  all: ['Les joueurs et les jeunes. Une photo de joueurs fait le plus souvent autour de 350 likes, et les deux vidéos des Espoirs montent à 1 199 et 739. Les Reels sont aussi 9 fois plus partagés que les autres posts.',
    'Les affiches. Un post sur trois est une affiche de match ou un visuel partenaire, et ce sont les moins aimés : autour de 90 et 60 likes.',
    'Montrer des visages. Un Reel par semaine avec les Espoirs ou les coulisses, une seule affiche par match, et les partenaires dans les vidéos plutôt que sur les affiches.'],
  instagram: {
    s3: ['La remise des récompenses « Gravelines, terre de champions » (422 likes) et la visite de Clémentine, championne de France de MMA amateur (369).', 'L’avant-match à Limoges : quatre affiches entre 91 et 109 likes, et deux posts partenaires autour de 50.', 'Avant la réception de l’Élan Béarnais dimanche, publier une vraie photo de joueur ou une courte vidéo plutôt qu’une affiche de plus.'],
    s2: ['Les joueurs hors du terrain : leur arrivée à la salle (634 likes), le Marché de Noël (587) et les jeunes prospects (3 060, le record de la période). La vidéo des Espoirs à l’INSEP fait 739 likes et 38 partages.', 'Les affiches de match et les posts partenaires : 8 posts sur 25, tous sous 160 likes. Et seulement 8 commentaires sur toute la semaine.', 'Garder une seule affiche par match, remplacer les autres par des photos de joueurs, et finir les légendes par une question.'],
    s1: ['La victoire à Strasbourg (751 likes) et le portrait de Jonathan, l’intendant : 319 likes, 10 commentaires et 42 partages, le post le plus commenté de la période.', 'Les affiches d’avant-match et les posts partenaires, tous entre 52 et 70 likes.', 'Refaire un portrait des coulisses chaque semaine : kiné, bénévole, speaker. Ces vidéos se partagent, les affiches non.']
  },
  tiktok: {
    s3: ['Le défi « entourer Limoges sur la carte » : 1 650 vues et 182 likes.', 'La vidéo du Christmas Day est à 557 vues, mais elle est en ligne depuis un jour seulement.', 'Continuer les défis entre joueurs : c’est aussi le format de la vidéo à 153 300 vues.'],
    s2: ['Les Espoirs à l’INSEP, meilleure vidéo de la semaine avec 4 072 vues et 424 likes.', 'Les actions du match face à Cholet : 1 622 vues, le plus petit score des trois.', 'Faire parler les joueurs face caméra. Un résumé de match se trouve partout, une blague de vestiaire non.'],
    s1: ['« Le numéro sur le maillot, mais en centimètres » : 153 300 vues et 3 081 likes, de loin le meilleur score.', '« Devine le logo », publiée la veille, est restée à 1 922 vues.', 'Refaire vite la même idée en série, avec la pointure ou l’envergure, pendant que le format plaît.']
  },
  facebook: {
    s3: ['Le score final à Limoges fait réagir : 33 commentaires. Facebook est le réseau où les supporters discutent.', 'La vidéo du Christmas Day : 1 300 vues et 35 réactions.', 'Répondre aux commentaires après une défaite, et poser une question sous le score.'],
    s2: ['Le score final face à Cholet (107 réactions, 40 commentaires) et la vidéo du Marché de Noël (6 700 vues).', 'Les scores de chaque quart-temps, entre 18 et 75 réactions.', 'Un seul post de score par match, plus complet, et davantage de vidéos avec les joueurs.'],
    s1: ['Le portrait de Jonathan, l’intendant : 8 100 vues et 126 réactions, la vidéo qui a fait le plus réagir sur la période.', '« Devine le logo » et Handirect, entre 2 500 et 3 100 vues et 35 réactions chacune.', 'Les visages connus du club plaisent ici. Prévoir un portrait par semaine.']
  },
  x: {
    s3: ['Le défi « Limoges sur la carte » : 12 likes, le meilleur post de ces trois jours.', 'Le jour du match : 23 posts pour 30 likes.', 'Garder le score en direct, sans y passer plus de temps : X touche peu de monde.'],
    s2: ['L’arrivée d’Eiko Potthast : 7 likes, le meilleur post de la semaine.', 'Le match face à Cholet : 37 posts pour 42 likes.', 'Moins de posts pendant le match : début, mi-temps et score final suffisent.'],
    s1: ['La victoire à Strasbourg : 19 likes, le meilleur score de la période avec la victoire face à Chalon.', 'Hors jour de match, tous les posts d’une journée réunis ne dépassent pas 15 likes.', 'Garder X pour les résultats et les annonces, et mettre l’énergie sur Instagram et TikTok.']
  }
};
const bilan = b => '<div class="bilan"><p><b class="b-ok">Ce qui a marché.</b> ' + b[0] + '</p><p><b class="b-ko">Ce qui a moins marché.</b> ' + b[1] + '</p><p><b class="b-go">Sur quoi se pencher.</b> ' + b[2] + '</p></div>';

/* ---------- Petits composants ---------- */
const ICON = {
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 3c.4 2.3 1.9 3.8 4.4 4v3.2c-1.6 0-3.1-.5-4.4-1.4v6.3a5.9 5.9 0 1 1-5.9-5.9v3.3a2.7 2.7 0 1 0 2.7 2.7V3h3.2z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.6V21h2.9z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.6 9h3.7v11.6H3.6V9zm1.9-5.7a2.1 2.1 0 1 1 0 4.3 2.1 2.1 0 0 1 0-4.3zM9.6 9h3.5v1.6h.1c.5-.9 1.7-1.9 3.5-1.9 3.7 0 4.4 2.4 4.4 5.6v6.3h-3.7V15c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9v5.7H9.6V9z"/></svg>'
};
const ico = net => '<span class="ico ico-' + net + '" aria-hidden="true">' + ICON[net] + '</span>';
const shot = p => p.img === '' ? '' : 'img/posts/' + (p.img || p.id) + '.jpg';
const dots = (n, on) => '<span class="dots" aria-hidden="true">' + Array.from({length: n}, (_, i) => '<i class="' + (i < on ? 'on' : '') + '"></i>').join('') + '</span>';
const count = (v, d = 0, unit = '') => '<span data-count="' + v + '" data-d="' + d + '" data-u="' + esc(unit) + '">' + fmt(v, d) + unit + '</span>';
const kpi = (label, value, foot = '', on = 4, href = '') =>
  (href ? '<a class="kpi" href="' + href + '">' : '<div class="kpi">') + '<span class="label">' + label + '</span><strong>' + value + '</strong>' + (foot ? '<small>' + foot + '</small>' : '') + dots(4, on) + (href ? '</a>' : '</div>');
const bars = (rows, unit = '') => { const m = Math.max(...rows.map(r => r[1]), 1); return '<div class="bars">' + rows.map(([l, v, sub], i) =>
  '<div class="bar' + (v === m ? ' is-best' : '') + '"><span>' + esc(l) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><div class="track"><div class="fill" style="--w:' + (v / m * 100).toFixed(1) + '%;animation-delay:' + (i * .07) + 's"></div></div><b>' + fmt(v, v % 1 ? 1 : 0) + (unit ? ' <small>' + unit + '</small>' : '') + '</b></div>').join('') + '</div>'; };
const section = (title, body, goth = '', sub = '') => '<section><h2>' + title + (goth ? ' <span class="goth">' + goth + '</span>' : '') + '</h2>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + body + '</section>';
const embers = () => '<div class="embers" aria-hidden="true">' + Array.from({length: 18}, (_, i) =>
  '<i style="left:' + (5 + (i * 53) % 92) + '%;--s:' + (2 + i % 4) + 'px;--d:' + (5 + i % 5) + 's;--w:' + ((i * .7) % 6).toFixed(1) + 's;--x:' + ((i % 2 ? 1 : -1) * (10 + i * 3)) + 'px"></i>').join('') + '</div>';
const hero = (eyebrow, h1, goth, p, line = []) => '<div class="hero">' + embers() + '<span class="eyebrow">' + eyebrow + '</span><h1>' + h1 + '<span class="goth">' + goth + '</span></h1><p>' + p + '</p>' + (line.length ? '<div class="line">' + line.map(s => '<span>' + s + '</span>').join('') + '</div>' : '') + '</div>';
const freshness = (b, t) => '<div class="freshness"><b>' + b + '</b><span>' + t + '</span></div>';
const cover = (net, p, i) => { const n = N[net], src = shot(p); return '<div class="cover' + (src ? ' has-shot' : '') + '" style="--gx:' + (30 + (i * 37) % 60) + '%;--gy:' + (60 + (i * 23) % 40) + '%">' + (src ? '<img src="' + src + '" alt="" loading="lazy" decoding="async">' : '') + '<div class="top-line"><span>' + ico(net) + n.label + '</span><span>' + dShort(p.date) + '</span></div><div class="big">' + fmt(expo(net, p)) + '<small>' + n.exposure[2] + '</small></div><div class="ttl">' + esc(p.title) + '</div></div>'; };
const figure = (net, p) => { const src = shot(p); return src
  ? '<figure class="shot"><img src="' + src + '" alt="Capture du post : ' + esc(p.title) + '"><figcaption>' + ico(net) + 'Capture du post · ' + dShort(p.date) + '</figcaption></figure>'
  : '<figure class="shot no-shot">' + cover(net, p, 0) + '<figcaption>' + ico(net) + 'Visuel visible avec l’accès à la page</figcaption></figure>'; };
const card = (net, p, i, note = 'Interactions', nv = inter(p)) =>
  '<button type="button" class="card" data-post="' + net + ':' + esc(p.id) + '">' + cover(net, p, i) + '<div class="card-body"><div class="card-top"><span class="chip" data-format="' + esc(p.format) + '">' + esc(p.format) + '</span><small>' + dShort(p.date) + (hour(p.date) ? ' · ' + hour(p.date) : '') + '</small></div>' + (p.type ? '<span class="ctype">' + esc(p.type) + '</span>' : '') + '<div class="card-note"><span>' + note + '</span><b>' + fmt(nv) + '</b></div></div></button>';

/* ---------- Navigation ---------- */
const P5 = D.partners.map(q => { const l = IGP.filter(p => p.partner === q.id); return {...q, l, likes: sum(l, p => p.likes), inter: sum(l, inter), best: l.reduce((a, b) => b.likes > a.likes ? b : a)}; });
const HOMES = [['reseaux', 'Vue générale'], ['types', 'Ce qui marche'], ['partenaires', 'Partenaires']];
const MENU = [
  ['Vue d’ensemble', [...HOMES, ...P5.map(q => ['partenaire-' + q.id, q.name, 'sub-link'])]],
  [ico('instagram') + 'Instagram', [['instagram-semaine', 'Récap semaine'], ['instagram', 'Bibliothèque']]],
  [ico('tiktok') + 'TikTok', [['tiktok-semaine', 'Récap semaine'], ['tiktok', 'Bibliothèque']]],
  [ico('facebook') + 'Facebook', [['facebook-semaine', 'Récap semaine'], ['facebook', 'Bibliothèque']]],
  ['x-semaine', ico('x') + 'X'],
  ['linkedin', ico('linkedin') + 'LinkedIn'],
  ['lou-ana', 'Lou-Ana']
];
function renderNav(page) {
  const link = ([id, label, cls]) => '<a href="#' + id + '"' + (cls ? ' class="' + cls + '"' : '') + (id === page ? ' aria-current="page"' : '') + '>' + label + '</a>';
  nav.innerHTML = MENU.map(m => Array.isArray(m[1])
    ? '<details class="nav-group"><summary' + (m[1].some(([id]) => id === page) ? ' class="is-current"' : '') + '>' + m[0] + ' <span class="caret" aria-hidden="true"></span></summary><div class="nav-dropdown">' + m[1].map(link).join('') + '</div></details>'
    : link(m)).join('');
}
nav.addEventListener('toggle', e => { if (e.target.open) $$('.nav-group[open]', nav).forEach(g => { if (g !== e.target) g.open = false; }); }, true);
document.addEventListener('click', e => { if (!nav.contains(e.target) || e.target.closest('a')) $$('.nav-group[open]', nav).forEach(g => g.open = false); });
const subnav = page => '<div class="tabs homes" role="group" aria-label="Vue d’ensemble">' + HOMES.map(([id, l]) => '<a href="#' + id + '"' + (id === page ? ' aria-current="page"' : '') + '>' + l + '</a>').join('') + '</div>';

/* ---------- Contenu à débloquer ---------- */
const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="10.5" width="16" height="10.5" rx="2.5"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/></svg>';
const lockMsg = (h, p) => '<div class="lock-msg"><span class="lock-ico">' + LOCK + '</span><h3>' + h + '</h3><p>' + p + '</p></div>';
function locked(net) {
  const n = N[net], L = n.locked || [];
  if (!L.length) return '<section class="locked is-empty">' + lockMsg('La suite est à débloquer', 'Il faudra connecter la page ' + n.label + ' du club pour voir toutes les publications et leurs statistiques.') + '</section>';
  return '<section class="locked"><h2>Avant le ' + fr(D.start, {day: 'numeric', month: 'long'}) + ' <span class="goth">à débloquer</span></h2><div class="lock-wrap' + (L.length < 5 ? ' few' : '') + '"><div class="cards" aria-hidden="true">' +
    L.map(p => '<div class="card is-locked"><div class="cover has-shot"><img src="img/posts/' + p.id + '.jpg" alt="" loading="lazy" decoding="async"><div class="top-line"><span>' + ico(net) + n.label + '</span><span>' + dShort(p.date) + '</span></div><span class="lock-ico">' + LOCK + '</span></div><div class="card-body"><div class="card-top"><span class="chip">' + p.format + '</span><small>' + dShort(p.date) + '</small></div><div class="card-note"><span>Interactions</span><b>• • •</b></div></div></div>').join('') +
    '</div>' + lockMsg(L.length + (L.length > 1 ? ' posts plus anciens' : ' post plus ancien'), 'Il faudra connecter les comptes du club pour voir la suite : statistiques complètes, vues, portée et historique.') + '</div></section>';
}

/* ---------- Vue d'ensemble · générale ---------- */
const TAKE = [
  ['9 ×', 'plus de partages pour un Reel', '29 partages en moyenne pour un Reel, 3 pour une photo ou un carrousel. C’est le format qui fait sortir le club de ses abonnés.', 'types'],
  ['1 199', 'likes pour le dunk de Cesar', 'Une vidéo des Espoirs, deuxième post le plus aimé des 20 jours et premier en partages (81).', 'types'],
  ['4,7 ×', 'plus de likes après une victoire', '751 et 568 likes pour les deux victoires, 179 et 104 pour les deux défaites.', 'instagram-semaine'],
  ['153 K', 'vues possibles sur TikTok', 'La vidéo du 11/12 l’a prouvé. Les autres tournent entre 557 et 6 381 vues : il manque la régularité.', 'tiktok-semaine']
];
const SCORES = [['2026-12-05', 'BCM – Chalon, 83-79', 'Victoire', 'DglGBXJRdfX'], ['2026-12-12', 'Strasbourg – BCM, 102-107', 'Victoire', 'Dg3BhERR21y'], ['2026-12-19', 'BCM – Cholet, 83-93', 'Défaite', 'DhJGIXARrlU'], ['2026-12-23', 'Limoges – BCM, 87-77', 'Défaite', 'DhTiX3wR-Us']];
const HOME = {net: 'all', day: '2026-12-19', more: false};
const MATCH = D.matches;
const netsOf = net => net === 'all' ? NETS : [net];
/* Un jour, tous réseaux ou un seul. */
const dayStat = (net, d) => netsOf(net).reduce((s, n) => {
  const x = daySeries(n, [d])[0];
  s.n += x.n; s.by[n] = x.n;
  s.likes += n === 'x' ? x.v : sum(x.list, p => p.likes);
  s.other += n === 'x' ? N.x.days[d][2] + N.x.days[d][3] : sum(x.list, p => (p.comments || 0) + (p.shares || 0));
  s.list.push(...x.list.map(p => ({net: n, p})));
  return s;
}, {n: 0, likes: 0, other: 0, by: {}, list: []});
const byInter = list => [...list].sort((a, b) => inter(b.p) - inter(a.p));
const plural = (n, w) => fmt(n) + ' ' + w + (n > 1 ? 's' : '');
const netLabel = net => net === 'all' ? 'Tous les réseaux' : N[net].label;
const homeCards = list => list.map((o, i) => card(o.net, o.p, i)).join('');

function calendar(net) {
  const S = Object.fromEntries(dates.map(d => [d, dayStat(net, d)])), max = Math.max(1, ...dates.map(d => S[d].n));
  const first = shift(D.from, -((new Date(D.from + 'T12:00:00Z').getUTCDay() + 6) % 7)), last = shift(D.end, (7 - new Date(D.end + 'T12:00:00Z').getUTCDay()) % 7);
  return '<div class="calendar">' + ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(d => '<small>' + d + '</small>').join('') +
    span(first, last).map(d => {
      const s = S[d], num = +d.slice(8), lab = num === 1 || d === first ? num + ' <i>' + fr(d, {month: 'short'}) + '</i>' : num;
      if (!s) return d >= D.from && d < D.start
        ? '<button type="button" class="cal-lock" data-lock style="--o:' + (.35 + .5 * (span(D.from, d).length / 10)).toFixed(2) + '" aria-label="' + dLong(d) + ' · à débloquer"><b>' + lab + '</b><span class="lock-ico">' + LOCK + '</span></button>'
        : '<span class="cal-off">' + lab + '</span>';
      return '<button type="button" data-cal="' + d + '" aria-pressed="' + (d === HOME.day) + '" class="' + (MATCH[d] ? 'is-match' : '') + '" style="--activity:' + Math.round(s.n / max * 100) + '%;--dl:' + (dates.indexOf(d) * .03) + 's" aria-label="' + dLong(d) + ' · ' + plural(s.n, 'publication') + (MATCH[d] ? ' · match ' + MATCH[d] : '') + '">' +
        '<b>' + lab + '</b>' + (MATCH[d] ? '<em>' + MATCH[d] + '</em>' : '') + '<span class="cal-nets">' + netsOf(net).filter(n => s.by[n]).map(ico).join('') + '</span><small><strong>' + s.n + '</strong> post' + (s.n > 1 ? 's' : '') + '</small></button>';
    }).join('') + '</div>';
}
const pickList = (id, label, list, cur) => '<label>' + label + '<select id="' + id + '">' + list.map(([v, l]) => '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select></label>';
const LAB = {metric: 'inter'};
const partnerCard = q => '<article class="pcard"><a class="pfan" href="#partenaire-' + q.id + '" tabindex="-1" aria-hidden="true">' + [...q.l].sort((a, b) => b.likes - a.likes).slice(0, 3).map(p => '<img src="' + shot(p) + '" alt="" loading="lazy">').join('') + '</a>' +
  '<div><span class="label">' + esc(q.rdv) + '</span><h3>' + esc(q.name) + '</h3><div class="pnums"><span><b>' + q.l.length + '</b> post' + (q.l.length > 1 ? 's' : '') + '</span><span><b>' + fmt(q.likes) + '</b> likes</span></div>' +
  '<div class="pbtns"><a class="ext" href="#partenaire-' + q.id + '">Voir le bilan</a><button type="button" data-pdf="' + q.id + '">PDF ↓</button></div></div></article>';

function reseaux() {
  const T = Object.fromEntries(NETS.map(n => [n, totals(n)]));
  main.innerHTML = hero('Vue d’ensemble', 'Les 20 derniers jours ', 'au jour le jour', 'Toutes les publications du club sur ses 5 réseaux, avec ce qui marche et ce qui ne marche pas.', ['4 matchs', period]) +
    subnav('reseaux') +
    freshness('Relevé public · 24/12/2026', 'Aperçu construit avec les chiffres visibles par tout le monde. Une fois les comptes du club connectés, tout s’actualise chaque matin.') +
    section('Le bilan', bilan(BILAN.all) + '<p class="more-link"><a href="#types">Voir chaque type de post →</a></p>', 'en clair') +
    '<section class="pteaser"><h2>Mode <span class="goth">partenaires</span></h2><p>Un bilan prêt à envoyer pour chaque partenaire : ses posts, ses chiffres, et un PDF à télécharger en un bouton.</p><div class="pgrid">' + P5.slice(0, 3).map(partnerCard).join('') + '</div><p class="more-link"><a href="#partenaires">Ouvrir le mode partenaires →</a></p></section>' +
    '<div class="controls sticky">' + pickList('home-net', 'Réseau', [['all', 'Tous les réseaux'], ...NETS.map(n => [n, N[n].label])], HOME.net) + '<p id="home-status" role="status"></p></div>' +
    '<section class="cal-section"><h2>Le calendrier <span class="goth">des posts</span></h2><p class="muted">Clique sur un jour pour ouvrir sa fiche. Les jours avec un cadenas se débloquent en connectant les comptes du club.</p><div id="home-cal"></div></section>' +
    '<div id="home-posts"></div><div id="home-lab"></div>' +
    section('Victoire ou défaite', '<p class="muted">Likes Instagram du post qui annonce le score final.</p>' + bars(SCORES.map(([d, l, r, id]) => [l, IGP.find(p => p.id === id).likes, r + ' · ' + dShort(d)]), 'likes'), 'ça change tout') +
    section('À retenir', '<div class="takeaways">' + TAKE.map(([n, h, p, href]) => '<article><strong>' + n + '</strong><h3>' + h + '</h3><p>' + p + '</p><p style="margin-top:.7rem"><a href="#' + href + '">Voir le détail →</a></p></article>').join('') + '</div>', 'sur 20 jours') +
    '<p class="muted">Sources : comptes publics officiels. Instagram, TikTok, X et LinkedIn relevés le 24/12/2026, Facebook les 21, 22 et 24/12. Facebook ne montre en public que ses vidéos et quelques publications. Sur X, tous les posts sont comptés, mais seuls les plus likés ont une fiche.</p>';

  const drawCal = () => {
    $('#home-cal').innerHTML = calendar(HOME.net);
    $$('[data-cal]').forEach(b => b.onclick = () => { HOME.day = b.dataset.cal; HOME.more = false; drawCal(); drawPosts(); openAll(HOME.net, HOME.day); });
    $$('[data-lock]').forEach(b => b.onclick = openLock);
  };
  const drawPosts = () => {
    const d = HOME.day, s = dayStat(HOME.net, d), list = byInter(s.list);
    $('#home-status').textContent = netLabel(HOME.net) + ' · ' + plural(s.n, 'post') + ' le ' + dShort(d);
    $('#home-posts').innerHTML = section('Les posts du', list.length ? '<div class="cards">' + homeCards(HOME.more ? list : list.slice(0, 8)) + '</div>' + (list.length > 8 && !HOME.more ? '<p class="more"><button type="button" id="home-more">Afficher les ' + list.length + ' publications</button></p>' : '') : '<p class="muted">Aucune fiche de publication pour cette journée et ce réseau.</p>', dLong(d));
    const more = $('#home-more'); if (more) more.onclick = () => { HOME.more = true; drawPosts(); };
    tilt($('#home-posts'));
  };
  const drawLab = () => {
    const nets = netsOf(HOME.net);
    const likes = sum(dates, d => dayStat(HOME.net, d).likes), all = sum(NETS, n => T[n].inter), tot = sum(nets, n => T[n].inter), pubs = sum(nets, n => T[n].posts);
    const lead = HOME.net === 'all' ? [...NETS].sort((a, b) => T[b].inter - T[a].inter)[0] : HOME.net, share = T[lead].inter / all * 100;
    const top = byInter(nets.flatMap(n => posts(n).map(p => ({net: n, p})))).slice(0, 5);
    const fol = sum(nets, n => N[n].followers);
    $('#home-lab').innerHTML = '<div class="grid kpis">' +
        kpi('Publications', count(pubs), HOME.net === 'all' ? 'sur les 5 réseaux' : 'sur ' + netLabel(HOME.net), 4) +
        kpi('Interactions', count(tot), 'likes, commentaires, partages', 3) +
        kpi('Likes et réactions', count(likes), fmt(likes / pubs) + ' par publication', 2) +
        kpi('Abonnés', count(fol / 1000, 1, ' K'), HOME.net === 'all' ? 'cumulés sur les 5 comptes' : esc(N[HOME.net].handle), 1) + '</div>' +
      section('Le poids', '<div class="format-donut"><div class="donut" style="--angle:' + (share * 3.6).toFixed(1) + 'deg"><strong>' + count(+share.toFixed(share < 10 ? 1 : 0), share < 10 ? 1 : 0, ' %') + '</strong></div><div><span class="label">des interactions des 20 jours</span><h3>' + ico(lead) + N[lead].label + '</h3><p>' + fmt(T[lead].inter) + ' interactions sur ' + fmt(all) + '</p><a href="#' + recap(lead) + '">Voir le récap ' + N[lead].label + ' →</a></div></div>' +
        '<div class="controls">' + pickList('lab-metric', 'Indicateur', [['inter', 'Interactions'], ['posts', 'Publications'], ['followers', 'Abonnés'], ['eng', 'Engagement moyen par post']], LAB.metric) + '</div><div id="lab-bars"></div><p class="muted" id="lab-note"></p>', 'des réseaux') +
      section('Top 5', '<p class="muted">Classement par interactions. Clique sur un post pour ouvrir sa fiche.</p><div class="cards top5">' + top.map((o, i) => '<div class="place"><span class="medal">N° ' + (i + 1) + '</span>' + card(o.net, o.p, i) + '</div>').join('') + '</div>', 'des posts');
    const drawBars = () => {
      const m = LAB.metric;
      $('#lab-bars').innerHTML = bars(NETS.map(n => [N[n].label, m === 'followers' ? N[n].followers : m === 'eng' ? +T[n].eng.toFixed(2) : T[n][m], N[n].handle]), m === 'eng' ? '%' : '');
      $$('#lab-bars .bar').forEach((b, i) => { b.dataset.net = NETS[i]; b.tabIndex = 0; b.setAttribute('role', 'button'); b.setAttribute('aria-pressed', String(HOME.net === NETS[i])); const go = () => setNet(HOME.net === NETS[i] ? 'all' : NETS[i]); b.onclick = go; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
      $('#lab-note').textContent = 'Clique sur un réseau pour filtrer toute la page. ' + {followers: 'TikTok est le plus gros compte du club, devant Facebook.', posts: 'X compte ' + T.x.posts + ' posts, presque tous les jours de match.', inter: 'Likes, commentaires et partages ou reposts additionnés.', eng: 'Interactions par post rapportées aux abonnés ; sur TikTok, rapportées aux vues.'}[m] + (m === 'followers' ? '' : ' Facebook : partie visible en public seulement.');
    };
    $('#lab-metric').onchange = e => { LAB.metric = e.target.value; drawBars(); };
    drawBars(); tilt($('#home-lab'));
  };
  const setNet = net => { HOME.net = net; HOME.more = false; if (!dayStat(net, HOME.day).n) HOME.day = [...dates].reverse().find(d => dayStat(net, d).n) || HOME.day; $('#home-net').value = net; drawCal(); drawPosts(); drawLab(); animate($('#home-lab')); };
  $('#home-net').onchange = e => setNet(e.target.value);
  drawCal(); drawPosts(); drawLab();
}
function openLock() {
  dlg.innerHTML = '<div class="dlg-bar"><span class="label">Contenu à débloquer</span><div class="seg">' + close + '</div></div><div class="day">' + lockMsg('Il faudra connecter les comptes', 'Une fois les comptes du club connectés, tout l’historique s’affiche ici, avec les vues, la portée et les abonnés gagnés.') + '</div>';
  show();
}

/* ---------- Vue d'ensemble · ce qui marche, type par type ---------- */
function types() {
  const S = typeStats(IGP), max = S[0].m, names = {ok: [], mid: [], ko: []};
  S.forEach(s => names[verdict(s.m)[0]].push(s.t));
  const mini = (label, p) => '<button type="button" class="mini" data-post="instagram:' + p.id + '"><img src="' + shot(p) + '" alt="" loading="lazy"><span><small>' + label + '</small>' + esc(p.title) + '<b>' + fmt(p.likes) + ' likes</b></span></button>';
  main.innerHTML = hero(ico('instagram') + 'Instagram · types de posts', 'Ce qui marche, ', 'et ce qui marche moins', 'Les 73 posts Instagram des 20 derniers jours, rangés par famille. Chaque famille a sa note et un conseil.', [period, IGP.length + ' posts']) +
    subnav('types') +
    '<div class="grid tri">' + [['ok', 'Ça marche'], ['mid', 'Dans la moyenne'], ['ko', 'À retravailler']].map(([v, l]) => '<div class="tri-' + v + '"><span class="label">' + l + '</span>' + names[v].map(t => '<b>' + esc(t) + '</b>').join('') + '</div>').join('') + '</div>' +
    '<p class="muted howto"><b>Comment lire :</b> le « score habituel » est celui du post du milieu, la moitié fait mieux et l’autre moitié moins bien. Un post qui explose ne fausse donc pas la note. Tous posts confondus, il est de ' + fmt(IGM) + ' likes.</p>' +
    section('Famille', '<div class="tlist">' + S.map(s => { const [v, l] = verdict(s.m); return '<article class="tcard t-' + v + '"><header><div><h3>' + esc(s.t) + '</h3><p>' + TYPES[s.t][0] + '</p></div><span class="verdict">' + l + '</span></header>' +
      '<div class="tbar"><div class="track"><div class="fill" style="--w:' + (s.m / max * 100).toFixed(1) + '%"></div><i style="left:' + (IGM / max * 100).toFixed(1) + '%"></i></div><b>' + fmt(Math.round(s.m)) + '</b><small>likes, score habituel</small></div>' +
      '<div class="tfacts"><span><b>' + s.l.length + '</b> post' + (s.l.length > 1 ? 's' : '') + '</span><span><b>' + fmt(Math.round(s.sh)) + '</b> partage' + (Math.round(s.sh) > 1 ? 's' : '') + ' en moyenne</span></div>' +
      '<div class="minis">' + mini('Le meilleur', s.best) + mini('Le plus faible', s.low) + '</div><p class="advice"><b>Le conseil :</b> ' + TYPES[s.t][1] + '</p><button type="button" data-type="' + esc(s.t) + '">Voir les ' + s.l.length + ' posts</button></article>'; }).join('') + '</div>', 'par famille', 'Le trait clair marque le score habituel du compte : ' + fmt(IGM) + ' likes') +
    section('Le format', bars(groupBy(IGP, 'format').map(([f, l]) => [f, Math.round(sum(l, p => p.shares) / l.length), plural(l.length, 'post') + ' · ' + fmt(Math.round(median(l.map(p => p.likes)))) + ' likes le plus souvent']).sort((a, b) => b[1] - a[1]), 'partages') + '<p>Le Reel est le seul format que les gens envoient vraiment à leurs proches. C’est celui qui amène de nouvelles personnes.</p>', 'qui se partage', 'Instagram · partages moyens par post');
  $$('[data-type]').forEach(b => b.onclick = () => { LIB.instagram = {...LIB0, type: b.dataset.type, sort: 'likes'}; location.hash = 'instagram'; });
}

/* ---------- Vue d'ensemble · mode partenaires ---------- */
const IDEA = {
  repi: 'Passer l’affiche en courte vidéo : un joueur du BCM présente en 15 secondes l’adversaire à surveiller. Les Reels du club se partagent 9 fois plus que les autres posts.',
  eva: 'Filmer le vrai départ en déplacement : un joueur reçoit son « billet » EVA Air avant de monter dans le bus.',
  transdev: 'Le logo profite des victoires (751 et 568 likes). Ajouter une vidéo du trajet des supporters en DK’Bus jusqu’à Dewerdt, un soir de match.',
  passion: 'Filmer la prochaine séance de dédicaces. Une vidéo avec les joueurs et le public se partage bien plus qu’une affiche.',
  ramery: 'Proposer au parrain du match les photos d’arrivée des joueurs : elles font 534 et 634 likes, contre 148 pour l’affiche.'
};
function partenaires() {
  const all = P5.flatMap(q => q.l), rate = P5.map(q => [q.name, Math.round(q.likes / q.l.length), plural(q.l.length, 'post')]).sort((a, b) => b[1] - a[1]);
  main.innerHTML = hero('Vue d’ensemble', 'Mode ', 'partenaires', 'Choisis un partenaire : son bilan est prêt, avec ses posts, ses chiffres et un PDF à lui envoyer.', [P5.length + ' partenaires repérés', period]) +
    subnav('partenaires') +
    '<div class="grid kpis">' + kpi('Partenaires repérés', count(P5.length), 'sur les visuels Instagram', 4) + kpi('Likes sur leurs posts', count(sum(all, p => p.likes)), 'en 20 jours', 3) + kpi('Publications', count(all.length), 'où ils apparaissent', 2) + kpi('PDF prêts', count(P5.length), 'un par partenaire', 1) + '</div>' +
    section('Choisir', '<div class="pgrid">' + P5.map(partnerCard).join('') + '<article class="pcard plock"><span class="lock-ico">' + LOCK + '</span><div><span class="label">À débloquer</span><h3>Les logos du maillot et de la salle</h3><p>Lys Toiture, Groupe Lempereur, Caisse d’Épargne Hauts-de-France… Ils sont visibles sur presque toutes les photos de match. Il faudra connecter les comptes pour les compter.</p></div></article></div>', 'un partenaire') +
    section('Qui est le plus vu', bars(rate, 'likes') + '<p>Un logo posé sur un score de match est bien plus vu qu’une affiche au nom du partenaire. L’emplacement compte autant que le nombre de posts.</p>', 'par post', 'Likes moyens par publication · pour le club, absent des PDF') +
    '<p class="muted">Partenaires repérés à l’œil sur les visuels et dans les légendes Instagram, du 4 au 23 décembre. Avec les comptes connectés, chaque bilan ajoute les vues, la portée et les stories.</p>';
}
function partenaire(q) {
  const i = P5.indexOf(q), prev = P5[(i + P5.length - 1) % P5.length], next = P5[(i + 1) % P5.length];
  main.innerHTML = hero('Mode partenaires', '', esc(q.name), q.what, [q.rdv, period]) + subnav('partenaires') +
    '<section class="pdfbox"><a class="pdfshot" href="pdf/' + q.file + '" data-pdf="' + q.id + '" aria-label="Télécharger le PDF"><img src="pdf/' + q.id + '.jpg" alt="Aperçu du PDF pour ' + esc(q.name) + '"></a><div><span class="label">Le bilan à envoyer</span><h2>Un PDF <span class="goth">prêt à partir</span></h2><p>Clair, aux couleurs du club, avec toutes les publications de ' + esc(q.name) + ' et leurs chiffres.</p><div class="pbtns"><button type="button" class="big-btn" data-pdf="' + q.id + '">Télécharger le PDF</button><button type="button" data-mail="' + q.id + '">Envoyer au partenaire</button></div><p class="pdf-status" role="status"></p></div></section>' +
    '<div class="grid kpis">' + kpi('Publications', count(q.l.length), 'en 20 jours', 4) + kpi('Likes', count(q.likes), 'cumulés', 3) + kpi('Interactions', count(q.inter), 'likes, commentaires, partages', 2) + kpi('Meilleur post', count(q.best.likes), 'likes, le ' + dShort(q.best.date), 1) + '</div>' +
    section('Ses', '<p class="muted">' + esc(q.where) + '</p><div class="cards">' + q.l.map((p, j) => card('instagram', p, j)).join('') + '</div>', 'publications') +
    (q.l.length > 1 ? section('Post', bars([...q.l].reverse().map(p => [dLong(p.date), p.likes, p.title]), 'likes'), 'par post', 'Likes Instagram') : '') +
    section('L’idée', '<div class="bilan"><p>' + IDEA[q.id] + '</p></div>', 'pour aller plus loin', 'Pour le club seulement, absent du PDF') +
    '<div class="pnext"><a href="#partenaire-' + prev.id + '">← ' + esc(prev.name) + '</a><a href="#partenaires">Tous les partenaires</a><a href="#partenaire-' + next.id + '">' + esc(next.name) + ' →</a></div>';
  loadPdf(q).catch(() => {}); saver();
}

/* PDF : enregistrement par l'application quand la page y est ouverte, téléchargement classique sinon. */
const PDFS = {};
let saverP;
const saver = () => saverP ??= window.claude?.use ? Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(r, 8000, null))]).catch(() => null) : null;
const loadPdf = q => PDFS[q.id] ??= fetch('pdf/' + q.file).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).catch(e => { delete PDFS[q.id]; throw e; });
const say = t => { const s = $('dialog[open] .pdf-status') || $('.pdf-status'); if (s) s.textContent = t; };
async function savePdf(q) {
  say('Préparation du PDF…');
  try {
    const blob = await loadPdf(q), dl = await saver();
    if (dl) { await dl.save({filename: q.file, data: blob}); say('PDF enregistré : ' + q.file); return; }
    if (window.claude?.use) throw Error('indisponible');
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = q.file; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    say('Téléchargement lancé : ' + q.file);
  } catch (e) {
    say(e?.code === 'declined' ? 'Téléchargement annulé.' : 'Le PDF n’a pas pu être téléchargé ici. Réessaie depuis un ordinateur.');
  }
}
function mail(q) {
  const subject = 'Votre visibilité avec le BCM : le bilan de décembre';
  const text = 'Bonjour,\n\nVoici le bilan de votre visibilité sur l’Instagram du BCM Gravelines-Dunkerque, du 4 au 23 décembre 2026 : ' + plural(q.l.length, 'publication') + ' et ' + fmt(q.likes) + ' likes.\n\nLe détail est dans le PDF joint. Nous restons à votre disposition pour en parler.\n\nÀ bientôt à Dewerdt,\nL’équipe du BCM Gravelines-Dunkerque';
  dlg.innerHTML = '<div class="dlg-bar"><span class="label">Envoyer à ' + esc(q.name) + '</span><div class="seg">' + close + '</div></div><div class="day mailbox"><ol><li><b>Télécharge le PDF</b><button type="button" class="big-btn" data-pdf="' + q.id + '">Télécharger le PDF</button><p class="pdf-status" role="status"></p></li><li><b>Copie le message, puis joins le PDF</b><label>Objet<input type="text" id="m-s" readonly value="' + esc(subject) + '"></label><label>Message<textarea id="m-t" rows="10" readonly>' + esc(text) + '</textarea></label><div class="pbtns"><button type="button" id="m-copy">Copier le message</button><a class="ext" href="mailto:?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text) + '">Ouvrir ma messagerie</a><button type="button" id="m-share" hidden>Partager le PDF</button></div></li></ol></div>';
  show();
  $('#m-copy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(text); b.textContent = 'Message copié'; } catch { $('#m-t').select(); b.textContent = 'Sélectionné : copie-le'; } };
  loadPdf(q).then(blob => {
    const f = new File([blob], q.file, {type: 'application/pdf'}), s = $('#m-share');
    if (!s || window.claude?.use || !navigator.canShare?.({files: [f]})) return;
    s.hidden = false; s.onclick = () => navigator.share({files: [f], title: subject, text}).catch(() => {});
  }).catch(() => {});
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pdf],[data-mail]'); if (!b) return;
  e.preventDefault();
  const q = P5.find(x => x.id === (b.dataset.pdf || b.dataset.mail));
  b.dataset.mail ? mail(q) : savePdf(q);
});

/* Fiche d'un jour, tous réseaux réunis */
function openAll(net, d) {
  if (net !== 'all') return openDay(net, d);
  const s = dayStat('all', d), i = dates.indexOf(d), tot = sum(dates, x => dayStat('all', x).likes);
  dlg.innerHTML = '<div class="dlg-bar"><span class="label">Le journal · tous les réseaux</span><div class="seg"><button type="button" data-dstep="-1" aria-label="Jour précédent"' + (i ? '' : ' disabled') + '>←</button><button type="button" data-dstep="1" aria-label="Jour suivant"' + (i < dates.length - 1 ? '' : ' disabled') + '>→</button>' + close + '</div></div>' +
    '<div class="day"><h2><span class="goth">' + esc(dLong(d)) + '</span></h2><p class="day-analysis">' + plural(s.n, 'publication') + ' et ' + fmt(s.likes) + ' likes et réactions, soit ' + fmt(s.likes / tot * 100, 1) + ' % des 20 jours. ' + NETS.filter(n => s.by[n]).map(n => N[n].label + ' : ' + s.by[n]).join(' · ') + '.' + (MATCH[d] ? ' Jour de match : ' + MATCH[d] + '.' : '') + '</p>' +
    '<div class="grid kpis">' + kpi('Publications', count(s.n), '', 4) + kpi('Likes et réactions', count(s.likes), '', 3) + kpi('Commentaires, partages', count(s.other), '', 2) + kpi('Part des 20 jours', count(+(s.likes / tot * 100).toFixed(1), 1, ' %'), 'des likes et réactions', 1) + '</div>' +
    '<h3>Les publications</h3><div class="rows">' + byInter(s.list).map(({net: n, p}) => '<button type="button" data-post="' + n + ':' + esc(p.id) + '">' + (shot(p) ? '<img class="thumb" src="' + shot(p) + '" alt="" loading="lazy">' : '<span class="thumb">' + ico(n) + '</span>') + '<span><span class="chip" data-format="' + esc(p.format) + '">' + ico(n) + esc(p.format) + '</span> ' + esc(p.title) + '<br><small>' + (hour(p.date) || 'heure non relevée') + ' · ' + esc(p.type) + '</small></span><b>' + fmt(inter(p)) + ' interactions</b></button>').join('') + '</div>' +
    (s.by.x ? '<p class="muted">Sur X, seuls les posts les plus likés sont listés.</p>' : '') + '<p class="muted">Facebook : partie visible en public seulement.</p></div>';
  $$('[data-dstep]', dlg).forEach(b => b.onclick = () => openAll('all', dates[i + +b.dataset.dstep]));
  show();
}

/* ---------- Récap semaine (01 · tableau de bord / 02 · temps forts) ---------- */
const WEEK = {panel: 0, id: 's2'};
function weekly(net) {
  const w = D.weeks.find(x => x.id === WEEK.id), ds = span(w.start, w.end);
  const n = N[net], T = totals(net, ds), days = daySeries(net, ds), P = posts(net, ds);
  const peak = days.reduce((a, b) => b.v > a.v ? b : a), max = peak.v || 1;
  const top = [...P].sort((a, b) => expo(net, b) - expo(net, a)).slice(0, 3);
  const formats = groupBy(P, 'format');
  const panel2 = net === 'x' ? '' :
    (net === 'instagram' ? '<h3>Quels types de posts plaisent ?</h3><p class="muted">Score habituel en likes, par famille.</p>' + bars(typeStats(P).map(s => [s.t, Math.round(s.m), plural(s.l.length, 'post')]), 'likes') : '') +
    '<div class="duo"><article><h3>Publications par format</h3>' + bars(formats.map(([f, l]) => [f, l.length])) + '</article><article><h3>' + n.exposure[1] + ' par format</h3>' + bars(formats.map(([f, l]) => [f, sum(l, p => expo(net, p))]), n.exposure[2]) + '</article></div>';
  main.innerHTML = hero(ico(net) + 'BCM · ' + n.label + ' · bilan hebdo', 'La semaine ', 'en chiffres', w.label + ' · ' + esc(n.handle) + ' · ' + k(n.followers) + ' abonnés', [plural(T.posts, 'publication'), 'Pic : ' + dLong(peak.d)]) +
    freshness('Relevé public · ' + n.retrieved, esc(n.note)) +
    '<div class="wbar"><div class="tabs" role="group" aria-label="Semaine">' + D.weeks.map(x => '<button type="button" data-week="' + x.id + '" aria-pressed="' + (x === w) + '">' + x.start.slice(8) + ' → ' + x.end.slice(8) + ' déc.' + (x.id === 's3' ? ' · en cours' : '') + '</button>').join('') + '<button type="button" class="wlock" data-lock>' + LOCK + 'Avant</button></div>' +
    '<div class="tabs" role="group" aria-label="Vue du récap"><button type="button" data-panel="0" aria-pressed="' + (WEEK.panel === 0) + '">01 · Le tableau de bord</button><button type="button" data-panel="1" aria-pressed="' + (WEEK.panel === 1) + '">02 · Les temps forts</button></div></div>' +
    '<div class="panel" data-p="0"' + (WEEK.panel ? ' hidden' : '') + '><div class="grid kpis">' +
      kpi('Publications', count(T.posts), net === 'facebook' ? 'visibles en public' : 'sur la période', 4) +
      kpi(n.exposure[1], count(T.expo), 'cumulés sur la période', 3) +
      kpi('Interactions', count(T.inter), 'likes, commentaires, partages', 2) +
      kpi('Engagement moyen', count(+T.eng.toFixed(2), 2, ' %'), net === 'tiktok' ? 'interactions / vues' : 'par post, sur les abonnés', 1) +
    '</div>' + section('Le rythme', '<p>Le <b>' + dLong(peak.d) + '</b> arrive en tête avec <b>' + fmt(peak.v) + ' ' + n.exposure[2] + '</b>' + (MATCH[peak.d] ? ', jour de match (' + MATCH[peak.d] + ')' : '') + '. Clique sur un jour pour ouvrir sa fiche.</p><div class="week-chart" style="--cols:' + ds.length + '">' +
      days.map((x, i) => '<button type="button" data-day="' + x.d + '" class="' + (x === peak ? 'is-best' : '') + '" aria-label="' + dLong(x.d) + ' : ' + fmt(x.v) + ' ' + n.exposure[2] + '"><b>' + fmt(x.v) + '</b><i style="--bar:' + Math.max(3, x.v / max * 100) + '%;--dl:' + (i * .06) + 's"></i><small>' + dDay(x.d) + ' ' + dShort(x.d) + '<br>' + x.n + ' post' + (x.n > 1 ? 's' : '') + '</small></button>').join('') + '</div>', 'de la semaine', n.label + ' · ' + n.exposure[1] + ' par jour de publication') + '</div>' +
    '<div class="panel" data-p="1"' + (WEEK.panel ? '' : ' hidden') + '>' +
      section('Le podium', '<p class="muted">Classement par ' + n.exposure[2] + '. Clique sur un post pour ouvrir sa fiche.</p><div class="cards">' + top.map((p, i) => '<div class="place"><span class="medal">N° ' + (i + 1) + '</span>' + card(net, p, i) + '</div>').join('') + '</div>', 'des posts') +
      (panel2 ? section('Types', panel2, 'et formats') : '') +
      section('Acquisition', '<div class="acquisition"><article><span class="label">Abonnés gagnés ou perdus</span><strong>À débloquer</strong><p>Jour par jour, une fois les comptes connectés.</p></article><article><span class="label">Abonnés venus grâce aux posts</span><strong>À débloquer</strong><p>Les posts qui font venir de nouveaux abonnés.</p></article></div>', 'd’abonnés') +
    '</div>' +
    section('Le bilan', bilan(BILAN[net][w.id]), 'en clair', n.label + ' · ' + w.label) +
    '<p class="muted">Source : compte public ' + esc(n.handle) + ' · compteurs cumulés des contenus publiés sur la période · relevé du ' + n.retrieved + '.</p>';
  $$('[data-panel]').forEach(b => b.onclick = () => {
    WEEK.panel = +b.dataset.panel;
    $$('[data-panel]').forEach(t => t.setAttribute('aria-pressed', String(t === b)));
    $$('.panel').forEach(p => p.hidden = +p.dataset.p !== WEEK.panel);
    animate($('.panel:not([hidden])'));
  });
  $$('[data-week]').forEach(b => b.onclick = () => { WEEK.id = b.dataset.week; const y = scrollY; weekly(net); animate(main); scrollTo({top: y, behavior: 'instant'}); });
  $$('[data-lock]').forEach(b => b.onclick = openLock);
  $$('[data-day]').forEach(b => b.onclick = () => openDay(net, b.dataset.day));
}

/* ---------- Bibliothèque ---------- */
const LIB = {}, LIB0 = {format: '', type: '', partner: '', player: '', sort: 'date', dir: 'desc', q: ''};
function library(net) {
  const n = N[net], P = posts(net), ig = net === 'instagram';
  const st = LIB[net] ??= {...LIB0};
  const uniq = (key, all) => [['', all], ...[...new Set(P.flatMap(p => p[key] ?? []))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'fr')).map(v => [v, v])];
  main.innerHTML = hero(ico(net) + 'BCM · ' + n.label + ' · archives', 'La ', 'bibliothèque', 'Toutes les publications relevées, rangées par type. Filtre, trie, ouvre une fiche.', [P.length + ' publications', period]) +
    freshness('Relevé public · ' + n.retrieved, esc(n.note)) +
    '<div class="lib"><div class="controls sticky">' +
      '<label class="lib-search">Rechercher<input type="search" id="lib-q" placeholder="Cholet, Eiko, Noël…" value="' + esc(st.q) + '"></label>' +
      pickList('lib-type', 'Type de post', uniq('type', 'Tous'), st.type) +
      (ig ? pickList('lib-partner', 'Partenaire', [['', 'Tous'], ['*', 'Avec un partenaire'], ...D.partners.map(q => [q.id, q.name])], st.partner) + pickList('lib-player', 'Joueur', uniq('players', 'Tous'), st.player) : '') +
      pickList('lib-format', 'Format', uniq('format', 'Tous'), st.format) +
      pickList('lib-sort', 'Trier par', [['date', 'Date'], [n.exposure[0], n.exposure[1]], ['comments', 'Commentaires'], ['shares', 'Partages'], ['inter', 'Interactions']], st.sort) +
      pickList('lib-dir', 'Ordre', [['desc', 'Décroissant'], ['asc', 'Croissant']], st.dir) +
    '</div><div class="results-line"><p id="lib-count"></p><button type="button" id="lib-reset">Tout afficher</button></div><div class="cards" id="lib-cards"></div>' +
    (ig ? '<p class="muted">Filtre « Joueur » : joueurs identifiés ou nommés dans la légende.</p>' : '') + '</div>' + locked(net);
  const draw = () => {
    const q = st.q.trim().toLowerCase();
    const val = p => st.sort === 'date' ? p.date : st.sort === 'inter' ? inter(p) : p[st.sort] ?? -1;
    const list = P.filter(p => (!st.format || p.format === st.format) && (!st.type || p.type === st.type) && (!st.partner || (st.partner === '*' ? p.partner : p.partner === st.partner)) && (!st.player || p.players?.includes(st.player)) && (!q || (p.title + ' ' + p.type + ' ' + (p.players || []).join(' ')).toLowerCase().includes(q)))
      .sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * (st.dir === 'asc' ? 1 : -1));
    $('#lib-count').textContent = plural(list.length, 'publication') + ' · ' + fmt(sum(list, p => expo(net, p))) + ' ' + n.exposure[2] + (list.length ? ' · score habituel : ' + fmt(Math.round(median(list.map(p => expo(net, p))))) : '');
    $('#lib-reset').hidden = !(st.q || st.format || st.type || st.partner || st.player);
    $('#lib-cards').innerHTML = list.length ? list.map((p, i) => card(net, p, i)).join('') : '<p class="muted">Aucune publication ne correspond à ces filtres.</p>';
    tilt($('#lib-cards'));
    LIB.rows = list.map(p => ({Date: dShort(p.date) + ' ' + hour(p.date), Type: p.type, Format: p.format, Titre: p.title, [n.exposure[1]]: expo(net, p), Commentaires: p.comments, Partages: p.shares, Lien: p.url}));
  };
  const bind = (id, key) => { const el = $('#' + id); if (el) el.addEventListener(el.type === 'search' ? 'input' : 'change', e => { st[key] = e.target.value; draw(); }); };
  ['q', 'format', 'type', 'partner', 'player', 'sort', 'dir'].forEach(x => bind('lib-' + x, x));
  $('#lib-reset').onclick = () => { LIB[net] = {...LIB0, sort: st.sort, dir: st.dir}; library(net); };
  draw();
}
addEventListener('claude:export', e => { if (LIB.rows && $('#lib-cards')) e.detail.setRows('#lib-cards', LIB.rows); });

/* ---------- LinkedIn : peu de posts, donc une seule page qui remonte à octobre ---------- */
function linkedin() {
  const n = N.linkedin, T = totals('linkedin'), P = [...n.posts, ...n.older], M = median(P.map(p => p.likes)), g = id => P.find(p => p.id === id);
  const rank = [...P].sort((a, b) => b.likes - a.likes), face = g('li3'), logo = g('li6');
  const duel = (p, tag, cls) => '<button type="button" class="duel-card ' + cls + '" data-post="linkedin:' + p.id + '"><img src="' + shot(p) + '" alt="" loading="lazy"><span><small>' + tag + '</small><strong>' + count(p.likes) + '</strong><em>réactions · ' + plural(p.comments, 'commentaire') + '</em><b>' + esc(p.title) + '</b></span></button>';
  main.innerHTML = hero(ico('linkedin') + 'BCM · LinkedIn', 'Le réseau ', 'des partenaires', 'Ici, le club parle aux entreprises, aux élus et à ses futurs partenaires. La page publie peu, alors ce bilan remonte jusqu’au 21 octobre.', [fmt(n.followers) + ' abonnés', P.length + ' publications']) +
    freshness('Relevé public · ' + n.retrieved, esc(n.note)) +
    '<div class="grid kpis">' + kpi('Abonnés', count(n.followers), 'sur la page du club', 4) + kpi('Meilleur post', count(rank[0].likes), 'réactions, le ' + dShort(rank[0].date), 3) + kpi('Score habituel', count(M), 'réactions par post', 2) + kpi('Publications', count(T.posts), 'en 20 jours, ' + P.length + ' depuis le 21/10', 1) + '</div>' +
    section('Le bilan', bilan(['Les grandes nouvelles : la nomination du directeur général (113 réactions, 6 commentaires) et la victoire à Strasbourg (72). Un post habituel en fait ' + fmt(M) + '.',
      'Le rythme. ' + T.posts + ' posts en 20 jours, et aucun entre le 13 et le 21 décembre. Et depuis octobre, aucun post n’est consacré à un partenaire du club.',
      'Un post par semaine, toujours avec un visage : un partenaire, un salarié, une action dans une école. C’est le réseau où une entreprise peut montrer qu’elle soutient le BCM.']), 'en clair') +
    section('Un visage', '<div class="duel">' + duel(face, 'Avec un portrait', 'win') + '<i aria-hidden="true">VS</i>' + duel(logo, 'Avec le logo seul', '') + '</div><p>Deux annonces du club à cinq jours d’écart. Le sujet joue aussi, mais sur LinkedIn on réagit d’abord à une personne.</p>', 'ou un logo') +
    section('Le classement', bars(rank.map(p => [p.title, p.likes, p.format + ' · ' + dShort(p.date)]), 'réactions'), 'des posts', 'Réactions par publication, depuis le 21 octobre') +
    section('Trois idées', '<div class="ideas"><article><b>1</b><h3>Le partenaire du mois</h3><p>Une photo du dirigeant à Dewerdt et trois lignes sur ce qui le lie au club. Il partagera le post à son propre réseau.</p></article><article><b>2</b><h3>Les métiers du club</h3><p>Reprendre le portrait de Jonathan, l’intendant : 8 100 vues sur Facebook, absent de la page LinkedIn.</p></article><article><b>3</b><h3>Le BCM Citoyen</h3><p>La vidéo d’octobre est le post le plus republié de la page (4 fois). Un rendez-vous par mois suffirait.</p></article></div>', 'pour la page') +
    section('Toutes', '<p class="muted">Clique sur un post pour ouvrir sa fiche.</p><div class="cards">' + P.map((p, i) => card('linkedin', p, i)).join('') + '</div>', 'les publications') +
    '<p class="muted">Source : page publique ' + esc(n.handle) + ', relevé du ' + n.retrieved + '. Les publications d’autres comptes republiées par le club ne sont pas comptées.</p>';
}

/* ---------- Zoom : les contenus avec Lou-Ana ---------- */
function zoom() {
  const rank = [...IGP].sort((a, b) => b.shares - a.shares).findIndex(p => p.id === 'Dgps7qdxjFJ') + 1;
  main.innerHTML = hero('BCM Citoyen · zoom', 'Lou-Ana ', 'à l’écran', 'Lou-Ana Decayeux, chargée événementiel et RSE du club, prend la parole dans deux vidéos du BCM.', [D.zoom.length + ' vidéos', 'Instagram et Facebook']) +
    freshness('Relevé public · 22/12/2026', 'Le reel Handirect du 7 décembre compte dans les 20 jours du reporting. La vidéo BCM Citoyen, d’octobre, est montrée à part.') +
    section('Les vidéos', '<div class="zoom">' + D.zoom.map(p => '<article class="fiche">' +
      '<figure class="shot"><img src="img/posts/' + p.id + '.jpg" alt="Lou-Ana Decayeux dans la vidéo : ' + esc(p.title) + '"><figcaption>' + ico(p.net) + N[p.net].label + ' · ' + dShort(p.date) + '</figcaption></figure>' +
      '<div><span class="chip" data-format="' + p.format + '">' + p.format + '</span> <span class="chip" data-format="Photo">' + p.length + '</span><h2>' + esc(p.title) + '</h2><small>' + dLong(p.date) + '</small><p>' + esc(p.text) + '</p>' +
      '<div class="metrics">' + p.metrics.map(([l, v]) => '<div><b>' + (v === null ? '–' : count(v)) + '</b><span>' + l + '</span></div>').join('') + '</div>' +
      '<div class="zoom-com"><h3>Commentaires</h3><p>' + esc(p.comments) + '</p>' + (p.more ? '<p class="muted">' + esc(p.more) + '</p>' : '') + '</div>' +
      '<a class="ext" href="' + esc(p.url) + '" target="_blank" rel="noopener">Voir la publication ↗</a></div></article>').join('') + '</div>', 'avec Lou-Ana') +
    section('À retenir', '<div class="takeaways"><article><strong>39</strong><h3>partages pour Handirect</h3><p>C’est le ' + rank + 'e post Instagram le plus partagé des 20 jours. Ce sujet se partage plus qu’il ne se commente.</p></article>' +
      '<article><strong>0</strong><h3>commentaire sur Instagram</h3><p>Finir la vidéo sur une question, par exemple « quelle action voulez-vous voir près de chez vous ? », donnerait une raison de répondre.</p></article></div>');
}

/* ---------- Fiches en popup ---------- */
const close = '<button type="button" data-close aria-label="Fermer">✕</button>';
function openPost(net, id) {
  const n = N[net], P = [...posts(net), ...(n.older || [])], p = P.find(x => x.id === id); if (!p) return;
  const ranked = [...P].sort((a, b) => expo(net, b) - expo(net, a)), rank = ranked.indexOf(p) + 1;
  const usual = median(P.map(x => expo(net, x))), diff = expo(net, p) / usual;
  const i = P.indexOf(p), q = p.partner && P5.find(x => x.id === p.partner);
  const m = [[n.exposure[1], expo(net, p)], ...(net === 'tiktok' ? [['Likes', p.likes]] : p.views ? [['Vues', p.views]] : []), ['Commentaires', p.comments], [net === 'x' ? 'Reposts' : 'Partages', p.shares], ['Interactions', inter(p)], ['Engagement', null]];
  dlg.innerHTML = '<div class="dlg-bar"><span class="label">' + ico(net) + n.label + ' · N° ' + rank + ' sur ' + P.length + '</span><div class="seg"><button type="button" data-step="-1" aria-label="Publication précédente"' + (i ? '' : ' disabled') + '>←</button><button type="button" data-step="1" aria-label="Publication suivante"' + (i < P.length - 1 ? '' : ' disabled') + '>→</button>' + close + '</div></div>' +
    '<div class="fiche">' + figure(net, p) + '<div><span class="chip" data-format="' + esc(p.format) + '">' + esc(p.format) + '</span>' + (p.type ? ' <span class="chip" data-format="Photo">' + esc(p.type) + '</span>' : '') +
    '<h2>' + esc(p.title) + '</h2><small>' + dLong(p.date) + (hour(p.date) ? ' à ' + hour(p.date) : '') + '</small>' +
    '<div class="metrics">' + m.map(([l, v]) => '<div><b>' + (l === 'Engagement' ? count(+eng(net, p).toFixed(2), 2, ' %') : v == null ? '–' : count(v)) + '</b><span>' + l + '</span></div>').join('') + '</div>' +
    '<p class="vs">' + (diff >= 1.3 ? '<b>Ça marche :</b> ' + fmt(diff, 1) + ' fois le score habituel' : diff <= .7 ? '<b>En dessous :</b> ' + fmt(diff * 100) + ' % du score habituel' : '<b>Dans la moyenne :</b> proche du score habituel') + ' (' + fmt(Math.round(usual)) + ' ' + n.exposure[2] + ').</p>' + (q ? '<p class="vs"><b>Partenaire :</b> <a href="#partenaire-' + q.id + '">' + esc(q.name) + ', voir son bilan →</a></p>' : '') +
    (net === 'facebook' || net === 'x' ? '<a class="ext" href="' + esc(p.url) + '" target="_blank" rel="noopener">Voir le compte ↗</a>' : '<a class="ext" href="' + esc(p.url) + '" target="_blank" rel="noopener">Voir la publication ↗</a>') +
    '</div></div>';
  $$('[data-step]', dlg).forEach(b => b.onclick = () => openPost(net, P[i + +b.dataset.step].id));
  show();
}
function openDay(net, d) {
  const n = N[net], x = daySeries(net).find(y => y.d === d), i = dates.indexOf(d);
  const ex = net === 'x' ? '' : '<div class="rows">' + [...x.list].sort((a, b) => expo(net, b) - expo(net, a)).map(p => '<button type="button" data-post="' + net + ':' + esc(p.id) + '">' + (shot(p) ? '<img class="thumb" src="' + shot(p) + '" alt="" loading="lazy">' : '<span class="thumb">' + ico(net) + '</span>') + '<span><span class="chip" data-format="' + esc(p.format) + '">' + esc(p.format) + '</span> ' + esc(p.title) + '<br><small>' + (hour(p.date) || 'heure non relevée') + '</small></span><b>' + fmt(expo(net, p)) + ' ' + n.exposure[2] + '</b></button>').join('') + '</div>';
  dlg.innerHTML = '<div class="dlg-bar"><span class="label">' + ico(net) + n.label + ' · fiche du jour</span><div class="seg"><button type="button" data-dstep="-1" aria-label="Jour précédent"' + (i ? '' : ' disabled') + '>←</button><button type="button" data-dstep="1" aria-label="Jour suivant"' + (i < dates.length - 1 ? '' : ' disabled') + '>→</button>' + close + '</div></div>' +
    '<div class="day"><h2><span class="goth">' + esc(dLong(d)) + '</span></h2><div class="grid kpis">' +
    kpi('Publications', count(x.n), '', 4) + kpi(n.exposure[1], count(x.v), '', 3) + kpi('Part des 20 jours', count(+(x.v / (totals(net).expo || 1) * 100).toFixed(1), 1, ' %'), '', 2) +
    '</div>' + (x.n ? (net === 'x' ? '<p class="muted">Sur X, le détail par post n’est relevé que pour les meilleurs : ' + (x.list.length ? x.list.map(p => esc(p.title) + ' (' + p.likes + ' likes)').join(', ') : 'aucun dans le top ce jour-là') + '.</p>' : ex) : '<p class="muted">Aucune publication ce jour-là.</p>') + '</div>';
  $$('[data-dstep]', dlg).forEach(b => b.onclick = () => openDay(net, dates[i + +b.dataset.dstep]));
  show();
}
function show() { if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; animate(dlg); }
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-post]'); if (!b) return; const [net, ...id] = b.dataset.post.split(':'); openPost(net, id.join(':')); });

/* ---------- Animations ---------- */
function animate(root = main) {
  $$('[data-count]', root).forEach(el => {
    const to = +el.dataset.count, d = +el.dataset.d, u = el.dataset.u;
    if (reduce || !to) { el.textContent = fmt(to, d) + u; return; }
    const t0 = performance.now(), dur = 1100;
    const step = t => { const r = Math.min(1, (t - t0) / dur), e = 1 - (1 - r) ** 3; el.textContent = fmt(to * e, d) + u; if (r < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  tilt(root);
}
function tilt(root) {
  if (!fine || reduce) return;
  $$('.card', root).forEach(c => {
    if (c.dataset.t) return; c.dataset.t = 1;
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 10 + 'deg'); c.style.setProperty('--rx', -((e.clientY - r.top) / r.height - .5) * 10 + 'deg'); });
    c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });
}
if (fine && !reduce) document.addEventListener('pointermove', e => {
  const h = e.target.closest?.('.hero'); if (!h) return;
  const r = h.getBoundingClientRect();
  h.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
  h.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
});
const bar = document.createElement('div'); bar.className = 'fx-progress'; document.body.append(bar);
const header = $('header');
const setHH = () => document.documentElement.style.setProperty('--hh', header.offsetHeight + 'px');
addEventListener('resize', setHH); setHH(); new ResizeObserver(setHH).observe(header);
const onScroll = () => { const h = document.documentElement, m = h.scrollHeight - h.clientHeight; bar.style.setProperty('--p', m > 0 ? (h.scrollTop / m).toFixed(4) : 0); header.classList.toggle('is-scrolled', h.scrollTop > 20); };
addEventListener('scroll', onScroll, {passive: true}); onScroll();
const chunk = 'Gravelines <i>●</i> Dunkerque <i>●</i> Betclic Élite <i>●</i> More Than The North <i>●</i> '.repeat(3);
$('footer').insertAdjacentHTML('beforeend', '<div class="fx-ticker" aria-hidden="true"><span>' + chunk + '</span><span>' + chunk + '</span></div>');

/* ---------- Routeur ---------- */
const views = {reseaux, types, partenaires, linkedin, 'lou-ana': zoom, 'x-semaine': () => weekly('x')};
['instagram', 'tiktok', 'facebook'].forEach(net => { views[net + '-semaine'] = () => weekly(net); views[net] = () => library(net); });
P5.forEach(q => { views['partenaire-' + q.id] = () => partenaire(q); });
let active = '';
function route() {
  const page = Object.hasOwn(views, location.hash.slice(1)) ? location.hash.slice(1) : 'reseaux';
  if (page === active) return;
  if (dlg.open) dlg.close();
  if (active.endsWith('-semaine') && !page.endsWith('-semaine')) WEEK.panel = 0;
  active = page; main.dataset.page = page;
  renderNav(page); views[page](); animate(main);
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
route();
}
