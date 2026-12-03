import test from 'node:test';
import assert from 'node:assert/strict';
import {createGeocoder,resolveRoutePoints,cacheKey,NOMINATIM_INTERVAL_MS} from '../geocode-service.mjs';

function fakeClock(){
  let t=10_000;const pauses=[];
  return {now:()=>t,pause:async ms=>{pauses.push(ms);t+=ms;},advance:ms=>{t+=ms;},pauses};
}
function providers({census=null,nominatim=(a)=>({lat:39.7,lon:-86.1,source:'OpenStreetMap',display:a})}={}){
  const calls={census:0,nominatim:0};
  return {calls,
    lookupCensus:async a=>{calls.census++;if(!census)throw Error('No Census match');return census(a);},
    lookupNominatim:async a=>{calls.nominatim++;return nominatim(a);}};
}

test('Nominatim requests are spaced by the policy interval, Census is not',async()=>{
  const clock=fakeClock(),p=providers();
  const geocode=createGeocoder({...p,now:clock.now,pause:clock.pause,log:()=>{}});
  await geocode('Garfield Park');await geocode('Ellenberger Park');
  assert.equal(p.calls.nominatim,2);
  assert.deepEqual(clock.pauses,[NOMINATIM_INTERVAL_MS]);
  clock.advance(5000);await geocode('Holliday Park');
  assert.deepEqual(clock.pauses,[NOMINATIM_INTERVAL_MS]);
});
test('street addresses try Census first and fall back to Nominatim on failure',async()=>{
  const clock=fakeClock();
  const hit=providers({census:()=>({lat:39.77,lon:-86.11,source:'Census (approximate)'})});
  const g1=createGeocoder({...hit,now:clock.now,pause:clock.pause});
  assert.equal((await g1('123 Main St',{house:true})).source,'Census (approximate)');
  assert.equal(hit.calls.nominatim,0);
  const miss=providers(),logs=[];
  const g2=createGeocoder({...miss,now:clock.now,pause:clock.pause,log:(...a)=>logs.push(a)});
  assert.equal((await g2('123 Main St',{house:true})).source,'OpenStreetMap');
  assert.equal(miss.calls.census,1);assert.equal(logs.length,1);
  await g2('123 Main St',{house:false});assert.equal(miss.calls.census,1);
});
test('cached and coordinate inputs make no requests; store receives only fresh results',async()=>{
  const p=providers(),stored=[];
  const geocode=createGeocoder({...p,pause:async()=>{}});
  const cache={[cacheKey('  12 Oak St ')]:{lat:1,lon:2}};
  assert.deepEqual(await geocode('12 oak st',{cache,store:(k,r)=>stored.push(k)}),{lat:1,lon:2});
  assert.equal((await geocode('39.77, -86.11',{store:()=>stored.push('coords')})).lat,39.77);
  await geocode('Somewhere',{cache,store:(k,r)=>stored.push(k)});
  await geocode('Elsewhere',{cache});
  assert.deepEqual(stored,['somewhere']);
  assert.equal(p.calls.nominatim,2);assert.equal(p.calls.census,0);
});
test('invalid provider coordinates are rejected and never stored',async()=>{
  const p=providers({nominatim:()=>({lat:200,lon:0})}),stored=[];
  const geocode=createGeocoder({...p,pause:async()=>{}});
  await assert.rejects(geocode('Bad Place',{store:k=>stored.push(k)}),/Invalid coordinates for Bad Place/);
  assert.deepEqual(stored,[]);
});
test('an aborted lookup stops before contacting a provider',async()=>{
  const p=providers(),c=new AbortController();c.abort(Error('cancelled'));
  const geocode=createGeocoder({...p,pause:async()=>{}});
  await assert.rejects(geocode('Anywhere',{signal:c.signal}),/cancelled/);
  assert.equal(p.calls.nominatim+p.calls.census,0);
});

function planState(){
  return {start:'Start Park',end:'Finish Park',endpoints:{},cache:{}};
}
const stop=(id,o={})=>({id,name:'Stop '+id,address:id+'00 Main St',lat:null,lon:null,approved:true,...o});

