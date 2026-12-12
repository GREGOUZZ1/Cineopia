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
function availabilityLink(title){
  const href='https://www.justwatch.com/fr/recherche?q='+encodeURIComponent(title);
  return '<p><a class="link" href="'+esc(href)+'" target="_blank" rel="noopener">Voir les offres à jour sur JustWatch France ↗</a></p>';
}
async function loadFilmDetails(f){
  if(pagesHosting)return;
  if(detailsCache.has(f.id)||detailRequests.has(f.id))return;
  detailRequests.add(f.id);
  try{
    const r=await fetch('/disponibilite-fr',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:filmQuery,variables:{s:f.title}}),signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw Error();
    const data=await r.json(),edges=data.data?.popularTitles?.edges;
    if(!Array.isArray(edges))throw Error();
    const movie=edges.map(e=>e.node).find(m=>sameFilm(m,f));
    if(movie)detailsCache.set(f.id,formatDetails(movie));
  }catch{f.offersError=true}finally{
    detailRequests.delete(f.id);
    if(dialog.open&&detailId===f.id)detail(f.id);
  }
}
function creditsAndOffers(f){
  const data=detailsCache.get(f.id)||preparedDetails[f.id], waiting=!pagesHosting&&(detailRequests.has(f.id)||(!data&&!f.offersError));
  const director=data?.directors?.join(', ')||f.director, actors=data?.cast?.length?data.cast:f.cast||[];
  const blank=waiting?'Chargement…':'Non renseigné';
  const items=offerItems(data?.links||[]);
  return peopleBlock('Réalisation',director?director.split(', '):[],blank)+peopleBlock('Acteurs',actors,blank)+'<h3>Où le voir en France ?</h3>'+(items?'<ul class="offers">'+items+'</ul><small>Données JustWatch</small>':'<p>'+ (waiting?'Recherche des plateformes…':f.offersError&&!data?'Disponibilités momentanément indisponibles.':'Aucune offre française identifiée.')+'</p>')+(pagesHosting?availabilityLink(f.title):'');
}

function offerItems(links){
  const services=new Map();
  for(const offer of links){
    if(offer.type!=='Cinéma')services.set(offer.name+'|'+offer.type,offer);
  }
  return [...services.values()].map(offer=>{
    const path=offer.icon||providerIcons[offer.name];
    const logo=path?.startsWith('/icon/')?'<img alt="" width="36" height="36" src="https://images.justwatch.com'+esc(path.replace('{format}','webp'))+'">':'';
    const label=offer.type==='Location' ? (Number.isFinite(offer.price)?'Location dès '+offer.price.toLocaleString('fr-FR',{style:'currency',currency:'EUR'}):'Location · tarif indisponible') : offer.type;
    return '<li><a class="link" href="'+esc(offer.url)+'" target="_blank" rel="noopener noreferrer">'+logo+esc(offer.name)+' · '+esc(label)+'</a></li>';
  }).join('');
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
