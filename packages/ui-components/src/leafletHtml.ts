// The page inside the map box: Leaflet 1.9.4 with OpenStreetMap tiles, the same map library as web (origin/main app/package.json, ac13c7ab).
// It tells the app when the map starts to move and where its centre rests; the app tells it where to go.
// ponytail: Leaflet and the tiles come from the internet (unpkg, tile.openstreetmap.org); with no network the box stays plain.
// Upgrade: ship Leaflet inside the app and use the tile address the web build uses (VITE_MAP_TILES).
export const leafletHtml = (lat: number, lng: number, zoom = 17): string => `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>html,body,#m{height:100%;margin:0;background:#E4E6D9}</style></head><body><div id="m"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
var send=function(o){var s=JSON.stringify(o);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else parent.postMessage(s,"*");};
var map=L.map("m",{zoomControl:false,attributionControl:false}).setView([${lat},${lng}],${zoom});
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19}).addTo(map);
var quiet=false;
map.on("movestart",function(){if(!quiet)send({t:"start"});});
map.on("moveend",function(){if(quiet){quiet=false;return;}var c=map.getCenter();send({t:"move",lat:c.lat,lng:c.lng});});
window.goTo=function(lat,lng){var c=map.getCenter();if(Math.abs(c.lat-lat)<1e-6&&Math.abs(c.lng-lng)<1e-6)return;quiet=true;map.setView([lat,lng],map.getZoom(),{animate:false});quiet=false;};
var hear=function(e){try{var d=JSON.parse(e.data);if(d.t==="go")window.goTo(d.lat,d.lng);}catch(x){}};
window.addEventListener("message",hear);document.addEventListener("message",hear);
</script></body></html>`;

export type MapSays = { t: "start" } | { t: "move"; lat: number; lng: number };
export const readSays = (data: unknown): MapSays | null => {
  try {
    const d = typeof data === "string" ? JSON.parse(data) : null;
    if (d?.t === "start") return { t: "start" };
    return d?.t === "move" && Number.isFinite(d.lat) && Number.isFinite(d.lng) ? { t: "move", lat: d.lat, lng: d.lng } : null;
  } catch { return null; }
};
/** `zoom`: the first zoom (web: 17 for a known place, 12 for a city). */
export interface LeafletMapProps { center: { lat: number; lng: number }; zoom?: number; onStart?: () => void; onMove: (at: { lat: number; lng: number }) => void }
