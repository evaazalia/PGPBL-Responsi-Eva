import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { LEAFLET_HTML } from '@/components/reva/leaflet-html';
import { Reva } from '@/constants/reva-theme';
import type { Coords } from '@/lib/geo';

export type MapMarker = { id: string; lat: number; lng: number; type: 'lost' | 'found'; status: 'open' | 'resolved'; selected?: boolean };
export type MapView = { key: number; lat: number; lng: number; zoom?: number; fitRadius?: boolean; fitMarkers?: boolean };

type Props = {
  markers?: MapMarker[];
  lines?: { from: Coords; to: Coords }[];
  user?: Coords | null;
  radiusM?: number | null;
  picked?: Coords | null;
  mode?: 'view' | 'pick';
  interactive?: boolean;
  view?: MapView;
  onMarkerPress?: (id: string) => void;
  onMapPress?: () => void;
  onPick?: (c: Coords) => void;
  style?: StyleProp<ViewStyle>;
};

export function LeafletMap({ markers = [], lines = [], user, radiusM, picked, mode = 'view', interactive = true, view, onMarkerPress, onMapPress, onPick, style }: Props) {
  const ref = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const payload = useMemo(
    () =>
      JSON.stringify({
        mode,
        interactive,
        markers,
        lines: lines.map((l) => ({ from: { lat: l.from.latitude, lng: l.from.longitude }, to: { lat: l.to.latitude, lng: l.to.longitude } })),
        user: user ? { lat: user.latitude, lng: user.longitude } : null,
        radius: radiusM ?? null,
        picked: picked ? { lat: picked.latitude, lng: picked.longitude } : null,
        view: view ?? null,
      }),
    [markers, lines, user, radiusM, picked, mode, interactive, view],
  );

  useEffect(() => {
    if (ready) ref.current?.injectJavaScript(`window.REVA && window.REVA.update(${payload}); true;`);
  }, [ready, payload]);

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const m = JSON.parse(e.nativeEvent.data);
      if (m.t === 'ready') setReady(true);
      else if (m.t === 'error') setFailed(true);
      else if (m.t === 'marker') onMarkerPress?.(m.id);
      else if (m.t === 'mapclick') onMapPress?.();
      else if (m.t === 'pick') onPick?.({ latitude: m.lat, longitude: m.lng });
    } catch {}
  };

  const body = (
    <View style={[s.wrap, style]}>
      <WebView
        ref={ref}
        originWhitelist={['*']}
        source={{ html: LEAFLET_HTML, baseUrl: 'https://reva.app/' }}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="always"
        setSupportMultipleWindows={false}
        scrollEnabled={false}
        overScrollMode="never"
        onMessage={onMessage}
        onError={() => { setFailed(true); }}
        style={{ flex: 1, backgroundColor: Reva.soft }}
      />
      {failed && (
        <View style={s.failed}>
          <Text style={{ fontSize: 28 }}>📡</Text>
          <Text style={s.failedText}>Peta belum bisa dimuat. Pastikan HP terhubung ke internet.</Text>
        </View>
      )}
    </View>
  );

  // peta kecil non-interaktif: biarkan sentuhan diteruskan ke ScrollView di belakangnya
  return interactive ? body : <View pointerEvents="none">{body}</View>;
}

const s = StyleSheet.create({
  wrap: { flex: 1, overflow: 'hidden', backgroundColor: Reva.soft },
  failed: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: Reva.soft, padding: 24, gap: 8 },
  failedText: { color: Reva.textSecondary, textAlign: 'center' },
});
