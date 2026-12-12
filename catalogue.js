const films = [
 {
  "id": "278742",
  "title": "Dune : Deuxième partie",
  "year": 2024,
  "genre": "Science-fiction",
  "director": "Denis Villeneuve",
  "runtime": "2 h 46",
  "about": "Sur Arrakis, Paul Atréides rejoint Chani et les Fremen. Entre vengeance et fidélité, il doit choisir quel avenir donner à la planète.",
  "poster": "assets/278742.webp"
 },
 {
  "id": "255238",
  "title": "Parasite",
  "year": 2019,
  "genre": "Thriller",
  "director": "Bong Joon-ho",
  "runtime": "2 h 12",
  "about": "À Séoul, un cours particulier ouvre à la famille Kim les portes de la somptueuse maison des Park.",
  "poster": "assets/255238.webp"
 },
 {
  "id": "207825",
  "title": "The Grand Budapest Hotel",
  "year": 2014,
  "genre": "Comédie",
  "director": "Wes Anderson",
  "runtime": "1 h 40",
  "about": "Un concierge et son jeune protégé se retrouvent mêlés à la disparition d’un tableau dans un palace d’Europe centrale.",
  "poster": "assets/207825.webp"
 },
 {
  "id": "225953",
  "title": "Whiplash",
  "year": 2014,
  "genre": "Drame",
  "director": "Damien Chazelle",
  "runtime": "1 h 47",
  "about": "Un jeune batteur de jazz décroche une place dans l’orchestre d’un professeur aux méthodes brutales.",
  "poster": "assets/225953.webp"
 },
 {
  "id": "114782",
  "title": "Interstellar",
  "year": 2014,
  "genre": "Science-fiction",
  "director": "Christopher Nolan",
  "runtime": "2 h 49",
  "about": "Alors que la Terre devient inhabitable, un père pilote une mission spatiale qui pourrait offrir un avenir à ses enfants.",
  "poster": "assets/114782.webp"
 },
 {
  "id": "37485",
  "title": "Le Voyage de Chihiro",
  "year": 2001,
  "genre": "Animation",
  "director": "Hayao Miyazaki",
  "runtime": "2 h 05",
  "about": "Dans un établissement de bains fréquenté par les esprits, Chihiro cherche le moyen de délivrer ses parents.",
  "poster": "assets/37485.webp"
 },
 {
  "id": "229490",
  "title": "La La Land",
  "year": 2016,
  "genre": "Comédie musicale",
  "director": "Damien Chazelle",
  "runtime": "2 h 08",
  "about": "À Los Angeles, une actrice et un pianiste de jazz tentent de faire une place à leur histoire dans deux carrières naissantes.",
  "poster": "assets/229490.webp"
 },
 {
  "id": "265621",
  "title": "Portrait de la jeune fille en feu",
  "year": 2019,
  "genre": "Drame",
  "director": "Céline Sciamma",
  "runtime": "2 h 02",
  "about": "Une peintre observe en secret la jeune femme dont elle doit réaliser le portrait de mariage.",
  "poster": "assets/265621.webp"
 },
 {
  "id": "211012",
  "title": "The Batman",
  "year": 2022,
  "genre": "Thriller",
  "director": "Matt Reeves",
  "runtime": "2 h 56",
  "about": "À Gotham, une série de crimes conduit Batman à enquêter sur les liens qui unissent les puissants de la ville.",
  "poster": "assets/211012.webp"
 },
 {
  "id": "226509",
  "title": "Premier Contact",
  "year": 2016,
  "genre": "Science-fiction",
  "director": "Denis Villeneuve",
  "runtime": "1 h 56",
  "about": "Une linguiste est appelée à déchiffrer le langage des occupants de mystérieux vaisseaux.",
  "poster": "assets/226509.webp"
 },
 {
  "id": "314885",
  "title": "Perfect Days",
  "year": 2023,
  "genre": "Drame",
  "director": "Wim Wenders",
  "runtime": "2 h 04",
  "about": "Entre travail, cassettes et photographies des arbres, Hirayama compose son quotidien à Tokyo.",
  "poster": "assets/314885.webp"
 },
 {
  "id": "143692",
  "title": "Inception",
  "year": 2010,
  "genre": "Science-fiction",
  "director": "Christopher Nolan",
  "runtime": "2 h 28",
  "about": "Une équipe capable d’entrer dans les rêves accepte une mission délicate : implanter une idée.",
  "poster": "assets/143692.webp"
 },
 {
  "id": "27063",
  "title": "Le Fabuleux Destin d’Amélie Poulain",
  "year": 2001,
  "genre": "Comédie",
  "director": "Jean-Pierre Jeunet",
  "runtime": "2 h 02",
  "about": "À Montmartre, une serveuse imagine de petits stratagèmes pour changer la vie de ses voisins.",
  "poster": "assets/27063.webp"
 }
];
const releases = [
 {
  "id": "1000016814",
  "title": "Mon beau-père, ma belle-fille et moi",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Comédie",
  "director": "John Hamburg",
  "cast": [
   "Robert De Niro",
   "Ben Stiller",
   "Owen Wilson"
  ],
  "poster": "https://fr.web.img6.acsta.net/c_310_420/img/e7/b2/e7b2d3047feb71205387d7e2b34d02a2.jpg"
 },
 {
  "id": "312529",
  "title": "Billie, à la croisée des mondes",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Animation",
  "director": "Fawn Veerasunthorn, Jason Hand, Josie Trinidad",
  "cast": [
   "Chloé Jouannet",
   "Hailee Steinfeld",
   "Valérie Siclay"
  ],
  "poster": "https://fr.web.img3.acsta.net/c_310_420/img/e1/e2/e1e26762a29dabe9fec6d1bf189bb4fa.jpg"
 },
 {
  "id": "1000028064",
  "title": "Forty Love",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Drame",
  "director": "Pierre-Ange Carlotti",
  "cast": [
   "Paul Kircher",
   "Romeo Beckham",
   "Guillaume Canet"
  ],
  "poster": "https://fr.web.img6.acsta.net/c_310_420/img/11/a6/11a6a85afebfcb2a1afc709b8fb52794.jpg"
 },
 {
  "id": "1000027620",
  "title": "Un bon petit soldat",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Drame",
  "director": "Stéphane Brizé",
  "cast": [
   "Alba Rohrwacher",
   "Vincent Lindon",
   "Sharif Andoura"
  ],
  "poster": "https://fr.web.img3.acsta.net/c_310_420/img/e8/48/e848a27240bab4b74850de107f5fd010.jpg"
 },
 {
  "id": "1000014559",
  "title": "Paper Tiger",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Drame",
  "director": "James Gray",
  "cast": [
   "Adam Driver",
   "Scarlett Johansson",
   "Miles Teller"
  ],
  "poster": "https://fr.web.img4.acsta.net/c_310_420/img/1b/6d/1b6dc1a4bbc7a3ae72b48a29cff63b90.jpg"
 },
 {
  "id": "1000004190",
  "title": "Demain je tombe amoureux",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Comédie",
  "director": "Martin Provost",
  "cast": [
   "Fabrice Luchini",
   "Emmanuelle Devos",
   "Chiara Mastroianni"
  ],
  "poster": "https://fr.web.img3.acsta.net/c_310_420/img/38/58/3858f877d88532b0c1a8da62e26b8b2c.jpg"
 },
 {
  "id": "1000041096",
  "title": "Le Noël d'Ernest et Célestine",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Animation",
  "director": "Aurélie Raphaël",
  "cast": [],
  "poster": "https://fr.web.img3.acsta.net/c_310_420/img/bb/1e/bb1e2999f5a2305fa567bb78eb90bfdc.jpg"
 },
 {
  "id": "1000043822",
  "title": "Congo Boy",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Drame",
  "director": "Rafiki Fariala",
  "cast": [
   "Bradley Fiomona",
   "Dieufera Sana",
   "Hubert Ngbolo"
  ],
  "poster": "https://fr.web.img6.acsta.net/c_310_420/img/27/d1/27d1fc7fc7f29782118a7c970398c815.jpg"
 },
 {
  "id": "1000052290",
  "title": "Gruffalo, de père en fils",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Animation",
  "director": "Jakob Schuh, Max Lang, Johannes Weiland",
  "cast": [
   "Zabou Breitman"
  ],
  "poster": "https://fr.web.img5.acsta.net/c_310_420/img/84/76/8476e2ac768c5221cd67cda165f5e31e.jpg"
 },
 {
  "id": "1000037949",
  "title": "Le Sabre des gardiens",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Action",
  "director": "Yuen Woo-Ping",
  "cast": [
   "Jing Wu",
   "Nicholas Tse",
   "Yosh Yu"
  ],
  "poster": "https://fr.web.img2.acsta.net/c_310_420/img/00/5e/005e5ba856cd2e9a41de055e2274b76c.jpg"
 },
 {
  "id": "1000044062",
  "title": "Merci d'être venu",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Documentaire",
  "director": "Alain Cavalier",
  "cast": [],
  "poster": "https://fr.web.img2.acsta.net/c_310_420/img/7c/64/7c6421b192e7900a1fc602eab7f61260.jpg"
 },
 {
  "id": "1000012306",
  "title": "La libertad doble",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Drame",
  "director": "Lisandro Alonso",
  "cast": [
   "Misael Saavedra",
   "Catalina Saavedra"
  ],
  "poster": "https://fr.web.img4.acsta.net/c_310_420/img/94/3d/943dbe6e743568aa646d57789f2903d4.jpg"
 },
 {
  "id": "1000023042",
  "title": "3670",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Drame",
  "director": "Joon-ho Park",
  "cast": [
   "Youhyun Cho",
   "Hyeonmok Kim",
   "Dae-Hae Cho"
  ],
  "poster": "https://fr.web.img3.acsta.net/c_310_420/img/73/1d/731dd9b688c6d86b3d41dc04983f0df3.jpg"
 },
 {
  "id": "1000009924",
  "title": "Le dernier repas",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Drame",
  "director": "Maryse Legagneur",
  "cast": [
   "Gilbert Laumord",
   "Marie-Evelyne Lessard",
   "Fabrice Yvanoff Sénat"
  ],
  "poster": "https://fr.web.img3.acsta.net/c_310_420/img/a7/3d/a73da829281476a377bea2203781b8b7.jpg"
 },
 {
  "id": "1000054743",
  "title": "Fractures - mémoire et souvenir",
  "date": "2026-11-25",
  "year": 2026,
  "genre": "Divers",
  "director": "Jérôme Lévy, Eduardo Carretié, Raphaël Jouzeau",
  "cast": [],
  "poster": "https://fr.web.img6.acsta.net/c_310_420/img/13/c4/13c447cc4e0698eefd6c9169f12df1c8.jpg"
 },
 {
  "id": "1000044473",
  "title": "“Des K-soss” comme vous dites",
  "date": "2026-11-26",
  "year": 2026,
  "genre": "Documentaire",
  "director": "Bertrand Vinsu, Alexis Amiotte",
  "cast": [],
  "poster": "https://fr.web.img6.acsta.net/c_310_420/img/1d/c7/1dc74ffeca1011416012fec15889d9f7.jpg"
 },
 {
  "id": "1000044518",
  "title": "Yeh Prem Mol Liya",
  "date": "2026-11-27",
  "year": 2026,
  "genre": "Comédie",
  "director": "Sooraj R. Barjatya",
  "cast": [
   "Ayushmann Khurrana",
   "Sharvari Wagh",
   "Anupam Kher"
  ],
  "poster": "https://fr.web.img6.acsta.net/c_310_420/img/80/f8/80f8396000cc3f98bed5faf6146128d7.jpg"
 },
 {
  "id": "1000047833",
  "title": "Sathyavin Savithri",
  "date": "2026-11-27",
  "year": 2026,
  "genre": "Drame",
  "director": "",
  "cast": [
   "Mysskin",
   "Keerthy Suresh",
   "Maala Parvathi"
  ],
  "poster": "https://fr.web.img5.acsta.net/c_310_420/img/4d/dc/4ddce4639bfc040e6d83c22ecc6e4614.jpg"
 },
 {
  "id": "1000027246",
  "title": "Gunmaaster G9",
  "date": "2026-11-27",
  "year": 2026,
  "genre": "Action",
  "director": "",
  "cast": [],
  "poster": "https://fr.web.img4.acsta.net/c_310_420/img/f4/fd/f4fda76362f37fc2434673cab375199f.jpg"
 },
 {
  "id": "1000042502",
  "title": "Concert de Noël 2026 d'André Rieu : Let it snow !",
  "date": "2026-12-01",
  "year": 2026,
  "genre": "Concert",
  "director": "André Rieu",
  "cast": [
   "André Rieu"
  ],
  "poster": "https://fr.web.img3.acsta.net/c_310_420/img/30/99/3099ee5545009bf79121798718ef9f86.jpg"
 },
 {
  "id": "1000022517",
  "title": "Casse-Noisette (The Royal Ballet)",
  "date": "2026-12-01",
  "year": 2026,
  "genre": "Opéra",
  "director": "Peter Wright",
  "cast": [
   "Mayara Magri",
   "Reece Clarke"
  ],
  "poster": "https://fr.web.img2.acsta.net/c_310_420/img/4d/e3/4de39ed9a1c2c15219681e7d3f05de64.jpg"
 },
 {
  "id": "313265",
  "title": "Astérix - Le Royaume de Nubie",
  "date": "2026-12-02",
  "year": 2026,
  "genre": "Animation",
  "director": "Alexandre Heboyan",
  "cast": [
   "Christian Clavier",
   "François-Xavier Demaison",
   "Bernard Alane"
  ],
  "poster": "https://fr.web.img3.acsta.net/c_310_420/img/5d/82/5d822abd6caebdff0b065a16e93b7f76.jpg"
 },
 {
  "id": "1000031164",
  "title": "Fatherland",
  "date": "2026-12-02",
  "year": 2026,
  "genre": "Drame",
  "director": "Pawel Pawlikowski",
  "cast": [
   "Hanns Zischler",
   "Sandra Hüller",
   "August Diehl"
  ],
  "poster": "https://fr.web.img2.acsta.net/c_310_420/img/7f/46/7f464f4f65963547a0178df4eb1ea0f1.jpg"
 },
 {
  "id": "302095",
  "title": "Du fioul dans les artères",
  "date": "2026-12-02",
  "year": 2026,
  "genre": "Drame",
  "director": "Pierre Le Gall",
  "cast": [
   "Alexis Manenti",
   "Julian Swiezewski",
   "Armindo Alves"
  ],
  "poster": "https://fr.web.img5.acsta.net/c_310_420/img/0e/76/0e7668d9363d3f802f54dc5dd2e92ae3.jpg"
 },
 {
  "id": "1000018371",
  "title": "Changer l'eau des fleurs",
  "date": "2026-12-09",
  "year": 2026,
  "genre": "Drame",
  "director": "Jean-Pierre Jeunet",
  "cast": [
   "Leïla Bekhti",
   "Matthias Schoenaerts",
   "Melvil Poupaud"
  ],
  "poster": "https://fr.web.img5.acsta.net/c_310_420/img/03/32/0332a2d334cbea8daf1ef07ddbe68a6f.jpg"
 },
 {
  "id": "269068",
  "title": "Avengers: Doomsday",
  "date": "2026-12-16",
  "year": 2026,
  "genre": "Action",
  "director": "Joe Russo, Anthony Russo",
  "cast": [
   "Robert Downey Jr.",
   "Chris Evans",
   "Chris Hemsworth"
  ],
  "poster": "https://fr.web.img2.acsta.net/c_310_420/img/d3/5f/d35f9f0615c4f5113709105a3590b362.jpg"
 },
 {
  "id": "324508",
  "title": "Dune : Troisième partie",
  "date": "2026-12-16",
  "year": 2026,
  "genre": "Action",
  "director": "Denis Villeneuve",
  "cast": [
   "Timothée Chalamet",
   "Zendaya",
   "Jason Momoa"
  ],
  "poster": "https://fr.web.img6.acsta.net/c_310_420/img/21/29/2129fe829e43bdd836a3219ee3636b3c.jpg"
 },
 {
  "id": "1000024810",
  "title": "La Bola Negra",
  "date": "2026-12-16",
  "year": 2026,
  "genre": "Drame",
  "director": "Javier Calvo, Javier Ambrossi",
  "cast": [
   "Guitarricadelafuente",
   "Miguel Bernardeau",
   "Carlos González"
  ],
  "poster": "https://fr.web.img6.acsta.net/c_310_420/img/2a/aa/2aaaeec1f24dd816fb91b12be2a8d8d9.jpg"
 },
 {
  "id": "1000026607",
  "title": "Mystik",
  "date": "2027-02-17",
  "year": 2027,
  "genre": "Comédie",
  "director": "Azedine Kasri, Raphaël Quenard",
  "cast": [
   "Raphaël Quenard",
   "François Cluzet",
   "Magalie Lépine Blondeau"
  ],
  "poster": "https://fr.web.img6.acsta.net/c_310_420/img/4a/39/4a3994a03e2e35c28deccc76f826d3e1.jpg"
 }
];
