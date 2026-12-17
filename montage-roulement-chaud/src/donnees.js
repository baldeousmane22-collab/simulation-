// Textes pédagogiques : étapes (narration), pièces, cours, erreurs, quiz.
export const ETAPES = [
  { t: 'Présentation', d: 9,
    dit: "Nous allons monter à chaud un roulement rigide à billes {6216|six-deux-seize} sur un arbre. La bague intérieure est montée serrée sur l'arbre. On va donc la chauffer pour qu'elle se dilate, puis l'enfiler sans forcer.",
    pq: "Un serrage de quelques centièmes ne se monte pas à froid sur un gros roulement : il faudrait une presse, et l'effort passerait par les billes. La chaleur supprime cet effort." },
  { t: "Contrôle de l'arbre", d: 10,
    dit: "D'abord, on contrôle la portée de l'arbre au micromètre. On lit quatre-vingts millimètres et vingt et un microns : c'est bien dans la tolérance m6. L'épaulement doit être propre, net, sans bavure.",
    pq: "Ø80 m6 = 80,011 à 80,030 mm. Une portée hors tolérance donne un roulement trop serré (jeu interne supprimé) ou trop libre (la bague tourne sur l'arbre et l'use)." },
  { t: 'Contrôle du roulement', d: 10,
    dit: "On vérifie la référence gravée : {6216 C3|six-deux-seize, C3}. Son alésage mesure soixante-dix-neuf millimètres et neuf cent quatre-vingt-douze microns. Le serrage sera d'environ trois centièmes de millimètre. On ne lave pas un roulement neuf : son produit anticorrosion est compatible avec la graisse.",
    pq: "Serrage = Ø arbre − Ø alésage = 80,021 − 79,992 = 0,029 mm. C3 = jeu interne plus grand que la normale, prévu pour absorber ce serrage et la chaleur de fonctionnement." },
  { t: 'Préparation de la portée', d: 9,
    dit: "On nettoie la portée et l'épaulement, puis on passe une fine couche d'huile au pinceau. Le roulement glissera mieux, et on évite la corrosion de contact.",
    pq: "Une poussière ou une bavure sur la portée suffit à bloquer le roulement à mi-course pendant l'enfilage." },
  { t: 'Mise en place sur le chauffeur', d: 12,
    dit: "On retire la barre de culasse du chauffeur à induction. On accroche le roulement, puis on repasse la barre dans son alésage. On colle la sonde magnétique sur la face de la bague intérieure.",
    pq: "La barre de culasse ferme le circuit magnétique : le roulement devient le « secondaire » d'un transformateur. La sonde mesure la bague qui doit se dilater : la bague intérieure." },
  { t: 'Réglage de la consigne', d: 10,
    dit: "On règle la consigne à cent dix degrés. Jamais plus de cent vingt degrés : au-delà, on abîme la graisse, la cage et la dureté de l'acier. Et surtout, pas de chalumeau, pas de flamme.",
    pq: "Règle pratique : chauffer à environ 80 à 90 °C au-dessus de la température ambiante. Ici 20 °C + 90 °C = 110 °C." },
  { t: 'Chauffage par induction', d: 16,
    dit: "Le chauffeur crée un champ magnétique alternatif dans la culasse. Des courants induits chauffent la bague intérieure, de l'intérieur. Regardez les couleurs : la bague intérieure passe du bleu au rouge, plus vite que la bague extérieure. L'alésage grossit d'environ neuf centièmes de millimètre.",
    pq: "Dilatation : Δd = α × d × ΔT = 0,0000125 × 80 × 90 ≈ 0,090 mm. Le serrage de 0,029 mm devient un jeu d'environ 0,06 mm : le roulement glissera librement. Durée réelle ≈ 3 à 4 minutes." },
  { t: 'Arrêt et démagnétisation', d: 9,
    dit: "La consigne est atteinte. L'appareil coupe la chauffe et démagnétise automatiquement le roulement, pour qu'il n'attire pas les particules métalliques.",
    pq: "Un roulement resté aimanté attire la limaille : elle passe dans les chemins de roulement et provoque une usure rapide." },
  { t: 'Retrait du roulement', d: 10,
    dit: "On enfile les gants anti-chaleur. On retire la sonde, puis la barre de culasse, et on saisit fermement le roulement à deux mains.",
    pq: "À 110 °C l'acier brûle la peau instantanément. Gants anti-chaleur propres, sans peluches, et lunettes de protection." },
  { t: "Enfilage sur l'arbre", d: 11,
    dit: "Vite, et sans s'arrêter : on présente le roulement bien d'équerre, face marquée vers l'extérieur, et on le pousse d'un seul mouvement jusqu'à l'épaulement. Il glisse librement grâce au jeu créé par la dilatation.",
    pq: "Si l'on s'arrête à mi-course, la bague refroidit au contact de l'arbre et se bloque. On n'a que quelques secondes : tout doit être prêt avant de sortir le roulement." },
  { t: "Maintien contre l'épaulement", d: 12,
    dit: "On maintient le roulement plaqué contre l'épaulement pendant qu'il refroidit. En se rétractant, il pourrait s'en écarter. Vers cinquante degrés, la bague intérieure serre l'arbre : elle ne bougera plus.",
    pq: "La bague se rétracte aussi en largeur : sans maintien, il reste un petit jeu entre la bague et l'épaulement, et le roulement n'est plus bien positionné." },
  { t: 'Refroidissement à l\'air', d: 12,
    dit: "On laisse refroidir à l'air libre, sans jamais arroser d'eau : le choc thermique pourrait créer des criques. Les couleurs repassent au bleu : le roulement est revenu à la température ambiante.",
    pq: "Durée réelle : 20 à 30 minutes environ. Toucher la bague du dos de la main (sans gant) seulement quand la caméra thermique ou un thermomètre indique moins de 40 °C." },
  { t: 'Rondelle frein et écrou', d: 13,
    dit: "On monte la rondelle frein, son ergot intérieur dans la rainure de l'arbre. Puis on visse l'écrou à encoches, et on le serre à la clé à ergot.",
    pq: "On serre l'écrou une fois le roulement froid : serré à chaud, il se desserrerait au refroidissement. Rondelle MB15 et écrou KM15 (M75 × 2)." },
  { t: 'Freinage de l\'écrou', d: 9,
    dit: "On rabat une languette de la rondelle frein dans l'encoche de l'écrou qui lui fait face. L'écrou ne peut plus se desserrer.",
    pq: "Si aucune encoche n'est en face d'une languette, on serre un peu plus l'écrou jusqu'à l'alignement. On ne le desserre jamais pour aligner." },
  { t: 'Contrôle final', d: 10,
    dit: "Dernier contrôle : on fait tourner la bague extérieure à la main. La rotation est libre, régulière, sans point dur ni bruit. Le montage est terminé.",
    pq: "Un point dur ou un bruit de grattement indique une impureté, une bague mal plaquée ou un roulement abîmé pendant le montage." }
];

