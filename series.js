const faceCache=new Map();
function peopleBlock(title,names,empty,photos={}){
  if(!names.length)return '<h3>'+esc(title)+'</h3><p>'+esc(empty)+'</p>';
  return '<h3>'+esc(title)+'</h3><div class="people">'+names.map(name=>'<div class="person"><span class="headshot" data-person="'+esc(name)+'">'+(photos[name]?'<img loading="lazy" alt="" src="'+esc(photos[name])+'">':esc(name.split(' ').map(w=>w[0]).slice(0,2).join('')))+'</span>'+esc(name)+'</div>').join('')+'</div>';
}
async function fillPortraits(root=document.getElementById('inside')){
  const faces=root.querySelectorAll('.headshot:not(:has(img))');
  const groups=new Map();
  for(const face of faces){const n=face.dataset.person;if(!groups.has(n))groups.set(n,[]);groups.get(n).push(face)}
  const names=[...groups.keys()];
  for(let i=0;i<names.length;i+=40){
    const batch=names.slice(i,i+40),missing=batch.filter(n=>!faceCache.has(n));
    if(missing.length)try{
      const params=new URLSearchParams({action:'query',format:'json',origin:'*',prop:'pageimages|pageprops',pithumbsize:'180',titles:missing.join('|')});
      const data=await (await fetch('https://en.wikipedia.org/w/api.php?'+params)).json();
      for(const p of Object.values(data.query.pages))faceCache.set(p.title,p.pageprops?.disambiguation===undefined?p.thumbnail?.source:null);
    }catch{}
    for(const n of batch)if(faceCache.get(n))for(const face of groups.get(n)){const img=new Image();img.alt='';img.src=faceCache.get(n);face.replaceChildren(img)}
  }
}
const shows=new Map();
async function maze(path){
  const r=await fetch('https://api.tvmaze.com/'+path,{signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error();
  return r.json();
}
const featuredShows=[169,82,269,431,180,1371,73,527];
const seriesCatalogue=new Map();
let cataloguePage=0, seriesLimit=36, catalogueEnded=false;
let catalogueRequest;

async function loadSeriesPage(){
  if(catalogueEnded)return;
  if(!catalogueRequest){
    catalogueRequest=(async()=>{
      try{
        const response=await fetch('https://api.tvmaze.com/shows?page='+cataloguePage,{signal:AbortSignal.timeout(12000)});
        if(response.status===404){catalogueEnded=true;return}
        if(!response.ok)throw Error();
        for(const show of await response.json())rememberShow(show,seriesCatalogue);
        cataloguePage++;
      }finally{catalogueRequest=null}
    })();
  }
  return catalogueRequest;
}
function rememberShow(show,collection){
  if(!show?.id)return;
  shows.set(show.id,show);
  collection.set(show.id,show);
}
function seriesCards(entries){
  return '<div class="grid">'+entries.map(show=>{
    const title=esc(show.name), poster=show.image?.medium;
    const info=[show.premiered?.slice(0,4),show.genres?.[0]].filter(Boolean).join(' · ');
    return '<article class="card"><button class="movie" data-show="'+show.id+'"><span class="cover"><span class="poster-label" aria-hidden="true">'+title+'</span>'+(poster?'<img loading="lazy" alt="" src="'+esc(poster)+'">':'')+'</span><strong>'+title+'</strong><span class="dim">'+esc(info)+'</span></button></article>';
  }).join('')+'</div>';
}
function renderSeries(){
  main.innerHTML='<h1 class="page-title">Explorer les séries</h1><input id="series-query" class="query" type="search" aria-label="Rechercher une série par titre" placeholder="Ex. Friends, Dark, The Last of Us…"><section id="series-results"></section><small>Données et images · <a href="https://www.tvmaze.com/">TVmaze</a></small>';
  const results=document.querySelector('#series-results');
  const input=document.querySelector('#series-query');
  let searchVersion=0, searchTimer;
  function renderCatalogue(){
    const entries=[...featuredShows.map(id=>seriesCatalogue.get(id)).filter(Boolean),
      ...[...seriesCatalogue.values()].filter(show=>!featuredShows.includes(show.id))];
    results.innerHTML=seriesCards(entries.slice(0,seriesLimit))+
      (entries.length>seriesLimit||!catalogueEnded?'<button class="secondary more" id="more-series">Afficher davantage de séries</button>':'');
  }
  async function browse(){
    results.innerHTML='<p role="status">Chargement des séries…</p>';
    try{
      await Promise.all([loadSeriesPage(),...featuredShows.map(async id=>{
        try{if(!seriesCatalogue.has(id))rememberShow(await maze('shows/'+id),seriesCatalogue)}
        catch{/* A missing featured title does not block the index. */}
      })]);
      if(!input.value.trim())renderCatalogue();
    }catch{if(!input.value.trim())results.innerHTML='<p>Le catalogue est momentanément indisponible.</p><button class="secondary more" id="more-series">Réessayer</button>'}
  }
  input.addEventListener('input',()=>{
    clearTimeout(searchTimer);
    const version=++searchVersion, term=input.value.trim();
    if(!term){renderCatalogue();return}
    results.innerHTML='<p role="status">Recherche…</p>';
    searchTimer=setTimeout(async()=>{
      try{
        const matches=await maze('search/shows?q='+encodeURIComponent(term));
        if(version!==searchVersion||!results.isConnected)return;
        const found=new Map();
        for(const entry of matches)rememberShow(entry.show,found);
        results.innerHTML=found.size?seriesCards([...found.values()]):'<p>Aucune série trouvée.</p>';
      }catch{if(version===searchVersion)results.innerHTML='<p>La recherche est momentanément indisponible.</p>'}
    },300);
  });
  results.addEventListener('click',async event=>{
    const button=event.target.closest('#more-series');
    if(!button)return;
    button.disabled=true;
    try{
      if(seriesCatalogue.size<seriesLimit+36)await loadSeriesPage();
      seriesLimit+=36;
      if(!input.value.trim())renderCatalogue();
    }catch{
      button.disabled=false;
      button.textContent='Réessayer le chargement';
    }
  });
  if(seriesCatalogue.size)renderCatalogue();else browse();
}
function seasonLabel(count){return count+' saison'+(count>1?'s':'')}
document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-show]');
  if(!button)return;
  const s=shows.get(Number(button.dataset.show));
  detailId='series-'+s.id;
  const inside=document.querySelector('#inside');
  const summary=s.summary?new DOMParser().parseFromString(s.summary,'text/html').body.textContent:'';
  const info=[s.premiered?.slice(0,4),s.genres?.join(', ')].filter(Boolean);
  inside.innerHTML=detailHeader(s.name,s.image?.medium,info.join(' · '),summary)+
    '<p class="show-seasons dim">Chargement des saisons…</p><div class="show-credits">Chargement de la distribution…</div>'+
    '<h3>Où la voir en France ?</h3><div class="show-offers"></div>'+
    '<div class="actions"><a class="link" href="'+esc(s.url)+'" target="_blank" rel="noopener">Fiche TVmaze</a></div>';
  const seasonsBox=inside.querySelector('.show-seasons');
  maze('shows/'+s.id+'/seasons').then(seasons=>{
    seasonsBox.textContent=seasons.length?seasonLabel(seasons.length):'Nombre de saisons non renseigné';
  }).catch(()=>{seasonsBox.textContent='Nombre de saisons indisponible'});
  dialog.showModal();
  showAvailability(s,inside.querySelector('.show-offers'));
  const box=inside.querySelector('.show-credits');
  try{
    const [cast,crew]=await Promise.all([maze('shows/'+s.id+'/cast'),maze('shows/'+s.id+'/crew')]);
    const photos=Object.fromEntries([...cast,...crew].map(x=>[x.person.name,x.person.image?.medium]));
    const directors=crew.filter(x=>/^(director|series director)$/i.test(x.type));
    box.innerHTML=peopleBlock('Réalisation',[...new Set(directors.map(x=>x.person.name))],'Non renseignée',photos)+peopleBlock('Acteurs',[...new Set(cast.map(x=>x.person.name))],'Non renseignés',photos);
    if(box.isConnected)fillPortraits();
  }catch{box.textContent='Distribution momentanément indisponible.'}
});

