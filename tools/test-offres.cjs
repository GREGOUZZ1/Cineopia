// Run with node tools/test-offres.cjs, optionally with a local catalog/ directory.
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..');
const context=vm.createContext({
  location:{hostname:'example.github.io'},dialog:{open:false},assert,console,
  AbortSignal,read:year=>JSON.parse(fs.readFileSync(path.join(root,'catalog',year+'.json'))),
  years:fs.existsSync(path.join(root,'catalog'))?fs.readdirSync(path.join(root,'catalog')).filter(s=>/^\d{4}\.json$/.test(s)).map(s=>+s.slice(0,4)):[]
});
for(const file of ['catalogue.js','prepared.js','details.js']){
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
}
vm.runInContext(`
const esc=String,dateLabel=String;
const film={title:'Test title',id:'tt123456789',year:2003};
const links=[['Service','Location',3.99,'https://example.org/rent'],['Service','Achat',8.99,'https://example.org/buy']];
const sample={date:'2026-01-01',films:[['Un film','Test title',film.id,'/fr/film/test',links]]};
const fetch=async url=>({ok:true,json:async()=>url.includes('2003.json')?sample:{date:sample.date,films:[['Autre','Another','tt987654321','/fr/film/another',[]]]}});
(async()=>{
  assert.equal(selectOfferRow(sample,film,film,'tt999999',true),undefined);
  assert.equal(selectOfferRow(sample,film,film,'',true).title,'Un film');
  assert.equal(selectOfferRow({...sample,films:sample.films.concat(sample.films)},film,film,'',true),undefined);
  await loadFilmDetails({...film,year:2004});
  const html=filmAvailability(film);
  for(const part of ['3,99','8,99','/rent','/buy','/fr/film/test'])assert(html.includes(part));
  assert(!html.includes('Recherche des offres'));
  searchStore=async()=>[];
  const other={...film,id:'tt1111111'};
  await loadFilmDetails(other);
  assert(filmAvailability(other).includes('Aucune offre vidéo'));
  assert(!filmAvailability(other).includes('/rent'));
  for(const year of years){
    const data=read(year);
    for(const [title,originalTitle,id,path,offers] of data.films){
      if(!id||!offers.length)continue;
      const f={id,title:originalTitle||title,year};
      const found=selectOfferRow(data,f,f,id,true);
      assert.equal(found.imdb,id);
      assert(found.links.length);
    }
  }
  console.log('OK',years.length,'catalogues');
})()`,context).catch(e=>{console.error(e);process.exitCode=1});