export const PIECES = {
  arbre: ['Arbre Ø80 (42CrMo4)', "Reçoit la bague intérieure du roulement. Portée rectifiée Ø80 m6, épaulement Ø95, filetage M75 × 2 pour l'écrou."],
  bi: ['Bague intérieure', "Montée serrée sur l'arbre (elle tourne avec lui). C'est elle qu'on chauffe pour la dilater."],
  be: ['Bague extérieure', "Montée glissante dans le palier. Marquage « 6216 C3 » sur la face visible."],
  billes: ['Billes (10)', "Éléments roulants Ø18 mm en acier 100Cr6 trempé, poli miroir. On ne fait jamais passer l'effort de montage par les billes."],
  cage: ['Cage en tôle', "Maintient l'écartement des billes. Elle supporte mal la surchauffe (plus de 120 °C)."],
  chauffeur: ['Chauffeur à induction', "Transforme le roulement en secondaire de transformateur : les courants induits le chauffent sans flamme, de façon homogène, puis il le démagnétise."],
  barre: ['Barre de culasse', "Ferme le circuit magnétique en passant dans l'alésage du roulement. Amovible pour accrocher et retirer la pièce."],
  noyau: ['Noyau feuilleté', "Tôles magnétiques empilées qui conduisent le champ jusqu'à la barre de culasse."],
  sonde: ['Sonde de température magnétique', "Posée sur la bague intérieure, elle arrête la chauffe à la consigne (110 °C)."],
  ecran: ['Afficheur du chauffeur', "Température mesurée, consigne et état : prêt, chauffe, démagnétisation, fin."],
  rondelle: ['Rondelle frein MB15', "Son ergot intérieur entre dans la rainure de l'arbre ; une languette rabattue bloque l'écrou."],
  ecrou: ['Écrou à encoches KM15 (M75 × 2)', "Bloque axialement la bague intérieure contre l'épaulement."],
  cle: ['Clé à ergot (clé à crochet)', "Son ergot entre dans une encoche de l'écrou pour le serrer."],
  micro: ['Micromètre 75–100 mm', "Mesure le diamètre de la portée au micron : 80,021 mm."],
  ves: ['Vés de support', "Tiennent l'arbre à l'horizontale sans l'abîmer."],
  gants: ['Gants anti-chaleur', "Protection obligatoire pour manipuler un roulement à 110 °C."],
  pinceau: ['Pinceau à huile', "Dépose une fine couche d'huile sur la portée avant l'enfilage."],
  etabli: ['Établi', "Plan de travail propre : un roulement ne doit jamais être posé dans la poussière."]
};

