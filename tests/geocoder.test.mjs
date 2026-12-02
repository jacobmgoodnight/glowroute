import test from 'node:test';
import assert from 'node:assert/strict';
import {parseNominatim,lookupNominatim,parseCensus,lookupCensus,prefersCensus,haversine,straightMatrix,miles,minutes} from '../geocoder.mjs';

test('Census coordinates map x to longitude and y to latitude, and are labelled approximate',()=>{
  const p=parseCensus({result:{addressMatches:[{coordinates:{x:-86.1103,y:39.7711},matchedAddress:'123 MAIN ST, INDIANAPOLIS, IN, 46219'}]}});
  assert.deepEqual(p,{lat:39.7711,lon:-86.1103,source:'Census (approximate)',display:'123 MAIN ST, INDIANAPOLIS, IN, 46219'});
  assert.throws(()=>parseCensus({result:{addressMatches:[]}}),/No Census match/);
  assert.throws(()=>parseCensus(null),/No Census match/);
});
test('Nominatim flags multiple matches as ambiguous and rejects empty results',()=>{
  const one=parseNominatim([{lat:'39.77',lon:'-86.11',display_name:'A'}],'x');
  assert.equal(one.ambiguous,false);assert.equal(one.lat,39.77);assert.equal(one.lon,-86.11);
  assert.equal(parseNominatim([{lat:'1',lon:'2'},{lat:'3',lon:'4'}],'x').ambiguous,true);
  assert.throws(()=>parseNominatim([],'12 Nowhere Rd'),/Address not found: 12 Nowhere Rd/);
});
test('lookupNominatim requests the documented search endpoint with a two-result limit',async()=>{
  let requested;
  const fetchImpl=async url=>{requested=new URL(url);return new Response(JSON.stringify([{lat:'40',lon:'-86',display_name:'B'}]),{status:200,headers:{'Content-Type':'application/json'}});};
  const p=await lookupNominatim('123 Main Street, Indianapolis, IN',undefined,{fetchImpl});
  assert.equal(requested.hostname,'nominatim.openstreetmap.org');
  assert.equal(requested.searchParams.get('limit'),'2');
  assert.equal(requested.searchParams.get('q'),'123 Main Street, Indianapolis, IN');
  assert.equal(p.source,'OpenStreetMap');
});
function fakeDom(){
  const win={},appended=[];
  const doc={createElement:()=>{const s={removed:false,remove(){s.removed=true;}};return s;},head:{appendChild:s=>appended.push(s)}};
  return {win,doc,appended};
}
test('lookupCensus uses JSONP, resolves its callback and cleans up the global',async()=>{
  const {win,doc,appended}=fakeDom();
  const pending=lookupCensus('123 Main Street',undefined,{doc,win});
  const script=appended[0],url=new URL(script.src),cb=url.searchParams.get('callback');
  assert.equal(url.hostname,'geocoding.geo.census.gov');
  assert.equal(url.searchParams.get('format'),'jsonp');
  win[cb]({result:{addressMatches:[{coordinates:{x:-86,y:39},matchedAddress:'M'}]}});
  const p=await pending;
  assert.equal(p.lat,39);assert.equal(p.lon,-86);
  assert.equal(cb in win,false);assert.equal(script.removed,true);
});
test('lookupCensus times out, honors abort and reports script errors',async()=>{
  let dom=fakeDom();
  await assert.rejects(lookupCensus('1 A St',undefined,{...dom,timeoutMs:5}),/timed out/);
  dom=fakeDom();const c=new AbortController();c.abort(Error('stop'));
  await assert.rejects(lookupCensus('1 A St',c.signal,dom),/stop/);
  dom=fakeDom();const pending=lookupCensus('1 A St',undefined,dom);dom.appended[0].onerror();
  await assert.rejects(pending,/Census unavailable/);
});
test('Census is preferred only for house-level addresses with a number',()=>{
  assert.equal(prefersCensus('123 Main Street',true),true);
  assert.equal(prefersCensus('Garfield Park',true),false);
  assert.equal(prefersCensus('123 Main Street',false),false);
});
test('straight-line helpers keep their established units and formatting',()=>{
  const a={lat:39.7684,lon:-86.1581},b={lat:39.7799,lon:-86.1581};
  assert.ok(Math.abs(haversine(a,b)-1278.8)<2);
  const m=straightMatrix([a,b]);
  assert.equal(m[0][0],0);assert.equal(m[0][1],m[1][0]);
  assert.equal(miles(1609.344),'1.0 mi');
  assert.equal(minutes(89),'1 min');assert.equal(minutes(91),'2 min');
});