test('resolveRoutePoints geocodes endpoints and missing stops, saving and unapproving new pins',async()=>{
  const state=planState(),looked=[];let saves=0,after=0;
  const geocode=async(address,house)=>{looked.push([address,house]);return {lat:39.7,lon:-86.1,source:'OpenStreetMap',ambiguous:address==='200 Main St'};};
  const known=stop('1',{lat:39.8,lon:-86.2,approved:true});
  const points=await resolveRoutePoints({selected:[known,stop('2')],state,geocode,save:()=>saves++,afterLookup:()=>after++});
  assert.deepEqual(looked,[['Start Park',false],['Finish Park',false],['200 Main St',true]]);
  assert.equal(points.length,4);assert.equal(points[0].name,'Start');assert.equal(points[3].name,'Finish');
  assert.equal(state.endpoints.start.address,'Start Park');
  assert.equal(known.approved,true);
  assert.equal(points[2].approved,false);assert.equal(points[2].ambiguous,true);
  assert.equal(saves,3);assert.equal(after,1);
});
test('resolveRoutePoints reuses saved endpoints and tab-only overrides without lookups',async()=>{
  const state=planState();state.endpoints.end={lat:39.6,lon:-86,address:'Finish Park'};
  const gps={lat:39.9,lon:-86.3,name:'Current location'};let calls=0;
  const points=await resolveRoutePoints({selected:[],state,overrides:{start:gps},geocode:async()=>{calls++;}});
  assert.equal(calls,0);assert.equal(points[0].lat,39.9);assert.equal(points[1].lat,39.6);
  assert.equal(state.endpoints.start,undefined);
});
test('resolveRoutePoints refuses city-only stops, empty endpoints and reports ambiguity',async()=>{
  const ok=async()=>({lat:39.7,lon:-86.1});
  await assert.rejects(resolveRoutePoints({selected:[stop('3',{locationPrecision:'city'})],state:planState(),geocode:ok}),/only a city-level location/);
  await assert.rejects(resolveRoutePoints({selected:[],state:{...planState(),end:'  '},geocode:ok}),/Enter a end address/);
  const messages=[];
  await resolveRoutePoints({selected:[stop('4',{lat:39,lon:-86,ambiguous:true})],state:planState(),geocode:ok,status:(m,k)=>messages.push(k)});
  assert.equal(messages.at(-1),'error');
});

test('resolveRoutePoints flags stops and endpoints whose match is in another ZIP or town',async()=>{
  const state={start:'1 Start St, Indianapolis, IN 46219',end:'1 Start St, Indianapolis, IN 46219',endpoints:{},cache:{}};
  const geocode=async address=>address.startsWith('1 Start')?{lat:39.7,lon:-86.1,display:'1 START ST, INDIANAPOLIS, IN, 46219'}:
    {lat:39.6,lon:-86.4,display:'500 MAIN ST, PLAINFIELD, IN, 46168'};
  const wrong=stop('5',{address:'500 Main St, Greenwood, IN 46142'}),messages=[];
  await resolveRoutePoints({selected:[wrong],state,geocode,status:(m,k)=>messages.push([m,k])});
  assert.equal(wrong.locationMismatch,'ZIP 46142 entered, but the match is in 46168');
  assert.equal(wrong.approved,false);
  assert.deepEqual(messages.at(-1),['Check this pin before driving — Stop 5: ZIP 46142 entered, but the match is in 46168.','error']);
});
test('a corrected lookup clears an earlier mismatch, and confirmed pins are not reported',async()=>{
  const state={start:'Start Park',end:'Finish Park',endpoints:{},cache:{}};
  const fixed=stop('6',{locationMismatch:'old reason'});
  await resolveRoutePoints({selected:[fixed],state,geocode:async()=>({lat:39.7,lon:-86.1,display:'600 MAIN ST, INDIANAPOLIS, IN'})});
  assert.equal('locationMismatch' in fixed,false);
  const confirmed=stop('7',{lat:39.7,lon:-86.1,approved:true,locationMismatch:'old reason'}),messages=[];
  await resolveRoutePoints({selected:[confirmed],state,geocode:async()=>({lat:39.7,lon:-86.1}),status:(m,k)=>messages.push(k)});
  assert.equal(messages.includes('error'),false);
});