export const COURS_HTML = `
<h3>Pourquoi monter à chaud ?</h3>
<p>La bague qui tourne avec la charge (ici la bague intérieure, qui tourne avec l'arbre) est montée <b>serrée</b>. Pour les roulements à partir d'environ Ø50–80 mm, l'effort de montage à froid devient trop grand : on <b>dilate</b> la bague en la chauffant, elle s'enfile alors sans effort.</p>
<h3>La dilatation</h3>
<p><b>Δd = α × d × ΔT</b> avec α ≈ 12,5 × 10⁻⁶ /°C pour l'acier de roulement.</p>
<p>Exemple : d = 80 mm, ΔT = 110 − 20 = 90 °C → Δd = 0,0000125 × 80 × 90 ≈ <b>0,090 mm</b>.</p>
<p>Serrage à vaincre : 0,029 mm. Il reste un <b>jeu d'environ 0,06 mm</b> : le roulement glisse.</p>
<h3>Les règles de température</h3>
<ul><li>Chauffer à environ <b>80 à 90 °C au-dessus de l'ambiante</b>.</li><li>Ne <b>jamais dépasser 120 °C</b> (125 °C pour certains roulements) : graisse, joints, cage et dureté de l'acier.</li><li>Roulements avec flasques ou joints graissés à vie : 80 °C maximum, sauf indication du fabricant.</li></ul>
<h3>Moyens de chauffage</h3>
<ul><li><b>Chauffeur à induction</b> (le meilleur) : rapide, propre, contrôlé par sonde, démagnétisation automatique.</li><li>Étuve ou four électrique à thermostat.</li><li>Plaque chauffante à thermostat (retourner le roulement).</li><li>Bain d'huile propre (méthode ancienne, à éviter).</li><li><b>Interdit</b> : chalumeau, flamme nue, poser le roulement directement sur une plaque non régulée.</li></ul>
<h3>Mode opératoire résumé</h3>
<ol><li>Contrôler arbre (micromètre) et roulement (référence, alésage).</li><li>Nettoyer et huiler légèrement la portée.</li><li>Chauffer à 110 °C (sonde sur la bague intérieure), démagnétiser.</li><li>Gants : enfiler d'un seul mouvement, face marquée vers l'extérieur.</li><li>Maintenir contre l'épaulement jusqu'au serrage.</li><li>Refroidir à l'air libre.</li><li>Rondelle frein + écrou, serrer à froid, rabattre une languette.</li><li>Contrôler la rotation à la main.</li></ol>
<h3>Sécurité</h3>
<ul><li>Gants anti-chaleur, lunettes.</li><li>Chauffeur à induction : éloigner les porteurs de stimulateur cardiaque ; retirer montre, bague, téléphone.</li><li>Ne jamais faire passer un effort par les billes (frapper sur la bague extérieure).</li></ul>`;

