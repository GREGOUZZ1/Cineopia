"""Generate year shards of public French VOD offers. No member data or credentials."""
import concurrent.futures
import json
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path

QUERY = """query Catalog($after:String,$year:Int!){
  popularTitles(country:FR,first:100,after:$after,
    filter:{objectTypes:[MOVIE],releaseYear:{min:$year,max:$year}}){
    pageInfo{endCursor hasNextPage}
    edges{node{...on Movie{
      content(country:FR,language:fr){title originalTitle originalReleaseYear fullPath externalIds{imdbId}}
      offers(country:FR,platform:WEB){monetizationType retailPriceValue currency standardWebURL package{clearName icon(profile:S100)}}
    }}}
  }
}"""
TODAY = datetime.now(timezone.utc).date()
OUT = Path('catalog')
TYPES = {'FLATRATE':'Abonnement','FREE':'Gratuit','ADS':'Avec publicité','RENT':'Location','BUY':'Achat','FLATRATE_AND_BUY':'Abonnement et achat'}


def compact(movie):
    content = movie.get('content') or {}
    path = content.get('fullPath','')
    if not path or not path.startswith('/fr/film/') or not content.get('title'):
        return
    services = {}
    for offer in movie.get('offers') or []:
        kind = TYPES.get(offer.get('monetizationType'))
        package = offer.get('package') or {}
        name, url = package.get('clearName'), offer.get('standardWebURL') or ''
        if not kind or not name or not url.startswith('https://'):
            continue
        price = offer.get('retailPriceValue') if offer.get('currency')=='EUR' and kind in ('Location','Achat') else None
        if not isinstance(price,(int,float)) or price<=0:
            price = None
        key = (name,kind)
        previous = services.get(key)
        if not previous or (price and (not previous[2] or price<previous[2])):
            services[key] = [name,kind,price,url,package.get('icon')]
    return [content['title'],content.get('originalTitle'),(content.get('externalIds') or {}).get('imdbId'),path,list(services.values())]


def build_year(year):
    dest = OUT / f'{year}.json'
    pages = 6 if year>=1990 else 3
    cursor = None
    results = {}
    for i in range(pages):
        body = json.dumps(dict(query=QUERY,variables=dict(after=cursor,year=year)))
        raw = subprocess.check_output(['curl','-fsS','--max-time','35','--retry','2','--retry-delay','3',
            '-H','Content-Type: application/json','--data',body,'https://apis.justwatch.com/graphql'])
        response = json.loads(raw)
        if response.get('errors'):
            raise ValueError(str(response['errors'])[:180])
        data = response['data']['popularTitles']
        for edge in data['edges']:
            movie = edge['node']
            if (movie.get('content') or {}).get('originalReleaseYear')!=year:
                continue
            row = compact(movie)
            if row:
                results[row[3]]=row
        info = data['pageInfo']
        if not data['edges'] or not info['hasNextPage'] or not info['endCursor'] or info['endCursor']==cursor:
            break
        cursor = info['endCursor']
        time.sleep(1)
    if not results or not any(row[-1] for row in results.values()):
        return 0
    if dest.exists() and len(results)<len(json.loads(dest.read_text())['films'])*0.6:
        raise ValueError('incomplete catalogue')
    dest.write_text(json.dumps(dict(date=TODAY.isoformat(),films=list(results.values())),ensure_ascii=False,separators=(',',':'))+'\n')
    return len(results)


if __name__=='__main__':
    OUT.mkdir(exist_ok=True)
    years = list(range(TODAY.year,1919,-1))
    # Seed every year once. Then refresh recent releases daily and rotate older films.
    years = [y for y in years if not (OUT/f'{y}.json').exists() or y>=TODAY.year-1 or (TODAY.toordinal()-y)%7==0]
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        jobs = {pool.submit(build_year,y):y for y in years}
        success = 0
        for task in concurrent.futures.as_completed(jobs):
            try:
                n=task.result()
                print(jobs[task],n,flush=True)
                success+=bool(n)
            except Exception as error:
                print(jobs[task],error,flush=True)
        if not success:
            raise SystemExit('Aucune mise à jour fiable')
