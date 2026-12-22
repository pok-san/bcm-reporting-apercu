/* Aperçu BCM · chiffres publics relevés le 21/12/2026 sur les comptes officiels.
   Semaine du lundi 14 au dimanche 20 décembre 2026, heure de Paris.
   kind : 'affiche' (visuel graphique) ou 'photo' (photo de joueurs) ; sujet : famille de contenu. */
window.BCM = {
  start: '2026-12-14', end: '2026-12-20', retrieved: '2026-12-21',
  networks: {
    instagram: {
      label: 'Instagram', handle: '@bcmbasketball', followers: 28700, url: 'https://www.instagram.com/bcmbasketball/',
      exposure: ['likes', 'Likes', 'likes'],
      note: 'Instagram ne montre pas les vues ni la portée en public : le récap se base sur les likes.',
      posts: [
        ['DhKvNQSERDK','2026-12-20 11:55','Carrousel','photo','Match',"En images, revivez la rencontre d’hier face à Cholet",195,0,3],
        ['DhJGIXARrlU','2026-12-19 20:52','Photo','affiche','Match','Score final : le BCM s’incline face à Cholet',171,1,4],
        ['DhI3V_Xkacz','2026-12-19 19:55','Photo','photo','Club & solidarité','Le BCM s’engage pour le Secours populaire',219,1,3],
        ['DhI-4vckSvX','2026-12-19 19:34','Photo','affiche','Match','Mi-temps : Jaren Lewis déjà à 16 points',194,0,0],
        ['DhIvp7nR5l0','2026-12-19 19:04','Photo','affiche','Match','C’est parti à Dewerdt face à Cholet',68,1,0],
        ['DhI0Y9AkVQG','2026-12-19 18:02','Photo','photo','Match','L’heure approche',188,0,2],
        ['DhIy46rEbZU','2026-12-19 17:49','Carrousel','photo','Match','Plusieurs prospects des deux côtés du terrain ce soir à Dewerdt',2850,0,15],
        ['DhItj18kSeD','2026-12-19 17:10','Carrousel','photo','Match','Les gars sont là : arrivée des joueurs',597,1,5],
        ['DhIb164kR3g','2026-12-19 14:27','Photo','photo','Club & solidarité','Nos peluches sont prêtes pour le lancer',120,0,1],
        ['DhIX5_-EUZc','2026-12-19 13:53','Photo','affiche','Partenaires','Le joueur à surveiller, by RéPI Sécurité',114,0,0],
        ['DhIC9AgEa5N','2026-12-19 10:50','Photo','annonce','Effectif & staff','Les premiers mots d’Eiko Potthast au club',196,0,2],
        ['DhGz3Jlxmkz','2026-12-19 09:30','Photo','affiche','Match','Gameday face à Cholet',149,0,3],
        ['DhGYaL7kb7y','2026-12-18 19:19','Photo','affiche','Match','Face à face : 12e journée de Betclic ÉLITE',86,0,0],
        ['DhFxDCHxXXd','2026-12-18 13:37','Photo','affiche','Match','Rendez-vous demain à Dewerdt',90,0,3],
        ['DhFh_qaRnpR','2026-12-18 13:11','Photo','annonce','Effectif & staff','Bienvenue Eiko Potthast, nouvel assistant coach',593,2,3],
        ['DhDcn8FERZQ','2026-12-17 15:58','Photo','photo','Club & solidarité','Noël avec les clubs ÉLITE',159,0,4],
        ['DhDFZJQRY-A','2026-12-17 12:36','Photo','affiche','Match','Boarding time : le BCM reçoit Cholet samedi',52,0,0],
        ['DhCyXORkSoO','2026-12-17 09:49','Carrousel','photo','Club & solidarité','L’arbre de Noël du BCM',186,0,0],
        ['DhAZYmYRKfH','2026-12-16 14:00','Photo','affiche','Billetterie','Continuer la série, avec vous : billetterie Cholet',63,0,3],
        ['DhAW2inR2RC','2026-12-16 12:00','Photo','affiche','Partenaires','Rencontre avec les joueurs à la vitrine Passion Sport',98,0,1],
        ['Dg9rNP8kbTc','2026-12-15 16:42','Carrousel','photo','Club & solidarité','Nos maritimes au Marché de Noël de Gravelines',575,1,7],
        ['Dg-fgWkRYh5','2026-12-15','Reel','photo','Club & solidarité','Reel : le Marché de Noël de Gravelines',233,0,18],
        ['Dg7r2DVxzvs','2026-12-14 16:58','Photo','affiche','Club & solidarité','On compte sur vous : lancer de peluches',74,1,3],
        ['Dg7u8MRkXfM','2026-12-14 16:04','Photo','photo','Club & solidarité','On vous attend au stand du Marché de Noël',165,0,1]
      ].map(([id,date,format,kind,topic,title,likes,comments,shares]) => ({id,date,format,kind,topic,title,likes,comments,shares,url:'https://www.instagram.com/p/'+id+'/'}))
    },
    tiktok: {
      label: 'TikTok', handle: '@bcmbasket', followers: 65700, url: 'https://www.tiktok.com/@bcmbasket',
      exposure: ['views', 'Vues', 'vues'],
      note: 'Pour rappel, la vidéo du 11/12 « Le numéro sur le maillot, mais en centimètres » a atteint 153 200 vues.',
      posts: [
        ['7721370593647496481','2026-12-20 14:01','Quelques actions du match face à Cholet',1473,191,1,1],
        ['7720653072405433639','2026-12-18 15:37','Nos maritimes au marché de Noël de Gravelines',2343,214,4,6],
        ['7720286254784318759','2026-12-17 15:53','Inside Espoirs à l’INSEP',4003,415,0,7]
      ].map(([id,date,title,views,likes,comments,shares]) => ({id,date,format:'Vidéo',title,views,likes,comments,shares,url:'https://www.tiktok.com/@bcmbasket/video/'+id}))
    },
    facebook: {
      label: 'Facebook', handle: 'BCM Gravelines Dunkerque - Officiel', followers: 48000, url: 'https://www.facebook.com/BCMbasket',
      exposure: ['likes', 'Réactions', 'réactions'],
      partialFrom: '2026-12-19 18:30',
      note: 'Sans connexion, Facebook ne montre que les publications depuis le samedi 19/12 à 18h30 : la semaine complète arrive avec l’accès à la page.',
      posts: [
        ['2026-12-20 11:52','En images, revivez la rencontre face à Cholet',45,1,0],
        ['2026-12-19 20:36','Score final : le BCM craque dans le dernier quart-temps',107,40,7],
        ['2026-12-19 20:08','Fin du 3e quart-temps',47,0,0],
        ['2026-12-19 19:27','Mi-temps face à Cholet',75,7,0],
        ['2026-12-19 18:55','Fin du 1er quart-temps',18,0,0],
        ['2026-12-19 18:30','C’est parti à Dewerdt pour la 12e journée',19,1,0]
      ].map(([date,title,likes,comments,shares],i) => ({id:'fb'+i,date,format:'Publication',title,likes,comments,shares,url:'https://www.facebook.com/BCMbasket'}))
    },
    x: {
      label: 'X', handle: '@BCMBasket', followers: 14300, url: 'https://x.com/BCMBasket',
      exposure: ['likes', 'Likes', 'likes'],
      note: 'Sur X, le détail est compté jour par jour : 50 posts, 79 likes, 4 reposts et 4 réponses dans la semaine.',
      totals: { posts: 50, likes: 79, reposts: 4, replies: 4 },
      days: { '2026-12-14':[2,4], '2026-12-15':[2,5], '2026-12-16':[2,8], '2026-12-17':[2,4], '2026-12-18':[3,12], '2026-12-19':[37,42], '2026-12-20':[2,4] },
      posts: [
        ['2026-12-18 11:26','Bienvenue Eiko Potthast',7,1,0],
        ['2026-12-16 15:05','Continuer la série, avec vous : billetterie Cholet',6,0,0],
        ['2026-12-19 17:52','Rising star : le prospect à suivre ce soir',5,0,0],
        ['2026-12-19 19:32','En grande forme à la mi-temps',4,0,1],
        ['2026-12-19 18:27','Le BCM s’engage pour le Secours populaire',4,0,0]
      ].map(([date,title,likes,comments,shares],i) => ({id:'x'+i,date,format:'Post',title,likes,comments,shares,url:'https://x.com/BCMBasket'}))
    }
  }
};

