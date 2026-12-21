// Textes pédagogiques (modifiables par le formateur)
// Réducteur SEW-Eurodrive X3KS230 : 3 trains (1 couple conique + 2 trains cylindriques hélicoïdaux), arbre de sortie plein.

// Nombre de dents retenu pour la simulation (rapport total 20,08 comme sur la plaque).
export const DENTS = { z1: 13, z2: 33, z3: 17, z4: 46, z5: 26, z6: 76 };

export const PIECES = [
  { n: 1, id: 'moteur', court: 'Moteur', nom: 'Moteur électrique asynchrone', mat: '4 pôles – 1500 tr/min (≈ 1490 en charge)', role: 'Fournit la puissance (472 kW nominal côté réducteur). Il est relié à l\'arbre d\'entrée par l\'accouplement.' },
  { n: 2, id: 'accEntree', court: 'Acc. entrée', nom: 'Accouplement d\'entrée', mat: 'Acier / fonte, éléments élastiques', role: 'Transmet le couple du moteur à l\'arbre rapide et accepte un léger défaut d\'alignement.' },
  { n: 3, id: 'ventilateur', court: 'Ventilateur', nom: 'Ventilateur et capot', mat: 'Hélice sur l\'arbre d\'entrée, capot en tôle', role: 'Hélice calée sur l\'arbre d\'entrée, côté accouplement : elle tourne à la vitesse du moteur et souffle l\'air, guidé par le capot, le long des ailettes du carter pour évacuer la chaleur. Arbre arrêté = plus de refroidissement forcé.' },
  { n: 4, id: 'arbre1', court: 'Arbre d\'entrée', nom: 'Arbre d\'entrée (rapide) + pignon conique', mat: 'Acier 18CrNiMo7-6 cémenté-trempé, denture rectifiée', role: 'Tourne à ≈ 1500 tr/min (plaque : n1 = 1500). Le pignon conique (z = 13) attaque la roue conique : c\'est le renvoi d\'angle à 90°.' },
  { n: 5, id: 'arbre2', court: 'Arbre 2', nom: 'Arbre intermédiaire 1 : roue conique + pignon hélicoïdal', mat: 'Acier cémenté-trempé', role: 'Roue conique z = 33 (1er train) et pignon z = 17 (2e train). Vitesse ≈ 590 tr/min.' },
  { n: 6, id: 'arbre3', court: 'Arbre 3', nom: 'Arbre intermédiaire 2 : roue + pignon hélicoïdaux', mat: 'Acier cémenté-trempé', role: 'Roue z = 46 (2e train) et pignon z = 26 (3e train). Vitesse ≈ 218 tr/min.' },
  { n: 7, id: 'arbre4', court: 'Arbre sortie', nom: 'Arbre de sortie plein + grande roue', mat: 'Acier forgé, roue z = 76 frettée et clavetée', role: 'Tourne lentement (≈ 75 tr/min) avec un très grand couple (MK2 = 58 100 N·m). « S » dans X3KS = arbre de sortie plein.' },
  { n: 8, id: 'roulements', court: 'Roulements', nom: 'Roulements', mat: 'Roulements à rouleaux coniques et à rouleaux cylindriques', role: 'Portent chaque arbre et reprennent les efforts radiaux et axiaux (poussée des dentures hélicoïdales et conique).' },
  { n: 9, id: 'carterInf', court: 'Carter inf.', nom: 'Carter inférieur (bac à huile)', mat: 'Fonte grise EN-GJL, ailettes de refroidissement', role: 'Contient le bain d\'huile et porte les pattes de fixation. Le plan de joint passe par l\'axe des arbres.' },
  { n: 10, id: 'carterSup', court: 'Carter sup.', nom: 'Carter supérieur (couvercle)', mat: 'Fonte grise, ailettes, anneaux de levage', role: 'Ferme le réducteur, reçoit la trappe de visite et le reniflard. Démontable pour inspecter les dentures.' },
  { n: 11, id: 'couvercles', court: 'Couvercles', nom: 'Couvercles de paliers et joints', mat: 'Fonte, joints à lèvres / labyrinthes', role: 'Ferment les logements des roulements et assurent l\'étanchéité autour des arbres.' },
  { n: 12, id: 'visite', court: 'Trappe', nom: 'Trappe de visite et reniflard', mat: 'Tôle boulonnée, reniflard à filtre', role: 'La trappe permet de contrôler les dentures sans tout démonter ; le reniflard laisse respirer le carter (dilatation de l\'air).' },
  { n: 13, id: 'niveau', court: 'Niveau', nom: 'Voyant de niveau d\'huile', mat: 'Verre / tube transparent', role: 'Contrôle du niveau, réducteur À L\'ARRÊT et huile reposée.' },
  { n: 14, id: 'vidange', court: 'Vidange', nom: 'Bouchon / robinet de vidange', mat: 'Acier', role: 'Point bas pour vidanger l\'huile, de préférence chaude.' },
  { n: 15, id: 'huile', court: 'Huile', nom: 'Bain d\'huile (barbotage)', mat: 'CLP HC 320 synthétique (PAO), ≈ 229 L (plaque)', role: 'Les roues plongent dans l\'huile et la projettent partout : lubrification des dentures et des roulements, et évacuation de la chaleur.' },
  { n: 16, id: 'accSortie', court: 'Acc. sortie', nom: 'Accouplement de sortie (vers la machine)', mat: 'Acier forgé', role: 'Transmet le grand couple de sortie à la machine entraînée (tambour, broyeur…).' },
  { n: 17, id: 'plaque', court: 'Plaque', nom: 'Plaque signalétique SEW-Eurodrive', mat: 'Inox riveté', role: 'Donne le type, le rapport, les puissances, couples, vitesses, l\'huile et la position de montage. Voir l\'onglet « Plaque ».' }
];

