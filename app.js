/* Reporting réseaux sociaux du BCM Gravelines-Dunkerque — vues, interactions et animations.
   Une vue par route (#…), menus par réseau, récap semaine en deux onglets,
   bibliothèque filtrable, fiches en popup avec la capture de chaque post. */
{
const D = window.BCM, N = D.networks;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('main'), nav = $('nav'), dlg = $('#fiche');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- Outils ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (v, d = 0) => v == null || !isFinite(v) ? '—' : v.toLocaleString('fr-FR', {minimumFractionDigits: d, maximumFractionDigits: d});
const pct = v => fmt(v, v < 10 ? 2 : 1) + ' %';
const k = v => v >= 1000 ? fmt(v / 1000, v % 1000 ? 1 : 0) + ' K' : fmt(v);
const shift = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const dates = Array.from({length: 7}, (_, i) => shift(D.start, i));
const fr = (d, o) => new Date(d.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('fr-FR', {timeZone: 'UTC', ...o});
const dShort = d => fr(d, {day: '2-digit', month: '2-digit'});
const dDay = d => fr(d, {weekday: 'short'}).replace('.', '');
const dLong = d => fr(d, {weekday: 'long', day: 'numeric', month: 'long'});
const hour = d => d.length > 10 ? d.slice(11).replace(':', 'h') : '';
const period = fr(D.start, {day: 'numeric', month: 'long'}) + ' – ' + fr(D.end, {day: 'numeric', month: 'long', year: 'numeric'});
const inter = p => p.likes + p.comments + p.shares;
const expo = (net, p) => p[N[net].exposure[0]];
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const eng = (net, p) => net === 'tiktok' ? inter(p) / p.views * 100 : inter(p) / N[net].followers * 100;
const posts = net => N[net].posts;
const dayOf = p => p.date.slice(0, 10);
const NETS = ['instagram', 'tiktok', 'facebook', 'x'];
const totals = net => {
  const n = N[net];
  if (net === 'x') return {posts: n.totals.posts, expo: n.totals.likes, inter: n.totals.likes + n.totals.reposts + n.totals.replies, eng: (n.totals.likes + n.totals.reposts + n.totals.replies) / n.totals.posts / n.followers * 100};
  const P = posts(net);
  return {posts: P.length, expo: sum(P, p => expo(net, p)), inter: sum(P, inter), eng: sum(P, p => eng(net, p)) / P.length};
};
const daySeries = net => net === 'x'
  ? dates.map(d => ({d, v: N.x.days[d][1], n: N.x.days[d][0], list: posts('x').filter(p => dayOf(p) === d)}))
  : dates.map(d => { const list = posts(net).filter(p => dayOf(p) === d); return {d, v: sum(list, p => expo(net, p)), n: list.length, list}; });

/* ---------- Petits composants ---------- */
const ICON = {
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 3c.4 2.3 1.9 3.8 4.4 4v3.2c-1.6 0-3.1-.5-4.4-1.4v6.3a5.9 5.9 0 1 1-5.9-5.9v3.3a2.7 2.7 0 1 0 2.7 2.7V3h3.2z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.6V21h2.9z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z"/></svg>'
};
const ico = net => '<span class="ico ico-' + net + '" aria-hidden="true">' + ICON[net] + '</span>';
const NOSHOT = new Set(['fb2', 'fb3', 'fb4', 'fb5']);
const shot = p => NOSHOT.has(p.id) ? '' : 'img/posts/' + p.id + '.jpg';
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
  '<button type="button" class="card" data-post="' + net + ':' + esc(p.id) + '">' + cover(net, p, i) + '<div class="card-body"><div class="card-top"><span class="chip" data-format="' + esc(p.format) + '">' + esc(p.format) + '</span><small>' + dShort(p.date) + (hour(p.date) ? ' · ' + hour(p.date) : '') + '</small></div><div class="card-note"><span>' + note + '</span><b>' + fmt(nv) + '</b></div></div></button>';

/* ---------- Navigation ---------- */
const MENU = [
  ['reseaux', 'Vue d’ensemble'],
  [ico('instagram') + 'Instagram', [['instagram-semaine', 'Récap semaine'], ['instagram', 'Bibliothèque']]],
  [ico('tiktok') + 'TikTok', [['tiktok-semaine', 'Récap semaine'], ['tiktok', 'Bibliothèque']]],
  [ico('facebook') + 'Facebook', [['facebook-semaine', 'Récap semaine'], ['facebook', 'Bibliothèque']]],
  ['x-semaine', ico('x') + 'X'],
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

/* ---------- Vue d'ensemble ---------- */
const TAKE = [
  ['65 %', 'des likes Instagram le jour du match', 'Le samedi 19/12 concentre 4 866 likes sur 7 435. Hors samedi, aucun jour ne dépasse 810 likes : un contenu joueur fort en milieu de semaine lisserait l’engagement.', 'instagram-semaine'],
  ['× 2,5', 'photos de joueurs contre affiches', '267 likes en moyenne pour une photo ou un carrousel de joueurs, 105 pour une affiche (hors carrousel des prospects à 2 850 likes, mis à part).', 'instagram'],
  ['40', 'commentaires sur Facebook pour le score final', 'Contre 1 seul sur Instagram pour le même sujet. Instagram aime, Facebook discute : chaque réseau a son rôle.', 'facebook-semaine'],
  ['153 K', 'vues possibles sur TikTok', 'La vidéo du 11/12 l’a prouvé. Cette semaine, 3 vidéos pour 2 606 vues en moyenne : il manque la régularité.', 'tiktok-semaine']
];
const HOME = {net: 'all', day: '2026-12-19', more: false};
const MATCH = {'2026-12-19': 'BCM – Cholet'};
const netsOf = net => net === 'all' ? NETS : [net];
/* Un jour, tous réseaux ou un seul. Sur X, commentaires et reposts ne sont relevés qu'à la semaine. */
const dayStat = (net, d) => netsOf(net).reduce((s, n) => {
  const x = daySeries(n).find(y => y.d === d);
  s.n += x.n; s.by[n] = x.n;
  s.likes += n === 'x' ? x.v : sum(x.list, p => p.likes);
  if (n !== 'x') { s.other += sum(x.list, p => p.comments + p.shares); }
  s.list.push(...x.list.map(p => ({net: n, p})));
  return s;
}, {n: 0, likes: 0, other: 0, by: {}, list: []});
const byInter = list => [...list].sort((a, b) => inter(b.p) - inter(a.p));
const plural = (n, w) => fmt(n) + ' ' + w + (n > 1 ? 's' : '');
const netLabel = net => net === 'all' ? 'Tous les réseaux' : N[net].label;
const homeCards = list => list.map((o, i) => card(o.net, o.p, i)).join('');

function calendar(net) {
  const m = D.start.slice(0, 7), last = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate();
  const offset = (new Date(m + '-01T12:00:00Z').getUTCDay() + 6) % 7;
  const S = Object.fromEntries(dates.map(d => [d, dayStat(net, d)])), max = Math.max(1, ...dates.map(d => S[d].n));
  return '<div class="calendar">' + ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(d => '<small>' + d + '</small>').join('') +
    '<span></span>'.repeat(offset) + Array.from({length: last}, (_, i) => {
      const d = m + '-' + String(i + 1).padStart(2, '0'), s = S[d];
      if (!s) return '<span class="cal-off">' + (i + 1) + '</span>';
      return '<button type="button" data-cal="' + d + '" aria-pressed="' + (d === HOME.day) + '" class="' + (MATCH[d] ? 'is-match' : '') + '" style="--activity:' + Math.round(s.n / max * 100) + '%;--dl:' + (dates.indexOf(d) * .06) + 's" aria-label="' + dLong(d) + ' · ' + plural(s.n, 'publication') + (MATCH[d] ? ' · match ' + MATCH[d] : '') + '">' +
        '<b>' + (i + 1) + '</b>' + (MATCH[d] ? '<em>' + MATCH[d] + '</em>' : '') + '<span class="cal-nets">' + netsOf(net).filter(n => s.by[n]).map(ico).join('') + '</span><small><strong>' + s.n + '</strong> post' + (s.n > 1 ? 's' : '') + '</small></button>';
    }).join('') + '</div>';
}
const pickList = (id, label, list, cur) => '<label>' + label + '<select id="' + id + '">' + list.map(([v, l]) => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>';
const LAB = {metric: 'inter'};
function reseaux() {
  const T = Object.fromEntries(NETS.map(n => [n, totals(n)]));
  main.innerHTML = hero('Journal des publications', 'La semaine ', 'au jour le jour', 'Parcours les publications de chaque journée sur les 4 réseaux.', ['12e journée · BCM – Cholet', period]) +
    freshness('Relevé public · 21/12/2026', 'Aperçu réalisé avec les chiffres visibles publiquement sur les comptes officiels du club.') +
    '<div class="controls sticky">' + pickList('home-net', 'Réseau', [['all', 'Tous les réseaux'], ...NETS.map(n => [n, N[n].label])], HOME.net) + '<p id="home-status" role="status"></p></div>' +
    '<section class="cal-section"><h2>Décembre <span class="goth">2026</span></h2><p class="muted">Semaine relevée : du 14 au 20 décembre. Clique sur un jour pour ouvrir sa fiche.</p><div id="home-cal"></div></section>' +
    '<div id="home-posts"></div><div id="home-lab"></div>' +
    section('À retenir', '<div class="takeaways">' + TAKE.map(([n, h, p, href]) => '<article><strong>' + n + '</strong><h3>' + h + '</h3><p>' + p + '</p><p style="margin-top:.7rem"><a href="#' + href + '">Voir le détail →</a></p></article>').join('') + '</div>', 'cette semaine') +
    '<p class="muted">Sources : comptes publics officiels, relevés le 21/12/2026. Compteurs cumulés des posts publiés chaque jour. Facebook compté depuis le samedi 19/12 à 18h30. Sur X, tous les posts sont comptés, mais seuls les 5 plus likés ont une fiche.</p>';

  const drawCal = () => {
    $('#home-cal').innerHTML = calendar(HOME.net);
    $$('[data-cal]').forEach(b => b.onclick = () => { HOME.day = b.dataset.cal; HOME.more = false; drawCal(); drawPosts(); openAll(HOME.net, HOME.day); });
  };
  const drawPosts = () => {
    const d = HOME.day, s = dayStat(HOME.net, d), list = byInter(s.list);
    $('#home-status').textContent = netLabel(HOME.net) + ' · ' + plural(s.n, 'post') + ' le ' + dShort(d);
    $('#home-posts').innerHTML = section('Les posts du', list.length ? '<div class="cards">' + homeCards(HOME.more ? list : list.slice(0, 8)) + '</div>' + (list.length > 8 && !HOME.more ? '<p class="more"><button type="button" id="home-more">Afficher les ' + list.length + ' publications</button></p>' : '') : '<p class="muted">Aucune fiche de publication pour cette journée et ce réseau.</p>', dLong(d));
    const more = $('#home-more'); if (more) more.onclick = () => { HOME.more = true; drawPosts(); };
    tilt($('#home-posts'));
  };
  const drawLab = () => {
    const nets = netsOf(HOME.net), S = dates.map(d => dayStat(HOME.net, d));
    const likes = sum(S, s => s.likes), all = sum(NETS, n => T[n].inter), tot = sum(nets, n => T[n].inter), pubs = sum(nets, n => T[n].posts);
    const lead = HOME.net === 'all' ? [...NETS].sort((a, b) => T[b].inter - T[a].inter)[0] : HOME.net, share = T[lead].inter / all * 100;
    const top = byInter(nets.flatMap(n => posts(n).map(p => ({net: n, p})))).slice(0, 5);
    const fol = sum(nets, n => N[n].followers);
    $('#home-lab').innerHTML = '<div class="grid kpis">' +
        kpi('Publications', count(pubs), netLabel(HOME.net).toLowerCase() === 'tous les réseaux' ? 'sur les 4 réseaux' : 'sur ' + netLabel(HOME.net), 4) +
        kpi('Interactions', count(tot), 'likes, commentaires, partages', 3) +
        kpi('Likes et réactions', count(likes), fmt(likes / pubs) + ' par publication', 2) +
        kpi('Abonnés', count(fol / 1000, 1, ' K'), HOME.net === 'all' ? 'cumulés sur les 4 comptes' : esc(N[HOME.net].handle), 1) + '</div>' +
      section('Le poids', '<div class="format-donut"><div class="donut" style="--angle:' + (share * 3.6).toFixed(1) + 'deg"><strong>' + count(+share.toFixed(0), 0, ' %') + '</strong></div><div><span class="label">des interactions de la semaine</span><h3>' + ico(lead) + N[lead].label + '</h3><p>' + fmt(T[lead].inter) + ' interactions sur ' + fmt(all) + '</p><a href="#' + lead + '-semaine">Voir le récap ' + N[lead].label + ' →</a></div></div>' +
        '<div class="controls">' + pickList('lab-metric', 'Indicateur', [['inter', 'Interactions'], ['posts', 'Publications'], ['followers', 'Abonnés'], ['eng', 'Engagement moyen par post']], LAB.metric) + '</div><div id="lab-bars"></div><p class="muted" id="lab-note"></p>', 'des réseaux') +
      section('Top 5', '<p class="muted">Classement par interactions. Clique sur un post pour ouvrir sa fiche.</p><div class="cards top5">' + top.map((o, i) => '<div class="place"><span class="medal">N° ' + (i + 1) + '</span>' + card(o.net, o.p, i) + '</div>').join('') + '</div>', 'des posts') +
      section('Les jours', bars(dates.map((d, i) => [fr(d, {weekday: 'long'}), S[i].likes, plural(S[i].n, 'publication')]), 'likes'), 'de la semaine', 'Likes et réactions · ' + netLabel(HOME.net));
    const drawBars = () => {
      const m = LAB.metric;
      $('#lab-bars').innerHTML = bars(NETS.map(n => [N[n].label, m === 'followers' ? N[n].followers : m === 'eng' ? +T[n].eng.toFixed(2) : T[n][m], N[n].handle]), m === 'eng' ? '%' : '');
      $$('#lab-bars .bar').forEach((b, i) => { b.dataset.net = NETS[i]; b.tabIndex = 0; b.setAttribute('role', 'button'); b.setAttribute('aria-pressed', String(HOME.net === NETS[i])); const go = () => setNet(HOME.net === NETS[i] ? 'all' : NETS[i]); b.onclick = go; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
      $('#lab-note').textContent = 'Clique sur un réseau pour filtrer toute la page. ' + {followers: 'TikTok est le plus gros compte du club, devant Facebook.', posts: 'X compte 50 posts, dont 37 le jour du match.', inter: 'Likes, commentaires et partages ou reposts additionnés.', eng: 'Interactions par post rapportées aux abonnés ; sur TikTok, rapportées aux vues.'}[m] + (m === 'followers' ? '' : ' Facebook : depuis samedi 18h30.');
    };
    $('#lab-metric').onchange = e => { LAB.metric = e.target.value; drawBars(); };
    drawBars(); tilt($('#home-lab'));
  };
  const setNet = net => { HOME.net = net; HOME.more = false; $('#home-net').value = net; drawCal(); drawPosts(); drawLab(); animate($('#home-lab')); };
  $('#home-net').onchange = e => setNet(e.target.value);
  drawCal(); drawPosts(); drawLab();
}
/* Fiche d'un jour, tous réseaux réunis */
function openAll(net, d) {
  if (net !== 'all') return openDay(net, d);
  const s = dayStat('all', d), i = dates.indexOf(d), week = sum(dates, x => dayStat('all', x).likes);
  dlg.innerHTML = '<div class="dlg-bar"><span class="label">Le journal · tous les réseaux</span><div class="seg"><button type="button" data-dstep="-1" aria-label="Jour précédent"' + (i ? '' : ' disabled') + '>←</button><button type="button" data-dstep="1" aria-label="Jour suivant"' + (i < 6 ? '' : ' disabled') + '>→</button>' + close + '</div></div>' +
    '<div class="day"><h2><span class="goth">' + esc(dLong(d)) + '</span></h2><p class="day-analysis">' + plural(s.n, 'publication') + ' et ' + fmt(s.likes) + ' likes et réactions, soit ' + fmt(s.likes / week * 100, 1) + ' % de la semaine. ' + NETS.filter(n => s.by[n]).map(n => N[n].label + ' : ' + s.by[n]).join(' · ') + '.' + (MATCH[d] ? ' Jour de match : ' + MATCH[d] + '.' : '') + '</p>' +
    '<div class="grid kpis">' + kpi('Publications', count(s.n), '', 4) + kpi('Likes et réactions', count(s.likes), '', 3) + kpi('Commentaires, partages', count(s.other), s.by.x ? 'hors X' : '', 2) + kpi('Part de la semaine', count(+(s.likes / week * 100).toFixed(1), 1, ' %'), 'des likes et réactions', 1) + '</div>' +
    '<h3>Les publications</h3><div class="rows">' + byInter(s.list).map(({net: n, p}) => '<button type="button" data-post="' + n + ':' + esc(p.id) + '">' + (shot(p) ? '<img class="thumb" src="' + shot(p) + '" alt="" loading="lazy">' : '<span class="thumb">' + ico(n) + '</span>') + '<span><span class="chip" data-format="' + esc(p.format) + '">' + ico(n) + esc(p.format) + '</span> ' + esc(p.title) + '<br><small>' + (hour(p.date) || 'heure non publique') + '</small></span><b>' + fmt(inter(p)) + ' interactions</b></button>').join('') + '</div>' +
    (s.by.x ? '<p class="muted">Sur X, seuls les posts du top 5 de la semaine sont listés.</p>' : '') + (d < '2026-12-19' ? '<p class="muted">Facebook n’est pas visible en public avant le samedi 19/12 à 18h30.</p>' : '') + '</div>';
  $$('[data-dstep]', dlg).forEach(b => b.onclick = () => openAll('all', dates[i + +b.dataset.dstep]));
  show();
}

/* ---------- Récap semaine (01 · tableau de bord / 02 · temps forts) ---------- */
const WEEK = {panel: 0};
function weekly(net) {
  const n = N[net], T = totals(net), days = daySeries(net);
  const peak = days.reduce((a, b) => b.v > a.v ? b : a);
  const max = peak.v || 1;
  const P = posts(net);
  const top = [...P].sort((a, b) => expo(net, b) - expo(net, a)).slice(0, 3);
  const byKey = key => { const g = {}; P.forEach(p => { (g[p[key]] ??= []).push(p); }); return Object.entries(g); };
  const formats = byKey('format');
  const panel2 = net === 'x' ? '' :
    '<div class="duo"><article><h3>Publications par format</h3>' + bars(formats.map(([f, l]) => [f, l.length])) + '</article><article><h3>' + n.exposure[1] + ' par format</h3>' + bars(formats.map(([f, l]) => [f, sum(l, p => expo(net, p))]), n.exposure[2]) + '</article></div>' +
    (net === 'instagram' ? '<h3>Quels sujets ressortent ?</h3><p class="muted">Moyenne de likes par publication, par famille de contenu.</p>' + bars(byKey('topic').map(([t, l]) => [t, Math.round(sum(l, p => p.likes) / l.length), l.length + ' publication' + (l.length > 1 ? 's' : '')]).sort((a, b) => b[1] - a[1]), 'likes') : '');
  main.innerHTML = hero(ico(net) + 'BCM · ' + n.label + ' · bilan hebdo', 'La semaine ', 'en chiffres', period + ' · ' + esc(n.handle) + ' · ' + k(n.followers) + ' abonnés', [fmt(T.posts) + ' publications', 'Pic : ' + dLong(peak.d)]) +
    freshness('Relevé public · 21/12/2026', esc(n.note)) +
    '<div class="tabs" role="group" aria-label="Vue du récap"><button type="button" data-panel="0" aria-pressed="' + (WEEK.panel === 0) + '">01 · Le tableau de bord</button><button type="button" data-panel="1" aria-pressed="' + (WEEK.panel === 1) + '">02 · Les temps forts</button></div>' +
    '<div class="panel" data-p="0"' + (WEEK.panel ? ' hidden' : '') + '><div class="grid kpis">' +
      kpi('Publications', count(T.posts), net === 'facebook' ? 'visibles depuis sam. 18h30' : 'dans la semaine', 4) +
      kpi(n.exposure[1], count(T.expo), 'cumulés sur la semaine', 3) +
      kpi('Interactions', count(T.inter), 'likes, commentaires, partages', 2) +
      kpi('Engagement moyen', count(+T.eng.toFixed(2), 2, ' %'), net === 'tiktok' ? 'interactions / vues' : 'par post, sur les abonnés', 1) +
    '</div>' + section('Le rythme', '<p>Le <b>' + dLong(peak.d) + '</b> arrive en tête avec <b>' + fmt(peak.v) + ' ' + n.exposure[2] + '</b>' + (net === 'instagram' ? ', soit ' + Math.round(peak.v / T.expo * 100) + ' % de la semaine' : '') + '. Clique sur un jour pour ouvrir sa fiche.</p><div class="week-chart">' +
      days.map((x, i) => '<button type="button" data-day="' + x.d + '" class="' + (x === peak ? 'is-best' : '') + '" aria-label="' + dLong(x.d) + ' : ' + fmt(x.v) + ' ' + n.exposure[2] + '"><b>' + fmt(x.v) + '</b><i style="--bar:' + Math.max(3, x.v / max * 100) + '%;--dl:' + (i * .06) + 's"></i><small>' + dDay(x.d) + ' ' + dShort(x.d) + '<br>' + x.n + ' post' + (x.n > 1 ? 's' : '') + '</small></button>').join('') + '</div>', 'de la semaine', n.label + ' · ' + n.exposure[1] + ' par jour de publication') + '</div>' +
    '<div class="panel" data-p="1"' + (WEEK.panel ? '' : ' hidden') + '>' +
      section('Le podium', '<p class="muted">Classement par ' + n.exposure[2] + '. Clique sur un post pour ouvrir sa fiche.</p><div class="cards">' + top.map((p, i) => '<div class="place"><span class="medal">N° ' + (i + 1) + '</span>' + card(net, p, i) + '</div>').join('') + '</div>', 'des posts') +
      (panel2 ? section('Formats', panel2, 'et sujets') : '') +
      section('Acquisition', '<div class="acquisition"><article><span class="label">Abonnés nets du compte</span><strong>Avec l’accès</strong><p>Gains et pertes jour par jour.</p></article><article><span class="label">Abonnés attribués aux contenus</span><strong>Avec l’accès</strong><p>Les posts qui font venir de nouveaux abonnés.</p></article></div>', 'd’abonnés') +
    '</div>' +
    '<p class="muted">Source : compte public ' + esc(n.handle) + ' · compteurs cumulés des contenus publiés sur la période · relevé du 21/12/2026.</p>';
  $$('[data-panel]').forEach(b => b.onclick = () => {
    WEEK.panel = +b.dataset.panel;
    $$('[data-panel]').forEach(t => t.setAttribute('aria-pressed', String(t === b)));
    $$('.panel').forEach(p => p.hidden = +p.dataset.p !== WEEK.panel);
    animate($('.panel:not([hidden])'));
  });
  $$('[data-day]').forEach(b => b.onclick = () => openDay(net, b.dataset.day));
}

/* ---------- Bibliothèque ---------- */
const LIB = {};
function library(net) {
  const n = N[net], P = posts(net);
  const st = LIB[net] ??= {format: 'Tous', topic: 'Tous', sort: 'date', dir: 'desc', q: ''};
  const opts = (id, label, list, cur) => '<label>' + label + '<select id="' + id + '">' + list.map(([v, l]) => '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select></label>';
  const uniq = key => ['Tous', ...new Set(P.map(p => p[key]))].map(v => [v, v === 'Tous' ? 'Tous' : v]);
  main.innerHTML = hero(ico(net) + 'BCM · ' + n.label + ' · archives', 'La ', 'bibliothèque', 'Toutes les publications de la semaine du ' + period + '. Filtre, trie, ouvre une fiche.', [P.length + ' publications', esc(n.handle)]) +
    freshness('Relevé public · 21/12/2026', esc(n.note)) +
    '<div class="controls sticky">' +
      '<label style="flex:1 1 14rem">Rechercher<input type="search" id="lib-q" placeholder="Cholet, Eiko, Noël…" value="' + esc(st.q) + '"></label>' +
      opts('lib-format', 'Format', uniq('format'), st.format) +
      (net === 'instagram' ? opts('lib-topic', 'Sujet', uniq('topic'), st.topic) : '') +
      opts('lib-sort', 'Trier par', [['date', 'Date'], [n.exposure[0], n.exposure[1]], ['comments', 'Commentaires'], ['shares', 'Partages'], ['inter', 'Interactions']].filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i), st.sort) +
      opts('lib-dir', 'Ordre', [['desc', 'Décroissant'], ['asc', 'Croissant']], st.dir) +
    '</div><div class="results-line"><p id="lib-count"></p></div><div class="cards" id="lib-cards"></div>';
  const draw = () => {
    const q = st.q.trim().toLowerCase();
    const val = p => st.sort === 'date' ? p.date : st.sort === 'inter' ? inter(p) : p[st.sort];
    const list = P.filter(p => (st.format === 'Tous' || p.format === st.format) && (st.topic === 'Tous' || p.topic === st.topic) && (!q || p.title.toLowerCase().includes(q)))
      .sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * (st.dir === 'asc' ? 1 : -1));
    $('#lib-count').textContent = list.length + ' publication' + (list.length > 1 ? 's' : '') + ' · ' + fmt(sum(list, p => expo(net, p))) + ' ' + n.exposure[2];
    $('#lib-cards').innerHTML = list.length ? list.map((p, i) => card(net, p, i)).join('') : '<p class="muted">Aucune publication ne correspond à ces filtres.</p>';
    tilt($('#lib-cards'));
    LIB.rows = list.map(p => ({Date: dShort(p.date) + ' ' + hour(p.date), Format: p.format, Titre: p.title, [n.exposure[1]]: expo(net, p), Commentaires: p.comments, Partages: p.shares, Lien: p.url}));
  };
  const bind = (id, key) => { const el = $('#' + id); if (el) el.addEventListener(el.type === 'search' ? 'input' : 'change', e => { st[key] = e.target.value; draw(); }); };
  bind('lib-q', 'q'); bind('lib-format', 'format'); bind('lib-topic', 'topic'); bind('lib-sort', 'sort'); bind('lib-dir', 'dir');
  draw();
}
addEventListener('claude:export', e => { if (LIB.rows && $('#lib-cards')) e.detail.setRows('#lib-cards', LIB.rows); });

/* ---------- Zoom : les contenus avec Lou-Ana (hors semaine) ---------- */
function zoom() {
  const maxShares = Math.max(...posts('instagram').map(p => p.shares));
  main.innerHTML = hero('BCM Citoyen · zoom', 'Lou-Ana ', 'à l’écran', 'Lou-Ana Decayeux, chargée événementiel et RSE du club, prend la parole dans deux vidéos du BCM.', [D.zoom.length + ' vidéos', 'Instagram et Facebook']) +
    freshness('Relevé public · 22/12/2026', 'Ces vidéos datent d’avant la semaine du 14 au 20 décembre : elles ne comptent pas dans les totaux du reporting.') +
    section('Les vidéos', '<div class="zoom">' + D.zoom.map(p => '<article class="fiche">' +
      '<figure class="shot"><img src="img/posts/' + p.id + '.jpg" alt="Lou-Ana Decayeux dans la vidéo : ' + esc(p.title) + '"><figcaption>' + ico(p.net) + N[p.net].label + ' · ' + dShort(p.date) + '</figcaption></figure>' +
      '<div><span class="chip" data-format="' + p.format + '">' + p.format + '</span> <span class="chip" data-format="Photo">' + p.length + '</span><h2>' + esc(p.title) + '</h2><small>' + dLong(p.date) + '</small><p>' + esc(p.text) + '</p>' +
      '<div class="metrics">' + p.metrics.map(([l, v]) => '<div><b>' + (v === null ? '–' : count(v)) + '</b><span>' + l + '</span></div>').join('') + '</div>' +
      '<div class="zoom-com"><h3>Commentaires</h3><p>' + esc(p.comments) + '</p>' + (p.more ? '<p class="muted">' + esc(p.more) + '</p>' : '') + '</div>' +
      '<a class="ext" href="' + esc(p.url) + '" target="_blank" rel="noopener">Voir la publication ↗</a></div></article>').join('') + '</div>', 'avec Lou-Ana') +
    section('À retenir', '<div class="takeaways"><article><strong>39</strong><h3>partages pour Handirect</h3><p>Le post le plus partagé de la semaine du 14 au 20 décembre en compte ' + maxShares + '. Ce sujet se partage plus qu’il ne se commente.</p></article>' +
      '<article><strong>0</strong><h3>commentaire sur Instagram</h3><p>Finir la vidéo sur une question, par exemple « quelle action voulez-vous voir près de chez vous ? », donnerait une raison de répondre.</p></article></div>');
}

/* ---------- Fiches en popup ---------- */
const close = '<button type="button" data-close aria-label="Fermer">✕</button>';
function openPost(net, id) {
  const n = N[net], P = posts(net), p = P.find(x => x.id === id); if (!p) return;
  const ranked = [...P].sort((a, b) => expo(net, b) - expo(net, a)), rank = ranked.indexOf(p) + 1;
  const avg = sum(P, x => expo(net, x)) / P.length, diff = (expo(net, p) / avg - 1) * 100;
  const i = P.indexOf(p);
  const m = [[n.exposure[1], expo(net, p)], ...(net === 'tiktok' ? [['Likes', p.likes]] : []), ['Commentaires', p.comments], [net === 'x' ? 'Reposts' : 'Partages', p.shares], ['Interactions', inter(p)], ['Engagement', null]];
  dlg.innerHTML = '<div class="dlg-bar"><span class="label">' + ico(net) + n.label + ' · N° ' + rank + ' sur ' + P.length + '</span><div class="seg"><button type="button" data-step="-1" aria-label="Publication précédente"' + (i ? '' : ' disabled') + '>←</button><button type="button" data-step="1" aria-label="Publication suivante"' + (i < P.length - 1 ? '' : ' disabled') + '>→</button>' + close + '</div></div>' +
    '<div class="fiche">' + figure(net, p) + '<div><span class="chip" data-format="' + esc(p.format) + '">' + esc(p.format) + '</span>' + (p.topic ? ' <span class="chip" data-format="Photo">' + esc(p.topic) + '</span>' : '') +
    '<h2>' + esc(p.title) + '</h2><small>' + dLong(p.date) + (hour(p.date) ? ' à ' + hour(p.date) : '') + '</small>' +
    '<div class="metrics">' + m.map(([l, v]) => '<div><b>' + (l === 'Engagement' ? count(+eng(net, p).toFixed(2), 2, ' %') : count(v)) + '</b><span>' + l + '</span></div>').join('') + '</div>' +
    '<p class="vs">' + (diff >= 0 ? '<b>+' + fmt(diff, 0) + ' %</b> au-dessus' : '<b>' + fmt(diff, 0) + ' %</b> en dessous') + ' de la moyenne de la semaine (' + fmt(Math.round(avg)) + ' ' + n.exposure[2] + ' par post).</p>' +
    (net === 'facebook' || net === 'x' ? '<a class="ext" href="' + esc(p.url) + '" target="_blank" rel="noopener">Voir le compte ↗</a>' : '<a class="ext" href="' + esc(p.url) + '" target="_blank" rel="noopener">Voir la publication ↗</a>') +
    '</div></div>';
  $$('[data-step]', dlg).forEach(b => b.onclick = () => openPost(net, P[i + +b.dataset.step].id));
  show();
}
function openDay(net, d) {
  const n = N[net], x = daySeries(net).find(y => y.d === d), i = dates.indexOf(d);
  const ex = net === 'x' ? '' : '<div class="rows">' + [...x.list].sort((a, b) => expo(net, b) - expo(net, a)).map(p => '<button type="button" data-post="' + net + ':' + esc(p.id) + '">' + (shot(p) ? '<img class="thumb" src="' + shot(p) + '" alt="" loading="lazy">' : '<span class="thumb">' + ico(net) + '</span>') + '<span><span class="chip" data-format="' + esc(p.format) + '">' + esc(p.format) + '</span> ' + esc(p.title) + '<br><small>' + (hour(p.date) || 'heure non publique') + '</small></span><b>' + fmt(expo(net, p)) + ' ' + n.exposure[2] + '</b></button>').join('') + '</div>';
  dlg.innerHTML = '<div class="dlg-bar"><span class="label">' + ico(net) + n.label + ' · fiche du jour</span><div class="seg"><button type="button" data-dstep="-1" aria-label="Jour précédent"' + (i ? '' : ' disabled') + '>←</button><button type="button" data-dstep="1" aria-label="Jour suivant"' + (i < 6 ? '' : ' disabled') + '>→</button>' + close + '</div></div>' +
    '<div class="day"><h2><span class="goth">' + esc(dLong(d)) + '</span></h2><div class="grid kpis">' +
    kpi('Publications', count(x.n), '', 4) + kpi(n.exposure[1], count(x.v), '', 3) + kpi('Part de la semaine', count(+(x.v / (totals(net).expo || 1) * 100).toFixed(1), 1, ' %'), '', 2) +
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
const views = {reseaux, 'lou-ana': zoom, 'x-semaine': () => weekly('x')};
['instagram', 'tiktok', 'facebook'].forEach(net => { views[net + '-semaine'] = () => weekly(net); views[net] = () => library(net); });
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
