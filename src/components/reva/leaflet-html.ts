// Halaman Leaflet yang dimuat di WebView. Komunikasi dengan React Native lewat postMessage.
export const LEAFLET_HTML = `<!DOCTYPE html>
<html><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" />
<style>
  html, body, #map { margin: 0; padding: 0; height: 100%; width: 100%; background: #EAF4F5; }
  .pin { width: 26px; height: 26px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
         border: 2px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,.35); position: relative; }
  .pin::after { content: ''; position: absolute; width: 8px; height: 8px; border-radius: 50%; background: #fff; top: 7px; left: 7px; }
  .pin.sel { box-shadow: 0 0 0 5px rgba(12,109,116,.35), 0 2px 6px rgba(0,0,0,.35); }
  .me { width: 16px; height: 16px; border-radius: 50%; background: #2563EB; border: 3px solid #fff; box-shadow: 0 0 0 6px rgba(37,99,235,.25); }
</style>
</head><body>
<div id="map"></div>
<script>
  function post(o) { try { window.ReactNativeWebView.postMessage(JSON.stringify(o)); } catch (e) {} }
</script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<script>
(function () {
  if (typeof L === 'undefined') { post({ t: 'error' }); return; }

  var map = L.map('map', { zoomControl: false }).setView([-7.7956, 110.3695], 14);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  var zoomCtl = L.control.zoom({ position: 'bottomright' }).addTo(map);

  var layer = L.layerGroup().addTo(map);
  var me = null, circle = null, picked = null, mode = 'view', lastKey = null, frozen = false;

  function pinIcon(color, sel) {
    return L.divIcon({
      className: '',
      html: '<div class="pin' + (sel ? ' sel' : '') + '" style="background:' + color + '"></div>',
      iconSize: [26, 26],
      iconAnchor: [13, 31]
    });
  }
  var meIcon = L.divIcon({ className: '', html: '<div class="me"></div>', iconSize: [16, 16], iconAnchor: [8, 8] });

  map.on('click', function (e) {
    if (mode === 'pick') post({ t: 'pick', lat: e.latlng.lat, lng: e.latlng.lng });
    else post({ t: 'mapclick' });
  });

  window.REVA = {
    update: function (p) {
      mode = p.mode || 'view';

      if (p.interactive === false && !frozen) {
        frozen = true;
        map.dragging.disable(); map.touchZoom.disable(); map.doubleClickZoom.disable();
        map.scrollWheelZoom.disable(); map.boxZoom.disable(); map.keyboard.disable();
        map.removeControl(zoomCtl);
      }

      layer.clearLayers();
      var pts = [];
      (p.markers || []).forEach(function (m) {
        var color = m.status === 'resolved' ? '#9AA9AB' : (m.type === 'lost' ? '#E5645B' : '#14AEB9');
        var mk = L.marker([m.lat, m.lng], { icon: pinIcon(color, m.selected), zIndexOffset: m.selected ? 1000 : 0 }).addTo(layer);
        mk.on('click', function () { post({ t: 'marker', id: m.id }); });
        pts.push([m.lat, m.lng]);
      });
      (p.lines || []).forEach(function (l) {
        L.polyline([[l.from.lat, l.from.lng], [l.to.lat, l.to.lng]], { color: '#0C6D74', weight: 3, dashArray: '6 8' }).addTo(layer);
      });

      if (me) { map.removeLayer(me); me = null; }
      if (circle) { map.removeLayer(circle); circle = null; }
      if (p.user) {
        me = L.marker([p.user.lat, p.user.lng], { icon: meIcon, interactive: false }).addTo(map);
        if (p.radius) {
          circle = L.circle([p.user.lat, p.user.lng], {
            radius: p.radius, color: '#14AEB9', weight: 1.5, fillColor: '#14AEB9', fillOpacity: 0.08
          }).addTo(map);
        }
      }

      if (picked) { map.removeLayer(picked); picked = null; }
      if (p.picked) {
        picked = L.marker([p.picked.lat, p.picked.lng], { icon: pinIcon('#0C6D74'), interactive: false }).addTo(map);
      }

      if (p.view && p.view.key !== lastKey) {
        lastKey = p.view.key;
        if (p.view.fitMarkers && pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [45, 45], maxZoom: 17 });
        else if (p.view.fitRadius && circle) map.fitBounds(circle.getBounds(), { padding: [20, 20] });
        else map.setView([p.view.lat, p.view.lng], p.view.zoom || 15);
      }
    }
  };

  setTimeout(function () { map.invalidateSize(); }, 300);
  post({ t: 'ready' });
})();
</script>
</body></html>`;