export const PLAQUE = [
  ['Type', 'X3KS230/HT…', 'X = série industrielle SEW · 3 = trois trains · K = renvoi d\'angle à couple conique (Kegel) · S = arbre de sortie plein · 230 = taille · la suite : exécution et options (voir la notice).'],
  ['Nr.', '01.8752861001.0001.26', 'Numéro de série (aussi sur l\'étiquette QR « Digital Services ») : à donner à SEW pour toute pièce ou documentation. Le « .26 » final correspond à 2026.'],
  ['i', '20,08', 'Rapport de réduction total : n2 = n1 / i = 1500 / 20,08 ≈ 75 tr/min.'],
  ['PK1 [kW]', '472,0000', 'Puissance d\'entrée de l\'application (colonne « Min » ; les autres colonnes, dans le reflet de la photo, donnent d\'autres points de fonctionnement).'],
  ['MK2 [N·m]', '58 100', 'Couple de sortie : 9550 × 472 / 1500 × 20,08 × η ≈ 58 100 N·m → rendement η ≈ 96,3 %.'],
  ['n1 [tr/min]', '1500', 'Vitesse d\'entrée (moteur 4 pôles).'],
  ['n2 [tr/min]', '75', 'Vitesse de l\'arbre de sortie.'],
  ['Fs', '2,03', 'Facteur de service : le réducteur est dimensionné pour 2,03 fois la puissance demandée (≈ 958 kW de capacité mécanique).'],
  ['PM [kW]', '520,00', 'Puissance indiquée par SEW pour le réducteur (valeur de référence ; voir la notice pour sa définition exacte).'],
  ['Ta [°C]', '0…35', 'Plage de température ambiante prévue.'],
  ['IM', 'M1 F1', 'Position de montage (horizontale, pattes) : elle fixe le niveau d\'huile et l\'emplacement du voyant et des bouchons.'],
  ['Huile', 'CLP HC 320 synthétique ~229 l', 'CLP = huile d\'engrenages avec additifs extrême-pression · HC = synthétique (hydrocarbure, PAO) · 320 = viscosité ISO VG 320 · environ 229 litres. Ne pas mélanger avec une huile minérale.'],
  ['Poids', '3 417,391 kg', 'Masse du réducteur : levage uniquement par les anneaux prévus, palan et élingues adaptés (> 3,5 t).'],
  ['Année', '2026', 'Année de fabrication. « Made in Germany », usine SEW de Bruchsal.'],
  ['Réf.', '1743 895 0FR', 'Référence de la plaque (version française).']
];

