const clean = value => value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ');
const filmQuery = `query Film($s:String!){
  popularTitles(country:FR,first:12,filter:{searchQuery:$s,objectTypes:[MOVIE]}){
    edges{node{... on Movie{
      content(country:FR,language:fr){title originalTitle originalReleaseYear externalIds{imdbId} credits{role name}}
      offers(country:FR,platform:WEB){monetizationType retailPriceValue currency standardWebURL package{clearName icon(profile:S100)}}
    }}}
  }
}`;
const detailsCache=new Map();
const detailRequests=new Set();
const offerTypes={FLATRATE:'Abonnement',RENT:'Location',BUY:'Achat',FREE:'Gratuit',ADS:'Avec publicité',CINEMA:'Cinéma'};
const normalizedTitle=s=>clean(String(s||'')).replace(/[^\p{L}\p{N}]/gu,'');
function sameFilm(movie,f){
  const c=movie.content;
  if(!c)return false;
  if(/^tt\d+$/.test(f.id)&&c.externalIds?.imdbId)return c.externalIds.imdbId===f.id;
  const sameTitle=[c.title,c.originalTitle].some(t=>normalizedTitle(t)===normalizedTitle(f.title));
  if(!sameTitle)return false;
  const gap=Math.abs(Number(c.originalReleaseYear)-Number(f.year));
  if(gap===0)return true;
  const actors=new Set((f.cast||[]).map(normalizedTitle));
  return gap===1 && (c.credits||[]).filter(cr=>cr.role==='ACTOR'&&actors.has(normalizedTitle(cr.name))).length>=2;
}
function formatDetails(movie){
  const credits=movie?.content?.credits||[];
  const names=role=>[...new Set(credits.filter(c=>c.role===role).map(c=>c.name).filter(Boolean))];
  const links=new Map();
  for(const offer of movie?.offers||[]){
    if(!/^https?:\/\//i.test(offer.standardWebURL)||!offer.package?.clearName)continue;
    const name=offer.package.clearName, type=offerTypes[offer.monetizationType]||'Voir le film';
    const key=name+'|'+type;
    const price=offer.currency==='EUR' && Number.isFinite(offer.retailPriceValue)?offer.retailPriceValue:null;
    const previous=links.get(key);
    if(!previous || (price!==null && (previous.price===null || price<previous.price)))
      links.set(key,{name,type,price,url:offer.standardWebURL,icon:offer.package.icon});
  }
  return {cast:names('ACTOR'),directors:names('DIRECTOR'),links:[...links.values()]};
}
const pagesHosting=location.hostname.endsWith('.github.io');
// A film can be opened from the curated catalogue, Cinemeta, Wikipedia or Wikidata.
const filmAliases = {
  '278742':['tt15239678','Dune: Part Two'],
  '255238':['tt6751668','Gisaengchung'],
  '207825':['tt2278388'],
  '225953':['tt2582802'],
  '114782':['tt0816692'],
  '37485':['tt0245429','Spirited Away','Sen to Chihiro no kamikakushi'],
  '229490':['tt3783958'],
  '265621':['tt8613070','Portrait of a Lady on Fire'],
  '211012':['tt1877830'],
  '226509':['tt2543164','Arrival'],
  '314885':['tt27503384'],
  '143692':['tt1375666'],
  '27063':['tt0211915','Amélie','Amelie from Montmartre']
};
const byImdb=new Map(), byTitleYear=new Map();
for(const film of [...films,...releases]){
  const [imdb,...titles]=filmAliases[film.id]||[];
  if(imdb)byImdb.set(imdb,film);
  for(const name of [film.title,...titles]){
    byTitleYear.set(normalizedTitle(name)+'|'+film.year,film);
  }
}
function referenceFilm(f){
  if(preparedDetails[f.id])return f;
  if(byImdb.has(f.id))return byImdb.get(f.id);
  const local=byTitleYear.get(normalizedTitle(f.title)+'|'+f.year);
  if(!local||(/^tt\d+$/.test(f.id)&&filmAliases[local.id]?.[0]&&filmAliases[local.id][0]!==f.id))return f;
  return local;
}
function preparedFor(f){
  return preparedDetails[referenceFilm(f).id];
}

// The French Apple store supports cross-origin searches with a named callback.
let storeRequest=0;
const recentSearches=[];
function searchStore(title){
  const now=Date.now();
  while(recentSearches.length&&now-recentSearches[0]>=60000)recentSearches.shift();
  if(recentSearches.length>=18)return Promise.reject(Error('Limite de recherche'));
  recentSearches.push(now);
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    const callback='cineopiaStore'+(++storeRequest);
    const finish=data=>{
      clearTimeout(timer);
      script.remove();
      delete window[callback];
      if(Array.isArray(data?.results))resolve(data.results);
      else reject(Error('Boutique indisponible'));
    };
    const timer=setTimeout(()=>finish(null),8000);
    window[callback]=finish;
    script.onerror=()=>finish(null);
    script.referrerPolicy='no-referrer';
    script.src='https://itunes.apple.com/search?country=fr&media=movie&entity=movie&limit=12&term='+encodeURIComponent(title)+'&callback='+callback;
    document.head.append(script);
  });
}
function storeOffers(results,f){
  const offers=[];
  for(const item of results){
    if(item?.kind!=='feature-movie'||item.currency!=='EUR'||!f.year)continue;
    const url=item.trackViewUrl;
    if(!/^https:\/\/(?:itunes|tv)\.apple\.com\/fr\//i.test(url))continue;
    const title=item.trackName?.replace(/\s*\((?:VF|VOST|VOSTFR|VO|\d{4})\)$/i,'');
    if(normalizedTitle(title)!==normalizedTitle(f.title))continue;
    const difference=Math.abs(Number(item.releaseDate?.slice(0,4))-Number(f.year));
    if(difference!==0&&!(difference===1&&f.director&&normalizedTitle(f.director)===normalizedTitle(item.artistName)))continue;
    for(const [type,sd,hd] of [['Location',item.trackRentalPrice,item.trackHdRentalPrice],['Achat',item.trackPrice,item.trackHdPrice]]){
      const prices=[sd,hd].filter(p=>Number.isFinite(p)&&p>0);
      if(prices.length)offers.push({name:'Apple TV Store',type,url,price:Math.min(...prices)});
    }
  }
  return offers;
}
function usable(offer){
  return offer?.name?.trim()&&offer.type&&/^https?:\/\/[^\s]+$/i.test(offer.url);
}
// The public index is split by year so no personal list or search term is uploaded.
const offerYears=new Map();
async function yearOffers(year){
  if(!/^\d{4}$/.test(String(year))||year<1920||year>new Date().getFullYear())return null;
  let entry=offerYears.get(year);
  if(!entry||Date.now()-entry.time>3600000){
    const promise=(async()=>{
      const res=await fetch('https://raw.githubusercontent.com/GREGOUZZ1/Cineopia/offres-fr/catalog/'+year+'.json?v=1',{signal:AbortSignal.timeout(8500)});
      if(!res.ok)throw Error('Index indisponible');
      const data=await res.json();
      if(!Array.isArray(data.films)||!data.films.length||!/^\d{4}-\d{2}-\d{2}$/.test(data.date))throw Error('Index invalide');
      return data;
    })();
    entry={time:Date.now(),promise};
    if(offerYears.size>=8)offerYears.delete(offerYears.keys().next().value);
    offerYears.set(year,entry);
  }
  try{return await entry.promise}
  catch(error){if(offerYears.get(year)===entry)offerYears.delete(year);throw error}
}
function selectOfferRow(data,f,local,imdb,allowTitle){
  if(!data)return;
  let row=imdb&&data.films.find(r=>r[2]===imdb);
  if(!row&&allowTitle){
    const names=new Set([local.title,f.title,...(filmAliases[local.id]||[]).slice(1)].map(normalizedTitle).filter(Boolean));
    const matches=data.films.filter(r=>(!imdb||!r[2]||r[2]===imdb)&&
      (names.has(normalizedTitle(r[0]))||names.has(normalizedTitle(r[1]))));
    if(matches.length===1)row=matches[0];
  }
  if(!row)return;
  const [title,,id,path,offers]=row;
  const links=offers.map(([name,type,price,url,icon])=>({name,type,price,url,icon})).filter(usable);
  return {title,imdb:id,path,date:data.date,links};
}
async function frenchOffers(f,local){
  const imdb=/^tt\d+$/.test(f.id)?f.id:filmAliases[local.id]?.[0];
  const year=Number(local.year||f.year);
  const primary=selectOfferRow(await yearOffers(year),f,local,imdb,true);
  if(primary||!imdb)return primary;
  // Festival and theatrical releases can fall in different years. Only accept the same IMDb ID.
  const adjacent=await Promise.allSettled([year-1,year+1].map(yearOffers));
  for(const other of adjacent){
    const match=selectOfferRow(other.value,f,local,imdb,false);
    if(match)return match;
  }
  if(adjacent.some(r=>r.status==='rejected'))throw Error('Index partiel');
}
function refreshOffersFor(f){
  if(dialog.open&&detailId===f.id){
    const box=dialog.querySelector('.watch');
    if(box)box.innerHTML=filmAvailability(f);
  }
}
async function loadFilmDetails(f){
  if(!f||detailRequests.has(f.id))return;
  const old=detailsCache.get(f.id);
  if(old&&Date.now()-old.checked<(old.error?60000:3600000))return;
  const local=referenceFilm(f),known=preparedFor(f);
  const result={checked:Date.now(),links:[],sources:[]};
  detailRequests.add(f.id);
  try{
    let match;
    try{match=await frenchOffers(f,local)}catch{result.error=true}
    if(match){
      result.path=match.path;result.title=match.title;
      result.date=match.date;result.links=match.links;
      if(match.links.length)result.sources.push('JustWatch · '+dateLabel(match.date));
    }
    const savedLinks=(known?.links||[]).filter(usable);
    if(!match&&savedLinks.some(o=>o.type!=='Cinéma')){
      result.links=savedLinks.filter(o=>o.type!=='Cinéma');
      result.sources.push('JustWatch · données enregistrées');
    }
    const cinema=savedLinks.filter(o=>o.type==='Cinéma');
    result.links=[...result.links,...cinema];
    detailsCache.set(f.id,result);
    if(!result.links.some(o=>o.type!=='Cinéma')){
      refreshOffersFor(f);
      const title=match?.title||local.title;
      try{
        const apple=storeOffers(await searchStore(title),{...local,title});
        if(apple.length){result.links.push(...apple);result.sources.push('Apple TV Store')}
      }catch{result.error=true}
    }
  }finally{
    detailRequests.delete(f.id);
    refreshOffersFor(f);
  }
}
function filmPeople(f){
  const data=detailsCache.get(f.id), known=preparedFor(f);
  const director=data?.directors?.join(', ')||known?.directors?.join(', ')||f.director;
  const actors=data?.cast?.length?data.cast:known?.cast?.length?known.cast:f.cast||[];
  return (director?peopleBlock('Réalisation',director.split(', ')):'')+(actors.length?peopleBlock('Distribution',actors):'');
}
function filmAvailability(f){
  const data=detailsCache.get(f.id);
  const links=data?.links||preparedFor(f)?.links||[];
  const pending=detailRequests.has(f.id)||!data;
  return watchContent(data?.title||referenceFilm(f).title,links,{pending,error:data?.error,
    source:data?.sources?.join(' + ')||'JustWatch',path:data?.path});
}
function creditsAndOffers(f){
  return '<section class="watch" aria-live="polite">'+filmAvailability(f)+'</section><div class="credits">'+filmPeople(f)+'</div>';
}
function providerIcon(name,icon){
  const path=icon||providerIcons[name];
  if(!path?.startsWith('/icon/'))return '';
  return '<img alt="" width="34" height="34" loading="lazy" src="https://images.justwatch.com'+esc(path.replace('{format}','webp'))+'">';
}
function offerRows(links){
  const services=new Map();
  for(const offer of links.filter(usable)){
    const name=offer.name.trim();
    const service=name+'|'+offer.url;
    if(!services.has(service))services.set(service,new Map());
    const modes=services.get(service), previous=modes.get(offer.type);
    if(!previous||Number.isFinite(offer.price)&&(!Number.isFinite(previous.price)||offer.price<previous.price))modes.set(offer.type,offer);
  }
  const rank=o=>['Gratuit','Abonnement','Avec publicité','Location','Achat','Cinéma'].indexOf(o.type);
  const sorted=[...services.values()].map(m=>[...m.values()].sort((a,b)=>rank(a)-rank(b)));
  sorted.sort(([a],[b])=>rank(a)-rank(b)||(a.price??Infinity)-(b.price??Infinity));
  return sorted.map(offers=>{
    const first=offers[0];
    const label=offers.map(o=>{
      if(o.type==='Cinéma')return 'Voir les séances';
      if(!['Location','Achat'].includes(o.type)||!Number.isFinite(o.price))return o.type;
      return o.type+' dès '+o.price.toLocaleString('fr-FR',{style:'currency',currency:'EUR'});
    }).join(' · ');
    const name=first.name==='Cinemas Pathe'?'Pathé':first.name;
    return '<li><a href="'+esc(first.url)+'" target="_blank" rel="noopener noreferrer">'+providerIcon(first.name,first.icon)+'<span><b>'+esc(name)+'</b><small>'+esc(label)+'</small></span><i aria-hidden="true">↗</i></a></li>';
  });
}
function offerList(links){
  const rows=offerRows(links);
  const list=items=>'<ul class="offers">'+items.join('')+'</ul>';
  return list(rows.slice(0,6))+(rows.length>6?'<details><summary>Autres plateformes ('+(rows.length-6)+')</summary>'+list(rows.slice(6))+'</details>':'');
}
function watchContent(title,links,{series=false,pending=false,error=false,source='',path=''}={}){
  const valid=links.filter(usable), home=valid.filter(o=>o.type!=='Cinéma'), cinema=valid.filter(o=>o.type==='Cinéma');
  const term=encodeURIComponent(title);
  let html='<div class="watch-title"><h3>Où '+(series?'la':'le')+' voir ?</h3><span>France</span></div>';
  if(home.length){
    const included=home.filter(o=>['Gratuit','Abonnement','Avec publicité'].includes(o.type));
    const paid=home.filter(o=>!included.includes(o));
    if(included.length&&paid.length){
      html+='<h4>En streaming</h4>'+offerList(included)+'<h4>Location et achat</h4>'+offerList(paid);
    }else html+=offerList(home);
    if(pending&&!series)html+='<p role="status">Vérification des offres françaises…</p>';
  }
  if(cinema.length)html+='<h4>En salle</h4>'+offerList(cinema);
  if(valid.length){
    const note=[source?'Source · '+source:'',error&&home.length?'Mise à jour incomplète.':'',series?'Les offres peuvent varier selon la saison.':'Tarifs et disponibilités à vérifier sur le site.'].filter(Boolean).join(' — ');
    html+='<small class="note">'+esc(note)+'</small>';
  }
  if(!home.length){
    const message=pending?'Recherche des offres en France…':error?'Certaines plateformes n’ont pas pu être vérifiées. Consulte JustWatch pour les offres à jour.':'Aucune offre vidéo trouvée dans les sources consultées. D’autres plateformes peuvent proposer ce titre.';
    html+='<p role="status">'+message+'</p>';
  }
  const destination=path.startsWith('/fr/film/')?esc(path):'/fr/recherche?q='+term;
  html+='<a class="verify" href="https://www.justwatch.com'+destination+'" target="_blank" rel="noopener noreferrer">Vérifier sur JustWatch France <span aria-hidden="true">↗</span></a>';
  if(!home.length){
    const searches=[['Netflix','https://www.netflix.com/search?q='],['Amazon Prime Video','https://www.primevideo.com/search/ref=atv_nb_sr?phrase='],['Apple TV','https://tv.apple.com/fr/search?term=']];
    html+='<div class="lookup"><small>Rechercher ce titre sur</small>'+searches.map(([name,url])=>'<a href="'+url+term+'" target="_blank" rel="noopener noreferrer">'+providerIcon(name)+esc(name==='Amazon Prime Video'?'Prime Video':name)+'</a>').join('')+'</div>';
  }
  return html;
}

const providerIcons = {
  "Netflix": "/icon/207360008/s100/netflix.{format}",
  "Amazon Prime Video": "/icon/322992749/s100/amazonprimevideo.{format}",
  "Apple TV": "/icon/357333613/s100/appletvplus.{format}",
  "Disney Plus": "/icon/313118777/s100/disneyplus.{format}",
  "JustWatch TV Free": "/icon/355713150/s100/justwatchtv.{format}",
  "Apple TV Store": "/icon/338253243/s100/itunes.{format}",
  "Crunchyroll": "/icon/324213205/s100/crunchyroll.{format}",
  "Canal+": "/icon/176922513/s100/canalplus.{format}",
  "JustWatch TV Store": "/icon/355690110/s100/justwatchtvstore.{format}",
  "Arte": "/icon/94568507/s100/arte.{format}",
  "MLS on Apple TV": "/icon/341906804/s100/mlsseasonpass.{format}",
  "JustWatch TV Plus": "/icon/355690127/s100/justwatchtvplus.{format}",
  "INA madelen": "/icon/357263918/s100/inamadelen.{format}",
  "Hayu": "/icon/301318462/s100/hayu.{format}",
  "YouTube Premium": "/icon/70189310/s100/youtubered.{format}",
  "Canal+ Sport": "/icon/156794180/s100/canalplussport.{format}",
  "Rakuten TV": "/icon/128599720/s100/wuaki.{format}",
  "Canal VOD": "/icon/107895447/s100/canalplayvod.{format}",
  "MUBI": "/icon/164970114/s100/mubi.{format}",
  "Curiosity Stream": "/icon/48600036/s100/curiositystream.{format}",
  "Sooner": "/icon/345990667/s100/sooner.{format}",
  "DOCSVILLE": "/icon/208148387/s100/docsville.{format}",
  "M6+": "/icon/317126216/s100/sixplay.{format}",
  "Plex": "/icon/301832745/s100/plex.{format}",
  "WOW Presents Plus": "/icon/243229654/s100/wowpresentsplus.{format}",
  "Magellan TV": "/icon/243233518/s100/magellantv.{format}",
  "Tenk": "/icon/243232755/s100/tenk.{format}",
  "BroadwayHD": "/icon/243239329/s100/broadwayhd.{format}",
  "Filmzie": "/icon/269433194/s100/filmzie.{format}",
  "Dekkoo": "/icon/202068207/s100/dekkoo.{format}",
  "Molotov TV": "/icon/308917227/s100/molotovtv.{format}",
  "True Story": "/icon/244289819/s100/truestory.{format}",
  "Hoichoi": "/icon/141253805/s100/hoichoi.{format}",
  "Amazon Video": "/icon/340823436/s100/amazon.{format}",
  "Pluto TV": "/icon/312204955/s100/plutotv.{format}",
  "Eventive": "/icon/258768419/s100/eventive.{format}",
  "Cultpix": "/icon/264459628/s100/cultpix.{format}",
  "DAZN": "/icon/321592050/s100/dazn.{format}",
  "Sky Sport": "/icon/302525407/s100/skysport.{format}",
  "beIN SPORTS": "/icon/294000940/s100/beinsports.{format}",
  "F1TV Pro": "/icon/303972156/s100/f1tv.{format}",
  "TF1+": "/icon/316715591/s100/tf1.{format}",
  "RMC Sport": "/icon/295991128/s100/rmcsport.{format}",
  "NFL Game Pass": "/icon/300617757/s100/nflgamepass.{format}",
  "Courtside 1891": "/icon/300661698/s100/courtside1891.{format}",
  "L Equipe": "/icon/300770443/s100/lequipe.{format}",
  "NBA League Pass": "/icon/319882438/s100/nbaleaguepass.{format}",
  "Twitch": "/icon/300972612/s100/twitch.{format}",
  "Sun Nxt": "/icon/138047862/s100/sunnxt.{format}",
  "YouTube Sports": "/icon/59562423/s100/youtubesports.{format}",
  "Netflix Standard with Ads": "/icon/330025803/s100/netflixbasicwithads.{format}",
  "FFF tv": "/icon/301667161/s100/ffftv.{format}",
  "PRTV": "/icon/308766396/s100/prtv.{format}",
  "URC TV": "/icon/301857950/s100/urctv.{format}",
  "Paramount Plus": "/icon/242706661/s100/paramountplus.{format}",
  "Pathé Home": "/icon/346724629/s100/pathehome.{format}",
  "SFR Play": "/icon/66953481/s100/sfrplay.{format}",
  "Universal Pictures": "/icon/337726860/s100/universalpictures.{format}",
  "Sportall": "/icon/302197723/s100/sportall.{format}",
  "NHL TV": "/icon/302623129/s100/nhltv.{format}",
  "OneFootball": "/icon/301743701/s100/onefootball.{format}",
  "Paramount Plus Apple TV channel": "/icon/303391391/s100/appletvparamountplus.{format}",
  "Tennis TV": "/icon/304140196/s100/tennistv.{format}",
  "WTA TV": "/icon/304140342/s100/wtatv.{format}",
  "Runtime": "/icon/333103406/s100/runtime.{format}",
  "Apollo": "/icon/305591817/s100/apollofilms.{format}",
  "DAZN NFL Game Pass": "/icon/307286936/s100/daznnflgp.{format}",
  "NWSL+": "/icon/312395858/s100/nwslsoccercom.{format}",
  "Shahid VIP": "/icon/280600874/s100/shahidvip.{format}",
  "filmfriend": "/icon/243087116/s100/filmfriend.{format}",
  "FIFA+": "/icon/306585562/s100/fifaplus.{format}",
  "Canal+ Séries": "/icon/178241274/s100/canalseries.{format}",
  "Univer Video": "/icon/304059466/s100/univervideo.{format}",
  "DFB Play": "/icon/311327139/s100/dfbplay.{format}",
  "Fanatiz": "/icon/309465964/s100/fanatiz.{format}",
  "BTV": "/icon/304469228/s100/benficatv.{format}",
  "MLB TV": "/icon/300677816/s100/mlbtv.{format}",
  "Fanseat": "/icon/315749575/s100/fanseat.{format}",
  "mk2": "/icon/317060236/s100/mk2.{format}",
  "Cinemas Pathe": "/icon/317123450/s100/pathecinemas.{format}",
  "CGR Cinémas": "/icon/317153063/s100/cgrcinemas.{format}",
  "Le Grand Rex": "/icon/317164229/s100/legrandrex.{format}",
  "HBO Max": "/icon/332884837/s100/max.{format}",
  "UGC": "/icon/319591588/s100/ugc.{format}",
  "VIVA by videofutur": "/icon/321860329/s100/vivavideofutur.{format}",
  "Paramount Plus Premium": "/icon/332803145/s100/paramountpluspremium.{format}",
  "Premiere Max": "/icon/322906028/s100/premieremax.{format}",
  "K League TV": "/icon/325516640/s100/kleaguetv.{format}",
  "Pinoy Box Office Amazon Channel": "/icon/329621480/s100/amazonpbo.{format}",
  "Jolt Film": "/icon/324785388/s100/joltfilm.{format}",
  "FOUND TV": "/icon/330281529/s100/foundtv.{format}",
  "LaCinetek": "/icon/307421398/s100/lacinetek.{format}",
  "France TV Amazon Channel": "/icon/332907866/s100/amazonfrancetv.{format}",
  "Ligue 1+": "/icon/334357412/s100/ligue1pass.{format}",
  "Ligue 1+ Amazon Channel": "/icon/334509043/s100/amazonligueoneplus.{format}",
  "Bloodstream": "/icon/337011752/s100/bloodstream.{format}",
  "Gullimax Amazon Channel": "/icon/335707981/s100/amazongullimax.{format}",
  "MovieMe": "/icon/336466142/s100/movieme.{format}",
  "Fnac ": "/icon/336865668/s100/fnac.{format}",
  "KableOne": "/icon/338826534/s100/kableone.{format}",
  "Gaumont Amazon Channel": "/icon/339013026/s100/amazongaumont.{format}",
  "Outbuster Amazon Channel": "/icon/339041400/s100/amazonoutbuster.{format}",
  "TFOU Max Amazon Channel": "/icon/339041841/s100/amazontfoumax.{format}",
  "CaixaForum+": "/icon/339586105/s100/caixaforumplus.{format}",
  "Artiflix": "/icon/339924825/s100/artflix.{format}",
  "Novo 19": "/icon/341511632/s100/novo19.{format}",
  "ARTE VOD": "/icon/355206619/s100/arteboutique.{format}",
  "M6plus Amazon Channel": "/icon/341623527/s100/amazonm6plus.{format}",
  "Artify": "/icon/343216598/s100/artify.{format}",
  "Sporteurope.TV": "/icon/334702496/s100/sportdeutschland.{format}",
  "E.Leclerc": "/icon/345912251/s100/eleclerc.{format}",
  "Winx Club & Friends Amazon Channel": "/icon/346664963/s100/amazonwinxclubandfriends.{format}",
  "Sony Pictures Core Amazon Channel": "/icon/347188102/s100/amazonspcore.{format}",
  "Pijama Films": "/icon/350637525/s100/pijamafilms.{format}",
  "Filmtap": "/icon/354528815/s100/filmtap.{format}",
  "W-Sport Amazon Channel": "/icon/354911294/s100/amazonwsport.{format}",
  "EuroLeague TV": "/icon/308449099/s100/euroleaguetv.{format}",
  "TV5 Monde+": "/icon/356125922/s100/tv5mondeplus.{format}",
  "Mezzo Amazon Channel": "/icon/357091711/s100/amazonmezzo.{format}",
  "IndieFlix Shorts Amazon Channel": "/icon/328347483/s100/amazonindieflix.{format}"
};
