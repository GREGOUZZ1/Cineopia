// Only the public programme is fetched from GitHub. Letterboxd imports stay local.
const cinemaURL='https://www.ugc.fr/cinema-ugc-cine-cite-bordeaux-gambetta.html';
const watchKey='cineopia-letterboxd-v1';
const scheduleKey='cineopia-gambetta-v1';
const rawSchedule='https://raw.githubusercontent.com/GREGOUZZ1/Cineopia/programme/programme.json';
const fmtDay=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',weekday:'short',day:'numeric',month:'short'});
const fmtTime=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'});
const calendarDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'});
const parisDay=ms=>calendarDay.format(ms);
const timeAt=ms=>fmtTime.format(ms);
const dayAt=ms=>fmtDay.format(ms);
const movieKey=f=>normalizedTitle(f.title)+'|'+f.year;
const safeLB=uri=>/^https:\/\/(?:(?:www\.)?letterboxd\.com\/film\/[\w-]+(?:\/\d+)?|boxd\.it\/[a-zA-Z0-9]+)\/?$/.test(uri);
let programme=null,cinemaFilms=[],sessionIndex=new Map(),fetchingSchedule=false;
let selectedDay='',language='',watchOnly=false,watchText='',inTheater=false;
let watchRows=[],watchFilms=[],watchIndex=new Set(),archiveLookup=new Map();
try{watchRows=parseWatchCSV(localStorage.getItem(watchKey)||'')}catch{}

function parseWatchCSV(text){
  const rows=[];
  let row=[],value='',quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){
      if(quoted&&text[i+1]==='"'){value+='"';i++}
      else quoted=!quoted;
    }else if(!quoted&&c===','){row.push(value.trim());value=''}
    else if(!quoted&&(c==='\r'||c==='\n')){
      row.push(value.trim());value='';
      if(row.some(Boolean))rows.push(row);
      row=[];
    }else value+=c;
  }
  if(value||row.length)rows.push([...row,value.trim()]);
  const headers=(rows.shift()||[]).map(h=>h.toLowerCase());
  const col=k=>headers.indexOf(k);
  if(quoted||['name','year','letterboxd uri'].some(h=>col(h)<0))throw Error('Choisis le fichier watchlist.csv de Letterboxd ou le fichier Cineopia.');
  const result=new Map();
  for(const entry of rows){
    const title=entry[col('name')], year=entry[col('year')], uri=entry[col('letterboxd uri')], imdb=entry[col('imdb')];
    if(!title||title.length>400||!/^\d{4}$/.test(year)||!safeLB(uri))throw Error('Un titre, une année ou un lien Letterboxd est invalide. La liste précédente est conservée.');
    const art=entry[col('poster')];
    const poster=/^https:\/\/a\.ltrbxd\.com\/resized\/[a-zA-Z0-9_./%-]+\.jpg(?:\?v=[a-zA-Z0-9]+)?$/.test(art)?art:'';
    result.set(uri,{title,year,uri,poster,imdb:/^tt\d+$/.test(imdb)?imdb:''});
  }
  if(!result.size)throw Error('Ce fichier ne contient aucun film.');
  return [...result.values()];
}