export const ERREURS = [
  ['Chauffer au chalumeau', 'Points chauds, acier détrempé (perte de dureté), roulement déformé', 'Chauffeur à induction ou étuve à thermostat'],
  ['Dépasser 120 °C', 'Graisse brûlée, cage et joints abîmés, dimensions modifiées', 'Consigne 110 °C avec sonde sur la bague intérieure'],
  ["S'arrêter pendant l'enfilage", 'Roulement bloqué à mi-course sur la portée', "Tout préparer avant, un seul mouvement rapide ; sinon extracteur, jamais de marteau"],
  ["Ne pas maintenir contre l'épaulement", "Jeu entre bague et épaulement après refroidissement", "Maintenir jusqu'au serrage, puis serrer l'écrou à froid"],
  ["Refroidir à l'eau", 'Choc thermique : criques, rouille', "Refroidissement lent à l'air libre"],
  ['Frapper sur la bague extérieure', 'Empreintes sur les chemins (brinelling), bruit, durée de vie réduite', "Effort uniquement sur la bague serrée, avec une douille"],
  ['Oublier la démagnétisation', 'Limaille attirée dans le roulement, usure rapide', 'Cycle de démagnétisation automatique du chauffeur'],
  ["Serrer l'écrou à chaud", "Écrou desserré après refroidissement", "Serrer (ou resserrer) l'écrou à froid"],
  ['Laver un roulement neuf', 'Perte de la protection, poussière introduite', 'Le sortir de son emballage au dernier moment, sans le laver']
];

export const QUIZ = [
  { q: 'Quelle bague chauffe-t-on pour un montage serré sur arbre ?', r: ['La bague extérieure', 'La bague intérieure', 'Les billes'], ok: 1, e: "C'est la bague intérieure qui est serrée sur l'arbre : on la dilate." },
  { q: 'Température maximale de chauffage d\'un roulement ouvert ?', r: ['80 °C', '120 °C', '250 °C'], ok: 1, e: '120 °C maximum (consigne courante 110 °C).' },
  { q: "Dilatation d'un alésage Ø80 chauffé de 90 °C (α = 12,5 × 10⁻⁶) ?", r: ['≈ 0,009 mm', '≈ 0,09 mm', '≈ 0,9 mm'], ok: 1, e: '0,0000125 × 80 × 90 = 0,090 mm.' },
  { q: 'Pourquoi le chauffeur démagnétise-t-il le roulement ?', r: ['Pour le refroidir', "Pour qu'il n'attire pas la limaille", 'Pour augmenter le serrage'], ok: 1, e: 'Un roulement aimanté attire les particules métalliques.' },
  { q: "Que faire pendant le refroidissement ?", r: ['Arroser à l\'eau', "Maintenir le roulement contre l'épaulement", "Serrer fort l'écrou tout de suite"], ok: 1, e: "Il se rétracte : on le maintient plaqué jusqu'au serrage." },
  { q: "Quand serre-t-on l'écrou à encoches ?", r: ['Roulement encore chaud', 'Roulement revenu à froid', "Avant de chauffer"], ok: 1, e: 'Serré à chaud, il se desserrerait au refroidissement.' },
  { q: 'Quel moyen de chauffage est interdit ?', r: ['Chauffeur à induction', 'Étuve à thermostat', 'Chalumeau'], ok: 2, e: 'La flamme crée des points chauds et détrempe l\'acier.' },
  { q: 'Que signifie C3 dans « 6216 C3 » ?', r: ['Cage en laiton', 'Jeu interne supérieur au normal', 'Roulement étanche'], ok: 1, e: 'C3 = jeu interne radial plus grand que la classe normale.' }
];