const seriesPages={
  169:['Netflix','https://www.netflix.com/fr/title/70143836'],
  82:['HBO Max','https://www.hbomax.com/fr/fr/show/4f6b4985-2dc9-4ab6-ac79-d60f0860b0ac'],
  269:['Netflix','https://www.netflix.com/fr/title/80002479'],
  431:['HBO Max','https://www.hbomax.com/fr/fr/show/52dae4c7-2ab1-4bb9-ab1c-8100fd54e2f9'],
  180:['Disney Plus','https://www.disneyplus.com/fr-fr/browse/entity-044bbd6e-4ef5-4723-93fe-a384d785b45d'],
  1371:['Apple TV','https://tv.apple.com/fr/show/westworld/umc.cmc.305ub24u3ci7x1lu4xyoynbar'],
  73:['Disney Plus','https://www.disneyplus.com/fr-fr/browse/entity-00ce33a9-a7da-45bb-99d0-1e2fbf975b40'],
  527:['HBO Max','https://www.hbomax.com/fr/fr/show/818c3d9d-1831-48a6-9583-0364a7f98453']
};
const seriesQuery=filmQuery.replace('query Film','query Series').replace('[MOVIE]','[SHOW]').replace('on Movie','on Show');
async function showAvailability(s,box){
  const [name,url]=seriesPages[s.id]||[];
  const fallback=[{name,url,type:name==='Apple TV'?'Consulter les offres':'Abonnement'}];
  const display=links=>'<ul class="offers">'+offerItems(links)+'</ul>';
  const unavailable='<p>Disponibilités françaises momentanément indisponibles.</p>';
  box.innerHTML=url?display(fallback):'<p role="status">Recherche des plateformes…</p>';
  if(pagesHosting){
    box.innerHTML=(url?display(fallback):'')+availabilityLink(s.name);
    return;
  }
  try{
    const response=await fetch('/disponibilite-fr',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:seriesQuery,variables:{s:s.name}}),signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error();
    const result=await response.json();
    const match=result.data?.popularTitles?.edges.map(e=>e.node).find(n=>sameFilm(n,{id:s.externals?.imdb,title:s.name,year:s.premiered?.slice(0,4)}));
    if(match){
      const links=formatDetails(match).links.filter(l=>l.type!=='Cinéma');
      box.innerHTML=links.length?display(links)+'<small>Données JustWatch · La disponibilité peut varier selon la saison.</small>':'<p>Aucune offre française recensée.</p>';
    }else if(!url)box.innerHTML='<p>Aucune offre française identifiée.</p>';
  }catch{if(!url)box.innerHTML=unavailable}
}