export const COURS_HTML = `
<h3>Rôle du réducteur</h3>
<p>Le moteur tourne vite (1500 tr/min) avec un couple faible. La machine a besoin d'une vitesse lente (75 tr/min) avec un très grand couple. Le réducteur <b>divise la vitesse</b> et <b>multiplie le couple</b> par le même rapport (aux pertes près).</p>
<h3>Les trois trains du X3KS230</h3>
<ol>
<li><b>1er train : couple conique</b> pignon z = 13 / roue z = 33, i₁ = 2,54. Il fait tourner le mouvement de 90° (renvoi d'angle).</li>
<li><b>2e train : engrenage cylindrique hélicoïdal</b> z = 17 / 46, i₂ = 2,71.</li>
<li><b>3e train : engrenage cylindrique hélicoïdal</b> z = 26 / 76, i₃ = 2,92.</li>
</ol>
<p>Rapport total : <b>i = i₁ × i₂ × i₃ = 2,54 × 2,71 × 2,92 ≈ 20,08</b>. (Nombres de dents choisis pour la formation ; seuls le rapport total et les vitesses viennent de la plaque.)</p>
<h3>Calculs à savoir faire</h3>
<ul>
<li>Vitesse de sortie : <b>n₂ = n₁ / i</b> = 1500 / 20,08 = 74,7 ≈ 75 tr/min.</li>
<li>Couple d'entrée : <b>C₁ = 9550 × P / n₁</b> = 9550 × 472 / 1500 = 3 005 N·m.</li>
<li>Couple de sortie : <b>C₂ = C₁ × i × η</b> = 3 005 × 20,08 × 0,963 ≈ 58 100 N·m (valeur MK2 de la plaque).</li>
<li>Pertes : P × (1 − η) ≈ 472 × 0,037 ≈ 17,5 kW transformés en chaleur dans l'huile.</li>
</ul>
<h3>Sens de rotation</h3>
<p>Chaque engrenage extérieur <b>inverse</b> le sens. Le couple conique change l'axe de 90°. Inverser deux phases du moteur inverse tout. Si un <b>antidévireur</b> est monté, il ne faut jamais faire tourner le moteur dans le sens interdit.</p>
<h3>Lubrification</h3>
<p>Lubrification par <b>barbotage</b> : les roues plongent dans le bain d'huile et l'éclaboussent sur les dentures et les roulements. Le niveau se contrôle <b>à l'arrêt</b>, réducteur horizontal, au voyant. Huile prescrite (plaque) : CLP HC 320 synthétique, ≈ 229 L. Repères MIN / MAX sur le voyant. (CLP = additifs extrême-pression, HC = synthétique, 320 = viscosité ISO VG 320).</p>
<h3>Le voyant d'huile</h3>
<p>Sur la face du réducteur, un <b>voyant à tube</b> montre le niveau du bain. Contrôle : réducteur <b>à l'arrêt</b> depuis quelques minutes (huile reposée, sinon le barbotage fausse la lecture). Le niveau doit être au repère <b>MAX</b> ; sous le <b>MIN</b>, compléter avec la même huile avant de redémarrer. Trop d'huile = barbotage excessif, échauffement et fuites. Le voyant se nettoie ; un tube opaque ou fissuré se remplace.</p>
<h3>Refroidissement</h3>
<p>Le <b>ventilateur</b> est calé <b>sur l'arbre d'entrée</b>, entre l'accouplement et le carter. Il tourne à 1500 tr/min avec le moteur ; son <b>capot</b> guide l'air le long des ailettes (dans l'appli : traits bleu clair quand il tourne). Capot cabossé, hélice cassée ou grille bouchée = refroidissement perdu.</p>
<p>La chaleur des pertes (≈ 17,5 kW à pleine charge) passe de l'huile au carter puis à l'air. Le <b>ventilateur</b> souffle sur les <b>ailettes</b> : elles doivent rester propres (la poussière de bauxite isole et fait chauffer).</p>
<h3>Entretien courant</h3>
<ul>
<li>Chaque poste : bruit, vibration, température du carter (normal &lt; 80–90 °C), fuites, niveau d'huile.</li>
<li>Régulièrement : nettoyer les ailettes et le capot du ventilateur, contrôler le reniflard, serrage des pattes.</li>
<li>Vidange selon la notice SEW (huile synthétique : souvent toutes les 10 000 à 20 000 h environ selon la température) et analyse d'huile.</li>
<li>Toujours <b>consigner</b> le moteur avant d'ouvrir une trappe ou un couvercle.</li>
</ul>`;

