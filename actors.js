const actorPicks=[
  ['Q2263','Tom Hanks'],['Q38111','Leonardo DiCaprio'],['Q37459','Nicole Kidman'],
  ['Q1924847','Margot Robbie'],['Q19877770','Timothée Chalamet'],['Q357387','Omar Sy'],
  ['Q8927','Marion Cotillard'],['Q189489','Zendaya']
];
const actorFilms=new Map();
let actorPageRequest;
function actorCards(actors){
  return '<div class="grid">'+actors.map(([id,name,description])=>
    '<article class="card"><button class="movie" data-actor="'+esc(id)+'"><span class="headshot" data-person="'+esc(name)+'">'+esc(name.split(' ').map(part=>part[0]).slice(0,2).join(''))+'</span><strong>'+esc(name)+'</strong><span class="dim">'+esc(description||'')+'</span></button></article>'
  ).join('')+'</div>';
}
async function actorFetch(url){
  const response=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Source indisponible');
  return response.json();
}
function renderActors(){
  main.innerHTML='<h1 class="page-title">Acteurs</h1><input id="actor-query" class="query" type="search" aria-label="Rechercher un acteur ou une actrice" placeholder="Ex. Omar Sy, Zendaya…"><section id="actor-results"></section><section id="actor-films"></section><small>Données de filmographie · <a href="https://www.wikidata.org/">Wikidata</a></small>';
  const input=main.querySelector('#actor-query'), results=main.querySelector('#actor-results');
  const filmography=main.querySelector('#actor-films');
  let timer, revision=0;
  let actors=actorPicks;
  results.innerHTML=actorCards(actors);
  fillPortraits(results);
  input.addEventListener('input',()=>{
    clearTimeout(timer);
    const version=++revision, term=input.value.trim();
    if(term.length<2){
      actors=actorPicks;
      results.innerHTML=actorCards(actors);
      fillPortraits(results);
      return;
    }
    results.innerHTML='<p role="status">Recherche…</p>';
    timer=setTimeout(async()=>{
      try{
        const params=new URLSearchParams({action:'wbsearchentities',language:'fr',uselang:'fr',format:'json',origin:'*',limit:'20',search:term});
        const data=await actorFetch('https://www.wikidata.org/w/api.php?'+params);
        if(version!==revision||!results.isConnected)return;
        actors=data.search.filter(person=>/\b(acteur|actrice|actor|actress|comedian|comédien|comédienne)\b/i.test(person.description||'')).map(person=>[person.id,person.label,person.description]);
        results.innerHTML=actors.length?actorCards(actors):'<p>Aucun acteur trouvé.</p>';
        fillPortraits(results);
      }catch{if(version===revision)results.innerHTML='<p>La recherche est momentanément indisponible.</p>'}
    },350);
  });
  results.addEventListener('click',async event=>{
    const button=event.target.closest('[data-actor]');
    if(!button)return;
    const [id,name]=actors.find(actor=>actor[0]===button.dataset.actor);
    const request=actorPageRequest=Symbol();
    filmography.innerHTML='<h2 tabindex="-1">'+esc(name)+'</h2><p role="status">Chargement de la filmographie…</p>';
    filmography.querySelector('h2').focus();
    try{
      const films=await loadActorFilms(id,name);
      if(request!==actorPageRequest||!filmography.isConnected)return;
      filmography.innerHTML='<h2>'+esc(name)+'</h2><p class="notice">'+films.length+' titre'+(films.length===1?'':'s')+' recensé'+(films.length===1?'':'s')+'</p>'+
        (films.length?cards(films):'<p>Aucun film recensé pour cette personne.</p>');
    }catch{if(request===actorPageRequest)filmography.innerHTML='<h2>'+esc(name)+'</h2><p>Filmographie momentanément indisponible. Sélectionne à nouveau l’acteur pour réessayer.</p>'}
  });
}
async function loadActorFilms(id,name){
  if(actorFilms.has(id))return actorFilms.get(id);
  if(!/^Q\d+$/.test(id))throw Error('Identifiant invalide');
  const query=`SELECT ?work ?workLabel (MIN(YEAR(?date)) AS ?year) (SAMPLE(?key) AS ?imdb) WHERE {
    ?work wdt:P161 wd:${id}; wdt:P31/wdt:P279* wd:Q11424.
    OPTIONAL { ?work wdt:P577 ?date }
    OPTIONAL { ?work wdt:P345 ?key }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
  } GROUP BY ?work ?workLabel ORDER BY DESC(?year)`;
  const data=await actorFetch('https://query.wikidata.org/sparql?'+new URLSearchParams({query,format:'json'}));
  const matches=new Map();
  const localTitles=new Map([...films,...releases].map(f=>[normalizedTitle(f.title)+'|'+f.year,f]));
  for(const row of data.results.bindings){
    const imdb=row.imdb?.value, id=/^tt\d+$/.test(imdb||'')?imdb:'wd'+row.work.value.split('/').pop();
    const title=row.workLabel.value, year=row.year?.value||'';
    const existing=localTitles.get(normalizedTitle(title)+'|'+year);
    const film=existing||byId.get(id)||{id,title,year,genre:'',cast:[name],poster:id.startsWith('tt')?'https://images.metahub.space/poster/small/'+id+'/img':''};
    matches.set(film.id,film);
    byId.set(film.id,film);
  }
  const knownTitles=new Set([...matches.values()].map(f=>normalizedTitle(f.title)+'|'+f.year));
  const actorName=normalizedTitle(name);
  for(const film of archives){
    const key=normalizedTitle(film.title)+'|'+film.year;
    if(!knownTitles.has(key)&&film.cast?.some(person=>normalizedTitle(person)===actorName)){
      matches.set(film.id,film);
      knownTitles.add(key);
    }
  }
  const entries=[...matches.values()].sort((a,b)=>(Number(b.year)||0)-(Number(a.year)||0));
  actorFilms.set(id,entries);
  return entries;
}
