/** Address lookup with caching and provider rate limiting, plus route point resolution.
 * Extracted from app.js with the same behavior. Callers pass in the current project's
 * state and persistence, so a lookup never writes to a project it was not started for. */
import {validCoordinates,coordinateInput} from './routing.mjs';
import {prefersCensus,locationMismatch} from './geocoder.mjs';

/** Nominatim's usage policy allows at most one request per second; keep a margin. */
export const NOMINATIM_INTERVAL_MS=1150;
export const cacheKey=address=>address.trim().toLowerCase();

export function createGeocoder({lookupCensus,lookupNominatim,now=Date.now,pause=ms=>new Promise(r=>setTimeout(r,ms)),intervalMs=NOMINATIM_INTERVAL_MS,log=(...a)=>console.info(...a)}){
 let lastNominatim=0;
 /** cache: the project's saved geocodes. store(key,result) persists a fresh result (omit to skip). */
 return async function geocode(address,{house=false,signal,cache={},store=null}={}){
  signal?.throwIfAborted();
  const coordinates=coordinateInput(address);if(coordinates)return coordinates;
  const key=cacheKey(address);if(validCoordinates(cache[key]))return cache[key];
  let result=null;
  // Use Census first for street addresses; landmarks and town centers prefer Nominatim.
  if(prefersCensus(address,house)){
   try{result=await lookupCensus(address,signal)}catch(e){signal?.throwIfAborted();log('Census location unavailable',e.message)}
  }
  if(!result){
   const since=now()-lastNominatim;if(since<intervalMs)await pause(intervalMs-since);
   signal?.throwIfAborted();lastNominatim=now();result=await lookupNominatim(address,signal);
  }
  signal?.throwIfAborted();if(!validCoordinates(result))throw Error(`Invalid coordinates for ${address}`);
  store?.(key,result);return result;
 };
}

/** Resolve start, selected stops and finish to coordinates, geocoding only what is missing.
 * overrides.start/end are tab-only points (GPS start, temporary return) that are never saved.
 * Newly geocoded stops are always unapproved. afterLookup runs before validation so the UI
 * can show pins even when a later check fails. A result whose ZIP or town differs from the
 * entered address is flagged (locationMismatch) until the user confirms the pin. */
export async function resolveRoutePoints({selected,state,overrides={},geocode,save=()=>{},status=()=>{},signal,afterLookup=()=>{}}){
 const total=selected.length+2;let done=0;
 const endpoints=[],mismatches=[];
 for(const key of ['start','end']){
  signal?.throwIfAborted();
  if(overrides[key]){endpoints.push(overrides[key]);done++;continue;}
  const address=state[key].trim();
  if(!address)throw Error(`Enter a ${key} address.`);
  if(state.endpoints[key]?.address!==address){
   status(`Finding ${key} location (${++done}/${total})…`,'working');
   const point=await geocode(address,false,signal);signal?.throwIfAborted();
   state.endpoints[key]={...point,address};save();
  } else done++;
  endpoints.push(state.endpoints[key]);
  const mismatch=locationMismatch(address,state.endpoints[key]);
  if(mismatch)mismatches.push(`${key==='start'?'Start':'Finish'}: ${mismatch}`);
 }
 for(const item of selected){
  signal?.throwIfAborted();
  if(item.locationPrecision==='city')throw Error(`${item.name} has only a city-level location. Confirm a public street address and pin before routing.`);
  if(!validCoordinates(item)){
   status(`Finding ${item.name} (${++done}/${total})…`,'working');
   const p=await geocode(item.address,true,signal);signal?.throwIfAborted();
   item.lat=p.lat;item.lon=p.lon;item.geoSource=p.source;item.ambiguous=!!p.ambiguous;item.approved=false;
   const mismatch=locationMismatch(item.address,p);
   if(mismatch)item.locationMismatch=mismatch;else delete item.locationMismatch;
   save();
  }else done++;
 }
 afterLookup();
 const points=[{name:'Start',address:state.start,...endpoints[0]},...selected,{name:'Finish',address:state.end,...endpoints[1]}];
 if(!points.every(validCoordinates))throw Error('One or more pins have invalid coordinates. Verify addresses or reposition a pin.');
 for(const item of selected)if(item.locationMismatch&&!item.approved)mismatches.push(`${item.name}: ${item.locationMismatch}`);
 if(points.some(p=>p.ambiguous))status('Some addresses have multiple matches. Check the mapped locations and use full city/state addresses or adjust their pins.','error');
 else if(mismatches.length)status(`Check ${mismatches.length===1?'this pin':'these pins'} before driving — ${mismatches.join('; ')}.`,'error');
 return points;
}
