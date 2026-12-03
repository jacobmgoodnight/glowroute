/** Address lookup providers and straight-line distance helpers, extracted from app.js.
 * Behavior is unchanged: Census (approximate, street-interpolated) is tried first for house
 * numbers; callers fall back to OpenStreetMap Nominatim. Results are never auto-approved. */
import {fetchJson} from './routing.mjs';

/** Parse Nominatim search JSON. More than one hit is flagged so the UI asks for pin review. */
export function parseNominatim(results, address) {
 if(!Array.isArray(results)||!results.length)throw Error(`Address not found: ${address}`);
 const p=results[0];
 return {lat:Number(p.lat),lon:Number(p.lon),source:'OpenStreetMap',display:p.display_name,ambiguous:results.length>1};
}
export async function lookupNominatim(address, signal, {fetchImpl}={}) {
 const params=new URLSearchParams({q:address,format:'jsonv2',limit:'2',addressdetails:'1'});
 return parseNominatim(await fetchJson(`https://nominatim.openstreetmap.org/search?${params}`,{signal,fetchImpl}),address);
}

/** Census returns x = longitude and y = latitude. */
export function parseCensus(result) {
 const hit=result?.result?.addressMatches?.[0];
 if(!hit?.coordinates)throw Error('No Census match');
 return {lat:Number(hit.coordinates.y),lon:Number(hit.coordinates.x),source:'Census (approximate)',display:hit.matchedAddress};
}
let censusCounter=0;
export async function lookupCensus(address, signal, {doc=globalThis.document, win=globalThis.window, timeoutMs=4500}={}) {
 // Census does not allow cross-origin fetch. Its officially documented JSONP option works from static GitHub Pages.
 // Coordinates are often street-interpolated and must be treated as approximate.
 const callback=`__glowCensus_${Date.now()}_${++censusCounter}`;
 const params=new URLSearchParams({address,benchmark:'Public_AR_Current',format:'jsonp',callback});
 const result=await new Promise((resolve,reject)=>{
   const script=doc.createElement('script');let settled=false;
   const cleanup=()=>{clearTimeout(timer);script.remove();delete win[callback];signal?.removeEventListener('abort',cancel);};
   const finish=(error,data)=>{if(settled)return;settled=true;cleanup();if(error)reject(error);else resolve(data);};
   const timer=setTimeout(()=>finish(new Error('Census timed out')),timeoutMs);
   const cancel=()=>finish(signal.reason);signal?.addEventListener('abort',cancel,{once:true});
   if(signal?.aborted){cancel();return;}
   win[callback]=data=>finish(null,data);
   script.onerror=()=>finish(new Error('Census unavailable'));
   script.src=`https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?${params}`;
   doc.head.appendChild(script);
 });
 return parseCensus(result);
}
/** Census is only useful for house-level addresses; landmarks and towns go to Nominatim. */
export const prefersCensus=(address,house)=>Boolean(house)&&/\d/.test(address);

export function haversine(a,b){const R=6371000;const rad=x=>x*Math.PI/180;const dlat=rad(b.lat-a.lat),dlon=rad(b.lon-a.lon);const q=Math.sin(dlat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dlon/2)**2;return 2*R*Math.asin(Math.sqrt(q));}
export function straightMatrix(points){return points.map(a=>points.map(b=>haversine(a,b)));}
export const miles=meters=>`${(meters/1609.344).toFixed(1)} mi`;
export const minutes=seconds=>`${Math.round(seconds/60)} min`;

const ZIP=/\b(\d{5})(?:-\d{4})?\b/g;
const lastZip=text=>[...String(text||'').matchAll(ZIP)].map(m=>m[1]).at(-1)||null;
const STATE_OR_ZIP=/^(?:[A-Za-z]{2}|[A-Za-z .]+)?\s*\d{5}(?:-\d{4})?$|^[A-Za-z]{2}$|^(?:usa|us|united states)$/i;
/** The town in "street, town, ST 12345" style input, if one is clearly given. */
export function enteredTown(address){
 const parts=String(address||'').split(',').map(p=>p.trim()).filter(Boolean);
 if(parts.length<2||!/\d/.test(parts[0]))return null;
 const town=parts[1];
 return town&&!STATE_OR_ZIP.test(town)&&!/\d/.test(town)?town:null;
}
/** Compare a lookup result with the town/ZIP the user typed. Returns a short reason when the
 * match is probably in the wrong place, or null. Coordinates-only and manual inputs never warn. */
export function locationMismatch(address, result){
 const found=String(result?.display||'');
 if(!found||!/\d/.test(String(address||'')))return null;
 const zip=lastZip(address.split(',').slice(1).join(',')),foundZip=lastZip(found);
 if(zip&&foundZip&&zip!==foundZip)return `ZIP ${zip} entered, but the match is in ${foundZip}`;
 const town=enteredTown(address);
 if(town&&!found.toLowerCase().includes(town.toLowerCase()))return `"${town}" entered, but the match is not in ${town}`;
 return null;
}