export const PANNES_HTML = `
<table>
<tr><th>Symptôme</th><th>Causes possibles</th><th>Que faire</th></tr>
<tr><td>Carter trop chaud (&gt; 90 °C)</td><td>Ailettes encrassées, ventilateur cassé, niveau trop haut ou trop bas, surcharge, huile usée</td><td>Nettoyer, vérifier le ventilateur, corriger le niveau, contrôler l'intensité moteur, analyser/vidanger l'huile</td></tr>
<tr><td>Bruit régulier (sifflement, grondement)</td><td>Usure ou piqûres des dentures, roulement abîmé, jeu incorrect</td><td>Mesure vibratoire, inspection par la trappe de visite, analyse d'huile (particules)</td></tr>
<tr><td>Cognement périodique</td><td>Dent cassée ou écaillée, corps étranger</td><td>Arrêter, consigner, inspecter les dentures</td></tr>
<tr><td>Vibration élevée</td><td>Désalignement moteur/réducteur ou machine, pattes desserrées, accouplement usé, roulement</td><td>Contrôler le serrage, réaligner (laser), changer les éléments élastiques</td></tr>
<tr><td>Fuite d'huile à un arbre</td><td>Joint à lèvres usé, arbre rayé, reniflard bouché (surpression), niveau trop haut</td><td>Nettoyer le reniflard, changer le joint (bague d'usure si arbre marqué)</td></tr>
<tr><td>Fuite au plan de joint / couvercle</td><td>Pâte d'étanchéité vieillie, vis desserrées</td><td>Resserrer au couple, refaire l'étanchéité</td></tr>
<tr><td>Huile mousseuse ou laiteuse</td><td>Eau dans l'huile, mélange d'huiles incompatibles (synthétique PG ≠ minérale)</td><td>Vidanger, rincer, ne jamais mélanger les huiles</td></tr>
<tr><td>Particules métalliques sur le bouchon magnétique</td><td>Début d'usure dentures ou roulements</td><td>Analyse d'huile, surveillance vibratoire rapprochée</td></tr>
</table>`;