function updateWatchFilms(){
  watchFilms=watchRows.map(row=>{
    const ref=referenceFilm({id:row.imdb,title:row.title,year:row.year});
    const local=(ref!==row&&ref.id&&byId.get(ref.id))||archiveLookup.get(movieKey(row));
    const show=findCinema(row);
    const id=row.imdb||local?.id||'lb-'+encodeURIComponent(row.uri).replace(/[^a-zA-Z0-9_-]/g,'');
    const known=byId.get(id);
    const poster=known?.poster||local?.poster||show?.poster||row.poster||(row.imdb?'https://images.metahub.space/poster/small/'+id+'/img':'');
    const film={genre:'',...local,...known,id,poster,title:row.title,year:row.year,letterboxd:row.uri};
    if(show){
      film.genre=film.genre||show.genre;
      film.director=film.director||show.director;
      film.runtime=film.runtime||show.runtime;
      if(!film.cast?.length)film.cast=show.cast;
    }
    byId.set(id,film);
    return film;
  });
  watchIndex=new Set(watchFilms.map(f=>findCinema(f)?.id).filter(Boolean));
}
function indexWatchArchive(){
  archiveLookup=new Map(archives.map(f=>[movieKey(f),f]));
  updateWatchFilms();
  if(page()==='watchlist')renderWatchGrid();
}
function findCinema(f){
  if(f?.id?.startsWith('ugc'))return sessionIndex.get(f.id);
  if(!f?.title||!f.year)return;
  const local=referenceFilm(f);
  const links=preparedDetails[local.id]?.links||[];
  const ugc=links.find(o=>o.name==='UGC')?.url?.match(/_(\d+)\.html/);
  if(ugc&&sessionIndex.has('ugc'+ugc[1]))return sessionIndex.get('ugc'+ugc[1]);
  const hits=sessionIndex.get(normalizedTitle(local.title))||[];
  if(!Array.isArray(hits))return;
  return hits.find(m=>m.year==f.year)||hits.find(m=>Math.abs(Number(m.year)-Number(f.year))===1&&
    (!f.director||!m.director||normalizedTitle(f.director)===normalizedTitle(m.director)));
}
function future(f){
  return (findCinema(f)?.sessions||[]).filter(s=>s[0]*1000>Date.now());
}
function cinemaBadge(f){
  return future(f).length?'<span class="theater-badge">En salle</span>':'';
}
function useProgramme(data){
  if(!data?.movies||!Number.isFinite(Date.parse(data.updated))||Date.parse(data.updated)<=Date.parse(programme?.updated||'1970-01-01'))return;
  const next=[];
  for(const [id,m] of Object.entries(data.movies)){
    if(!/^\d+$/.test(id)||!/^https:\/\/www\.ugc\.fr\/film_/.test(m?.url)||!Array.isArray(m.sessions))continue;
    const sessions=m.sessions.filter(s=>Array.isArray(s)&&Number.isInteger(s[0])&&s[0]>0&&s[0]<4102444800);
    if(sessions.length)next.push({...m,sessions,id:'ugc'+id});
  }
  if(!next.length)return;
  programme=data;
  cinemaFilms=next;
  sessionIndex=new Map();
  for(const m of cinemaFilms){
    byId.set(m.id,m);
    sessionIndex.set(m.id,m);
    for(const title of [m.title,...m.title.split(' - ')]){
      const key=normalizedTitle(title);
      if(!sessionIndex.has(key))sessionIndex.set(key,[]);
      const entries=sessionIndex.get(key);
      if(Array.isArray(entries)&&!entries.includes(m))entries.push(m);
    }
  }
  updateWatchFilms();
  try{localStorage.setItem(scheduleKey,JSON.stringify(data))}catch{}
  refreshCinema();
}
function refreshCinema(){
  if(page()==='cinema')renderCinema();
  if(page()==='watchlist')renderWatchGrid();
  for(const cover of main.querySelectorAll('.cover[data-poster]')){
    cover.querySelector('.theater-badge')?.remove();
    const f=byId.get(cover.dataset.poster);
    if(f)cover.insertAdjacentHTML('beforeend',cinemaBadge(f));
  }
  const block=dialog.querySelector('.film-cinema');
  if(block&&dialog.open&&byId.has(detailId))block.innerHTML=cinemaSection(byId.get(detailId));
}
let lastCheck=0;
async function refreshSchedule(){
  if(fetchingSchedule)return;
  fetchingSchedule=true;lastCheck=Date.now();
  await Promise.all(['programme.json',rawSchedule].map(async url=>{
    try{
      const response=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(12000)});
      if(response.ok)useProgramme(await response.json());
    }catch{/* The bundled schedule and the last successful refresh are independent. */}
  }));
  fetchingSchedule=false;
  if(!programme)refreshCinema();
}
function launchCinema(){
  updateWatchFilms();
  try{useProgramme(JSON.parse(localStorage.getItem(scheduleKey)))}catch{}
  refreshSchedule();
  let previousTick=Date.now();
  const tick=()=>{
    if(document.hidden)return;
    if(Date.now()-lastCheck>1800000)refreshSchedule();
    if(cinemaFilms.some(m=>m.sessions.some(s=>s[0]*1000<=Date.now()&&s[0]*1000>previousTick)))refreshCinema();
    previousTick=Date.now();
  };
  document.addEventListener('visibilitychange',tick);
  setInterval(tick,60000);
}

