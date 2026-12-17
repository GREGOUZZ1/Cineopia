const main = document.querySelector('main');
const dialog = document.querySelector('dialog');
const all = [...films,...releases];
const byId = new Map(all.map(f => [f.id,f]));
const key = 'app-film-liste-v1';
try {
  const records=JSON.parse(localStorage.getItem('app-film-fiches')||'[]');
  for(const f of records)if(/^(?:(?:tt|w|ugc)[0-9]+|wdQ[0-9]+|lb-[a-zA-Z0-9_-]+)$/.test(f?.id) && typeof f.title==='string')byId.set(f.id,f);
} catch {}
let saved = new Set();
try {
  const stored = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(stored)) saved = new Set(stored.filter(id => byId.has(id) || /^w[0-9]+$/.test(id)));
} catch {}
let genre = 'Tous', query = '', detailId = null;
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateLabel = date => new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
function page(){return ['cinema','watchlist','acteurs','series','sorties','liste','recherche'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'decouvrir'}
function saveButton(f,small=false){
  const on=saved.has(f.id);
  const label=on?'Retirer de ma liste':'Ajouter à ma liste';
  return '<button class="'+(small?'add':'secondary')+'" data-save="'+f.id+'" aria-label="'+esc(label+' · '+f.title)+'" aria-pressed="'+on+'">'+(small?(on?'✓':'+'):(on?'✓ Dans ma liste':'+ Ma liste'))+'</button>';
}
function cards(items){
  return '<div class="grid">'+items.map(f=>'<article class="card"><button class="movie" data-open="'+f.id+'"><span class="cover" data-poster="'+f.id+'"><span class="poster-label" aria-hidden="true">'+esc(f.title)+'</span>'+(f.poster?'<img loading="lazy" src="'+esc(f.poster)+'" alt="">':'')+cinemaBadge(f)+'</span><strong>'+esc(f.title)+'</strong><span class="dim">'+esc([f.year,f.genre].filter(Boolean).join(' · '))+'</span></button>'+saveButton(f,true)+'</article>').join('')+'</div>';
}
function row(f){
  return '<button class="row" data-open="'+f.id+'"><strong>'+esc(f.title)+'</strong><span class="dim">'+esc(f.genre)+'</span><span aria-hidden="true">＋</span></button>';
}
const featured = films.slice(0,5);
let slide = 0;
function featureContent(){
  const f=featured[slide];
  const imdb=filmAliases[f.id][0];
  const backdrop=slide===0?'assets/dune.webp':'https://images.metahub.space/background/medium/'+imdb+'/img';
  const title=slide===0?'Dune<span>Deuxième partie</span>':esc(f.title);
  const position=featured.map((_,i)=>'<i'+(slide===i?' class="current"':'')+'></i>').join('');
  return `<figure class="scene"><img class="back" data-fallback="${esc(f.poster)}" src="${esc(backdrop)}" alt=""></figure>
    <div class="hero-copy"><div class="kicker">Film à la une</div>
    <h1 class="${slide===2?'long':''}">${title}</h1>
    <div class="meta">${esc(f.year)}<i></i>${esc(f.runtime)}<i></i>${esc(f.genre)}</div>
    <p>${esc(f.about)}</p>
    <div class="actions"><button class="primary" data-open="${f.id}">Découvrir le film <span aria-hidden="true">→</span></button>${saveButton(f)}</div></div>
    <div class="progress" aria-hidden="true"><b>0${slide+1}</b>${position}0${featured.length}</div>`;
}
document.addEventListener('error',event=>{
  const image=event.target;
  if(image.tagName!=='IMG')return;
  if(image.dataset.fallback){
    image.classList.add('from-poster');
    const src=image.dataset.fallback;
    delete image.dataset.fallback;
    image.src=src;
  }else if(!image.closest('.cover[data-poster]')){
    const face=image.closest('.headshot');
    if(face)face.textContent=face.dataset.person.split(' ').map(w=>w[0]).slice(0,2).join('');
    else image.remove();
  }
},true);
function moveSlide(){
  slide = (slide + 1) % featured.length;
  const body=main.querySelector('.feature-body');
  const focus=body.contains(document.activeElement)?(document.activeElement.hasAttribute('data-save')?'[data-save]':'[data-open]'):null;
  body.innerHTML=featureContent();
  if(focus)body.querySelector(focus)?.focus({preventScroll:true});
}
setInterval(()=>{
  const hero = main.querySelector('.hero');
  if(hero)moveSlide();
},7000);
function home(){
  const genres=['Tous',...new Set(films.map(f=>f.genre))];
  return `<div class="hero" role="region" aria-label="Films à la une"><div class="feature-body">${featureContent()}</div></div>`+'<section><div class="heading"><h2>Notre sélection</h2><a class="link" href="#recherche">Catalogue <span aria-hidden="true">→</span></a></div><div class="filters" aria-label="Genre">'+genres.map(g=>'<button class="pill" data-genre="'+g+'" aria-pressed="'+(g===genre)+'">'+g+'</button>').join('')+'</div>'+cards(genre==='Tous'?films:films.filter(f=>f.genre===genre))+'</section>';
}
function calendar(){
  const dates=[...new Set(releases.map(f=>f.date))];
  return '<h1 class="page-title">Sorties en France</h1><p class="notice">Calendrier du 25 novembre 2026 au 17 février 2027 · édition du 24 novembre 2026</p><section>'+dates.map(d=>'<h2 class="datehead">'+dateLabel(d)+'</h2>'+cards(releases.filter(f=>f.date===d))).join('')+'</section>';
}
function list(){
  const items=[...saved].reverse().map(id=>byId.get(id)).filter(Boolean);
  return '<h1 class="page-title">Ma liste</h1><p class="notice">Tes films à voir, enregistrés dans ce navigateur.</p><section>'+(items.length?cards(items.filter(f=>f.poster))+items.filter(f=>!f.poster).map(row).join(''):'<div class="empty"><p>Ta liste est encore vide. Utilise le bouton + sur une affiche pour y garder un film.</p><a class="link" href="#decouvrir">Parcourir les films</a></div>')+'</section>';
}
function results(){
  const term=clean(query.trim());
  const remote=onlineFilms;
  const local=term?all.filter(f=>clean([f.title,f.director,f.genre,f.year].join(' ')).includes(term)):films;
  const matches=term?archives.filter(f=>f.searchText.includes(term)):archives;
  const names=new Set();
  const unique=f=>{const k=clean(f.title)+'|'+f.year;if(names.has(k))return false;names.add(k);return true};
  const ordered=[...local.filter(f=>clean(f.title)===term),...remote,...local].filter(unique);
  const indexed=matches.filter(unique);
  const result=[...ordered,...indexed];
  const visible=result.slice(0,resultsLimit);
  const count=archiveReady?archives.length.toLocaleString('fr-FR')+' entrées dans l’index cinéma américain, avec recherche internationale via Cinemeta.':archiveFailed?'Index hors ligne indisponible.':'Chargement de l’index cinéma…';

  return '<p class="notice">'+count+'</p>'+(searchState?'<p role="status" class="notice">'+esc(searchState)+'</p>':'')+(term?'<p aria-live="polite">'+result.length.toLocaleString('fr-FR')+' résultat'+(result.length===1?'':'s')+'</p>':'')+cards(visible)+(!result.length&&!searchState?'<p class="empty">Aucun titre trouvé. Essaie le titre original ou une autre orthographe.</p>':'')+(result.length>resultsLimit?'<button class="secondary more" id="more">Afficher davantage de films</button>':'');

}
function render(){
  const p=page();
  const names={cinema:'Mon cinéma',watchlist:'Ma Watchlist',acteurs:'Acteurs',series:'Séries',decouvrir:'Découvrir',sorties:'Sorties',liste:'Ma liste',recherche:'Rechercher'};
  document.title=names[p]+' · Cineopia';
  document.querySelectorAll('nav a').forEach(a=>{
    if(a.hash==='#'+p){
      a.setAttribute('aria-current','page');
      const nav=a.parentElement;
      if(nav.scrollWidth>nav.clientWidth)nav.scrollLeft=a.offsetLeft-(nav.clientWidth-a.offsetWidth)/2;
    }else a.removeAttribute('aria-current');
  });
  document.getElementById('count').textContent=saved.size;
  if(p==='recherche'){
    main.innerHTML='<h1 class="page-title">Catalogue</h1><input id="query" class="query" type="search" aria-label="Titre, cinéaste ou genre" placeholder="Ex. Titanic, Avatar, Amélie…" value="'+esc(query)+'"><section id="results">'+results()+'</section>';
  } else if(p==='cinema'){renderCinema()} else if(p==='watchlist'){renderWatchlist()} else if(p==='acteurs'){renderActors()} else if(p==='series'){renderSeries()} else main.innerHTML=p==='sorties'?calendar():p==='liste'?list():home();
}
function detailHeader(title,poster,info,about){
  return '<div class="detail-heading">'+(poster?'<img class="detail-poster" src="'+esc(poster)+'" alt="">':'')+
    '<div><h2 id="detail-title">'+esc(title)+'</h2><div class="dim">'+esc(info)+'</div></div></div>'+
    (about?'<p class="synopsis">'+esc(about)+'</p>':'');
}
function detail(id){
  const f=byId.get(id);
  if(!f)return;
  detailId=id;
  const source=/^tt/.test(f.id)?'<a class="link" href="https://www.imdb.com/title/'+f.id+'/" target="_blank" rel="noopener">Fiche IMDb</a>':f.article?'<a class="link" href="https://en.wikipedia.org/wiki/'+encodeURIComponent(f.article)+'" target="_blank" rel="noopener">Fiche Wikipédia</a>':'';
  const info=[f.year,f.runtime,f.genre].filter(Boolean).join(' · ');
  document.getElementById('inside').innerHTML=detailHeader(f.title,f.poster,info,f.about)+(f.date?'<p>Sortie française le '+dateLabel(f.date)+'</p>':'')+'<section class="film-cinema">'+cinemaSection(f)+'</section>'+creditsAndOffers(f)+'<div class="actions">'+saveButton(f)+source+'</div>';
  if(!dialog.open){dialog.showModal();dialog.scrollTop=0}
  fillPortraits();
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button');if(!b)return;
  if(b.dataset.open){detail(b.dataset.open);loadFilmDetails(byId.get(b.dataset.open));enrich(b.dataset.open)}
  if(b.id==="more"){resultsLimit+=36;updateResults()}
  if(b.dataset.save){
    const id=b.dataset.save;
    if(saved.has(id))saved.delete(id);else saved.add(id);
    try{localStorage.setItem('app-film-fiches',JSON.stringify([...saved].filter(id=>/^(w|tt|lb-|ugc)/.test(id)).map(id=>byId.get(id)).filter(Boolean).map(({letterboxd,sessions,...film})=>film)));localStorage.setItem(key,JSON.stringify([...saved]))}catch{}
    const inDialog=dialog.open;
    if(['acteurs','watchlist','cinema'].includes(page())){
      document.querySelectorAll('main [data-save="'+id+'"]').forEach(button=>{button.outerHTML=saveButton(byId.get(id),true)});
      document.getElementById('count').textContent=saved.size;
    }else render();
    if(inDialog)detail(id);
    const scope=inDialog?dialog:main;
    scope.querySelector('[data-save="'+id+'"]')?.focus({preventScroll:true});
  }
  if(b.dataset.genre){genre=b.dataset.genre;render();main.querySelector('[data-genre="'+genre+'"]').focus({preventScroll:true})}
  if(b.id==='searchbtn'){if(page()==='watchlist'&&document.getElementById('watch-query'))document.getElementById('watch-query').focus();else if(page()==='acteurs')document.getElementById('actor-query').focus();else if(page()==='series')document.getElementById('series-query').focus();else if(page()==='recherche')document.getElementById('query').focus();else location.hash='recherche'}
  if(b.id==='close')dialog.close();
});
dialog.addEventListener('close',()=>{main.querySelector(detailId?.startsWith('series-')?'[data-show="'+detailId.slice(7)+'"]':'[data-open="'+detailId+'"]')?.focus({preventScroll:true});detailId=null});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
main.addEventListener('input',e=>{if(e.target.id==='query'){query=e.target.value;resultsLimit=36;searchOnline()}});
window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();render();window.scrollTo(0,0);if(page()==='recherche')document.getElementById('query').focus()});
observeCovers(main);
launchCinema();
render();

loadArchive();