export const QUIZ = [
  { q: 'Que signifie la lettre K dans X3KS230 ?', r: ['Renvoi d\'angle à couple conique', 'Réducteur à vis sans fin', 'Réducteur à arbre creux'], b: 0, e: 'K = Kegel (conique) : le 1er train est un couple conique qui tourne le mouvement de 90°.' },
  { q: 'Combien de trains d\'engrenages a ce réducteur ?', r: ['2', '3', '4'], b: 1, e: 'Le chiffre 3 : un train conique + deux trains cylindriques.' },
  { q: 'n1 = 1500 tr/min et i = 20,08. Vitesse de sortie ?', r: ['≈ 30 100 tr/min', '≈ 75 tr/min', '≈ 150 tr/min'], b: 1, e: 'n2 = n1 / i = 1500 / 20,08 ≈ 75 tr/min (plaque : n2 = 75).' },
  { q: 'Le couple de sortie est-il plus grand ou plus petit que le couple d\'entrée ?', r: ['Plus petit', 'Égal', 'Environ 19 fois plus grand'], b: 2, e: 'C2 = C1 × i × η = C1 × 20,08 × 0,96 ≈ 19,3 × C1.' },
  { q: 'Que veut dire Fs = 2,03 ?', r: ['Le réducteur peut transmettre 2,03 fois la puissance demandée', 'Le rendement est de 3 %', 'Il faut 2,03 L d\'huile'], b: 0, e: 'Le facteur de service est une marge de capacité pour les chocs et les heures de marche.' },
  { q: 'Quand contrôle-t-on le niveau d\'huile ?', r: ['En marche, à pleine charge', 'À l\'arrêt, huile reposée, au voyant', 'Jamais, c\'est étanche'], b: 1, e: 'En marche, l\'huile est projetée partout : le niveau lu serait faux.' },
  { q: 'Où est monté le ventilateur de ce réducteur ?', r: ['Sur l\'arbre de sortie', 'Sur l\'arbre d\'entrée, sous un capot, côté accouplement', 'Sur le moteur seulement'], b: 1, e: 'Il est calé sur l\'arbre rapide (1500 tr/min) : c\'est là qu\'il souffle le plus d\'air sur les ailettes.' },
  { q: 'Pour sortir l\'arbre 3 (roue z = 46), que faut-il avoir déposé juste avant ?', r: ['Le moteur seulement', 'La plaque signalétique', 'Le carter supérieur et l\'arbre de sortie'], b: 2, e: 'La grande roue de l\'arbre de sortie engrène avec le pignon de l\'arbre 3 : on sort l\'arbre 4, puis le 3, puis le 2.' },
  { q: 'Quelle huile et quelle quantité pour ce réducteur ?', r: ['Huile moteur 15W40, 50 L', 'CLP HC 320 synthétique, ≈ 229 L', 'Graisse EP2, 10 kg'], b: 1, e: 'C\'est écrit sur la plaque : CLP HC 320 Huile synthétique ~229 l.' },
  { q: 'Démontage : quelle est la première opération ?', r: ['Lever le carter supérieur', 'Consigner le moteur puis vidanger', 'Sortir l\'arbre de sortie'], b: 1, e: 'Toujours consigner d\'abord, puis vidanger, désaccoupler, ouvrir.' },
  { q: 'Pourquoi le carter a-t-il des ailettes ?', r: ['Pour le décor', 'Pour augmenter la surface d\'échange et refroidir', 'Pour le rendre plus léger'], b: 1, e: 'Les ailettes et le ventilateur évacuent la chaleur des pertes (≈ 3,7 %).' },
  { q: 'Deux roues cylindriques extérieures qui engrènent tournent…', r: ['dans le même sens', 'en sens inverse', 'cela dépend de l\'huile'], b: 1, e: 'Chaque engrenage extérieur inverse le sens de rotation.' },
  { q: 'Le reniflard est bouché. Conséquence probable ?', r: ['Surpression et fuites aux joints', 'Le rapport change', 'Le moteur tourne plus vite'], b: 0, e: 'L\'air chaud ne peut plus sortir : la pression pousse l\'huile à travers les joints.' },
  { q: 'Peut-on compléter une huile synthétique avec n\'importe quelle huile minérale ?', r: ['Oui', 'Non, il faut la même huile (ou une huile compatible validée)', 'Oui si elle est plus épaisse'], b: 1, e: 'Certaines huiles synthétiques (PG) sont incompatibles avec les minérales : mousse, dépôts, joints abîmés.' }
];