function external(url,label,css='link'){
  return '<a class="'+css+'" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+label+' <span aria-hidden="true">↗</span></a>';
}
function sessionButtons(movie,sessions,limit=4){
  const buttons=sessions.map(([timestamp,lang,room,end,id])=>{
    const ms=timestamp*1000;
    const canBook=/^\d+$/.test(id);
    const url=canBook?'https://www.ugc.fr/reservationSeances.html?id='+id:movie.url;
    const info=[lang==='VOSTF'?'VOSTFR':lang,room?'Salle '+room:''].filter(Boolean).join(' · ');
    return '<a class="ticket" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'"><small>'+esc(dayAt(ms))+'</small><b>'+timeAt(ms)+'</b><span>'+esc(info)+'</span><small>'+esc(end?'Fin '+end:'')+'</small><em>'+(canBook?'Réserver':'Voir sur UGC')+' ↗</em></a>';
  });
  const group=items=>'<div class="showtimes">'+items.join('')+'</div>';
  return group(buttons.slice(0,limit))+(buttons.length>limit?'<details><summary>Autres séances ('+(buttons.length-limit)+')</summary>'+group(buttons.slice(limit))+'</details>':'');
}
function scheduleStatus(){
  if(!programme)return fetchingSchedule?'Chargement des séances…':'Programme indisponible. Consulte le site UGC.';
  const ms=Date.parse(programme.updated);
  return 'Programme UGC du '+dayAt(ms)+' à '+timeAt(ms)+(Date.now()-ms>86400000?' · Horaires à reconfirmer sur UGC':'');
}
function cinemaSection(f){
  const movie=findCinema(f),sessions=future(f);
  const lb=watchFilms.find(w=>w.id===f.id||movieKey(w)===movieKey(f)||movie&&findCinema(w)?.id===movie.id);
  return '<div class="cinema-title"><h3>UGC Bordeaux Gambetta</h3><a href="#cinema">Programme →</a></div>'+
    (sessions.length?sessionButtons(movie,sessions)+'<small class="note">'+esc(scheduleStatus())+'</small>':
    '<small class="note">'+esc(!programme?scheduleStatus():'Aucune séance à venir dans le programme récupéré.')+'</small>')+
    '<div class="cinema-links">'+external(movie?.url||cinemaURL,'Voir sur UGC')+(lb?external(lb.letterboxd,'Letterboxd'):'')+'</div>';
}
function renderWatchlist(){
  main.innerHTML='<div class="section-top"><div><div class="kicker"><i class="lbmark"></i>Letterboxd</div><h1 class="page-title">Ma Watchlist</h1></div><a class="link" href="#cinema">Mon cinéma →</a></div>'+
    '<div class="import-panel"><div><b id="watch-count"></b><p>Liste enregistrée dans ce navigateur. Réimporte ton fichier pour la mettre à jour.</p></div>'+
    '<button class="primary" id="import-watch">'+(watchRows.length?'Mettre à jour':'Importer ma Watchlist')+'</button><input id="watch-file" type="file" accept=".csv,text/csv" hidden></div>'+
    '<div id="import-note" role="status"></div><details class="instructions" '+(!watchRows.length?'open':'')+'><summary>Comment importer mes films ?</summary><p>Choisis le fichier Watchlist-Cineopia.csv ou extrais watchlist.csv de ton '+external('https://letterboxd.com/user/exportdata/','export Letterboxd')+'. L’import remplace uniquement la Watchlist de cet appareil. « Ma liste » reste séparée.</p>'+
    (watchRows.length?'<button id="clear-watch">Effacer cette Watchlist de cet appareil</button>':'')+'</details>'+
    (watchRows.length?'<div class="watch-tools"><input type="search" class="query" id="watch-query" placeholder="Rechercher dans ma Watchlist" aria-label="Rechercher dans ma Watchlist" value="'+esc(watchText)+'"><button class="pill" id="watch-current" aria-pressed="'+inTheater+'">En salle</button></div><section id="watch-grid"></section>':'');
  renderWatchGrid();
}
function renderWatchGrid(){
  const count=document.getElementById('watch-count');
  if(!count)return;
  const n=watchFilms.length,playing=watchFilms.filter(f=>future(f).length);
  count.textContent=n?n+' films · '+playing.length+' à Bordeaux Gambetta':'Retrouve tes films à voir';
  const grid=document.getElementById('watch-grid');
  if(!grid)return;
  const items=(inTheater?playing:watchFilms).filter(f=>clean(f.title+' '+f.year).includes(clean(watchText.trim())));
  grid.innerHTML=items.length?cards(items):'<p class="notice">'+(!programme&&inTheater?esc(scheduleStatus()):'Aucun film pour ce filtre.')+'</p>';
}
function renderCinema(){
  const today=parisDay(Date.now());
  const dates=new Map();
  const matches=cinemaFilms.filter(f=>watchIndex.has(f.id)&&future(f).length);
  for(const m of cinemaFilms)for(const s of future(m))dates.set(parisDay(s[0]*1000),s[0]*1000);
  if(!dates.has(selectedDay))selectedDay='';
  if(!watchRows.length)watchOnly=false;
  const movies=cinemaFilms.filter(m=>!watchOnly||watchIndex.has(m.id)).map(m=>[m,future(m).filter(s=>
    (!selectedDay||parisDay(s[0]*1000)===selectedDay)&&(!language||s[1]===language))])
    .filter(([,sessions])=>sessions.length).sort((a,b)=>a[1][0][0]-b[1][0][0]);
  const datesHTML=[['','À venir'],...[...dates.keys()].sort().map(d=>[d,d===today?'Aujourd’hui':dayAt(dates.get(d))])]
    .map(([d,label])=>'<button class="pill" data-day="'+d+'" aria-pressed="'+(selectedDay===d)+'">'+label+'</button>').join('');
  const offset=main.querySelector('.date-rail')?.scrollLeft||0;
  main.innerHTML='<div class="section-top"><div><div class="kicker">Mon cinéma</div><h1 class="page-title">UGC Bordeaux Gambetta</h1></div>'+external(cinemaURL,'Site UGC')+'</div>'+
    '<div class="cinema-controls">'+(watchRows.length?'<button class="pill" id="only-watch" aria-pressed="'+watchOnly+'">Ma Watchlist · '+matches.length+'</button>':'<a class="link" href="#watchlist">Importer ma Watchlist →</a>')+
    '<select aria-label="Version" id="language">'+[['','Toutes les versions'],['VF','VF'],['VOSTF','VOSTFR']].map(([value,label])=>'<option value="'+value+'" '+(language===value?'selected':'')+'>'+label+'</option>').join('')+'</select></div>'+
    '<div class="filters date-rail">'+datesHTML+'</div><p class="notice" role="status">'+esc(scheduleStatus())+'</p>'+
    (movies.length?'<section class="bill">'+movies.map(([m,slots])=>{
      const isMine=watchIndex.has(m.id);
      return '<article class="listing"><button class="bill-poster" data-open="'+m.id+'" aria-label="Fiche de '+esc(m.title)+'"><span class="cover"><span class="poster-label">'+esc(m.title)+'</span>'+(m.poster?'<img alt="" loading="lazy" src="'+esc(m.poster)+'">':'')+'</span></button><div class="listing-copy"><div class="film-info">'+
        (isMine?'<a class="watch-flag" href="#watchlist"><i class="lbmark"></i>Ma Watchlist</a>':'')+
        '<h2><button data-open="'+m.id+'">'+esc(m.title)+'</button></h2><p class="dim">'+esc([m.director,m.runtime,m.genre].filter(Boolean).join(' · '))+'</p></div>'+sessionButtons(m,slots)+'</div></article>';
    }).join('')+'</section>':programme?'<p class="empty">Aucune séance trouvée pour ces critères. <button id="reset-cinema" class="link">Voir tout le programme</button></p>':'');
  main.querySelector('.date-rail').scrollLeft=offset;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.id==='import-watch')document.getElementById('watch-file').click();
  if(b.id==='clear-watch'&&confirm('Effacer la Watchlist importée sur cet appareil ?')){
    localStorage.removeItem(watchKey);watchRows=[];watchText='';inTheater=watchOnly=false;updateWatchFilms();renderWatchlist();
  }
  if(b.id==='watch-current'){inTheater=!inTheater;b.setAttribute('aria-pressed',String(inTheater));renderWatchGrid()}
  if(b.id==='only-watch'){watchOnly=!watchOnly;selectedDay=language='';renderCinema()}
  if(b.hasAttribute('data-day')){selectedDay=b.dataset.day;renderCinema()}
  if(b.id==='reset-cinema'){selectedDay=language='';watchOnly=false;renderCinema()}
});
document.addEventListener('input',e=>{
  if(e.target.id==='watch-query'){watchText=e.target.value;renderWatchGrid()}
});
document.addEventListener('change',async e=>{
  if(e.target.id==='language'){language=e.target.value;renderCinema()}
  if(e.target.id!=='watch-file'||!e.target.files?.length)return;
  const file=e.target.files[0], note=document.getElementById('import-note');
  e.target.value='';
  try{
    if(file.size>3000000)throw Error('Choisis seulement le fichier CSV de la Watchlist.');
    const text=await file.text(), rows=parseWatchCSV(text);
    if(!note.isConnected)return;
    localStorage.setItem(watchKey,text);watchRows=rows;
    watchText='';inTheater=watchOnly=false;
    updateWatchFilms();renderWatchlist();
    document.getElementById('import-note').textContent=rows.length+' films importés sur cet appareil.';
  }catch(err){note.textContent=err.name==='QuotaExceededError'?'Stockage de cet appareil insuffisant.':err.message}
});