/* Zoom hors semaine : contenus où Lou-Ana Decayeux prend la parole, relevés le 22/12/2026.
   Jamais comptés dans les totaux du 14 au 20 décembre. shares = republications + envois, comme pour la semaine. */
window.BCM.zoom = [
  { id: 'Dgps7qdxjFJ', net: 'instagram', format: 'Reel', date: '2026-12-07', length: '1 min 30',
    title: 'Dans les coulisses de Handirect du Stade',
    text: 'Lou-Ana ouvre le reel et présente l’événement organisé par la Ville de Dunkerque, avec Louka Letailleur et LJ Thorpe.',
    metrics: [['Likes', 266], ['Commentaires', 0], ['Partages', 39]],
    comments: 'Aucun commentaire sur Instagram au 22/12.',
    more: 'Même vidéo sur Facebook : 2 500 vues et 36 réactions, aucun commentaire visible sans connexion.',
    url: 'https://www.instagram.com/p/Dgps7qdxjFJ/' },
  { id: 'fb-citoyen', net: 'facebook', format: 'Vidéo', date: '2026-10-21', length: '1 min 53',
    title: 'BCM Citoyen : notre engagement va bien au-delà du parquet',
    text: 'Lou-Ana est le fil rouge de la vidéo : elle présente le programme RSE du club et ses quatre piliers, aux côtés de Jean-Christophe Prat et de Sandrine Bodiot (AÉSIO mutuelle).',
    metrics: [['Vues', 2600], ['Réactions', 26], ['Commentaires', null]],
    comments: 'Aucun commentaire visible sans connexion au 22/12.',
    more: '',
    url: 'https://www.facebook.com/BCMbasket/videos/1419275303711204/' }
];