// Démontage / remontage pas à pas. dem = pièces sorties à cette étape (état complet), huile = niveau (1 = plein, 0 = vide).
const ACC = ['moteur', 'accEntree', 'accSortie'];
const OUV = [...ACC, 'vidange', 'visite', 'couvercles', 'carterSup'];
export const DEMONTAGE = [
  { t: 'Réducteur en service', vue: 'transparent', dem: [], huile: 1, d: 'Réducteur assemblé, plein d\'huile CLP HC 320 (≈ 229 L). Avant toute intervention : arrêter la machine et préparer le matériel (bac de 300 L, palan ≥ 5 t pour les pièces lourdes, élingues, chiffons, joints neufs).' },
  { t: 'Consigner', vue: 'normale', dem: [], huile: 1, d: 'Consignation : ouvrir et cadenasser le sectionneur du moteur (472 kW), poser l\'étiquette, vérifier l\'absence de tension et faire un essai de démarrage qui doit échouer. Bloquer la machine entraînée (charge qui pourrait faire tourner l\'arbre de sortie).' },
  { t: 'Vidanger l\'huile', vue: 'transparent', cam: 'vidange', dem: ['vidange'], huile: 0, d: 'Huile encore tiède (≈ 40 °C, plus fluide) : dévisser le bouchon de vidange au point bas, recueillir ≈ 229 L dans le bac. Garder un échantillon pour l\'analyse (eau, particules d\'usure). Huile usagée = déchet dangereux : filière de récupération.' },
  { t: 'Désaccoupler', vue: 'eclatee', dem: [...ACC, 'vidange'], huile: 0, d: 'Repérer la position des accouplements, déposer les éléments élastiques, débrancher les câbles du moteur (consigné), reculer le moteur sur son socle et dégager l\'accouplement de sortie (machine). Noter les cales sous les pattes pour le réalignement.' },
  { t: 'Trappe de visite et reniflard', vue: 'normale', dem: [...ACC, 'vidange', 'visite'], huile: 0, d: 'Dévisser les 12 vis de la trappe, déposer la trappe et le reniflard. On peut déjà contrôler les dentures sans tout ouvrir (marques de portée, piqûres).' },
  { t: 'Couvercles de paliers', vue: 'eclatee', dem: [...ACC, 'vidange', 'visite', 'couvercles'], huile: 0, d: 'Déposer les couvercles des deux faces (vis en croix). Garder les cales de réglage avec leur couvercle : elles règlent le jeu axial des roulements coniques. Remplacer les joints à lèvres au remontage.' },
  { t: 'Carter supérieur', vue: 'eclatee', dem: OUV, huile: 0, d: 'Dévisser les vis du plan de joint, décoller avec les vis d\'extraction (jamais au burin : on abîme le plan de joint), lever le carter supérieur au palan par ses anneaux de levage, bien horizontal.' },
  { t: 'Arbre de sortie', vue: 'eclatee', dem: [...OUV, 'arbre4'], huile: 0, d: 'Élinguer l\'arbre de sortie avec sa grande roue (z = 76), la pièce la plus lourde : protéger les dentures avec des élingues textiles. Le poser sur des cales en bois, jamais sur la denture.' },
  { t: 'Arbre intermédiaire 2', vue: 'eclatee', dem: [...OUV, 'arbre4', 'arbre3'], huile: 0, d: 'Sortir l\'arbre 3 (roue z = 46 + pignon z = 26) avec ses roulements.' },
  { t: 'Arbre intermédiaire 1 (roue conique)', vue: 'eclatee', dem: [...OUV, 'arbre4', 'arbre3', 'arbre2'], huile: 0, d: 'Sortir l\'arbre 2 avec la roue conique (z = 33). Repérer la position de la roue conique : son réglage avec le pignon détermine la portée du couple conique.' },
  { t: 'Arbre d\'entrée (pignon conique)', vue: 'eclatee', dem: [...OUV, 'arbre4', 'arbre3', 'arbre2', 'ventilateur', 'arbre1'], huile: 0, d: 'Déposer le ventilateur puis extraire l\'arbre d\'entrée avec son pignon conique (z = 13) et sa cartouche de roulements. Le réducteur est entièrement démonté.' },
  { t: 'Contrôles', vue: 'eclatee', dem: [...OUV, 'arbre4', 'arbre3', 'arbre2', 'ventilateur', 'arbre1'], huile: 0, d: 'Nettoyer le carter (aucun chiffon pelucheux), contrôler : dentures (usure, piqûres, écaillage), roulements (jeu, bruit, traces), portées d\'arbres, joints, aimant de vidange. Remplacer tout roulement douteux et tous les joints.' },
  { t: 'Remonter les arbres', vue: 'eclatee', dem: OUV, huile: 0, d: 'Ordre inverse : arbre d\'entrée, arbre 2, arbre 3, arbre de sortie. Huiler les roulements. Régler la portée du couple conique (bleu de Prusse) et le jeu de denture au comparateur selon la notice SEW.' },
  { t: 'Refermer le carter', vue: 'normale', dem: ACC, huile: 0, d: 'Pâte d\'étanchéité fine sur le plan de joint propre et sec, reposer le carter supérieur (pions de centrage), serrer en croix au couple de la notice. Couvercles avec leurs cales et joints neufs, trappe, reniflard propre. Revisser le bouchon de vidange avec un joint neuf.' },
  { t: 'Faire le plein', vue: 'transparent', cam: 'vidange', dem: ACC, huile: 1, d: 'Remplir avec l\'huile prescrite sur la plaque : CLP HC 320 synthétique, ≈ 229 L, filtrée. Contrôler au voyant, réducteur à l\'arrêt : le niveau doit être au repère. Ne jamais mélanger avec une huile minérale.' },
  { t: 'Réaccoupler, déconsigner, essai', vue: 'normale', dem: [], huile: 1, d: 'Réaligner moteur – réducteur – machine (comparateur ou laser), remonter les accouplements, déconsigner. Essai à vide puis en charge : bruit, vibrations, fuites, température (surveiller les premières heures). Réducteur remis en service.' }
];
