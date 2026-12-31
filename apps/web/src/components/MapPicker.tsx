import React, { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { LocateFixed, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';

// Fix Leaflet default marker icon URLs cleanly without local FS paths
const defaultIcon = L.divIcon({
  className: 'custom-pin',
  html: `<div style="width:22px;height:22px;border-radius:50%;background:#8957FF;border:3px solid #FFFFFF;box-shadow:0 2px 8px rgba(45,27,105,0.45);"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

interface MapPickerProps {
  centerLat: number;
  centerLng: number;
  latitude: number | null;
  longitude: number | null;
  onSelect: (lat: number, lng: number, consent: boolean) => void;
}

const ClickHandler: React.FC<{ onPick: (lat: number, lng: number) => void }> = ({ onPick }) => {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
};

export const MapPicker: React.FC<MapPickerProps> = ({
  centerLat,
  centerLng,
  latitude,
  longitude,
  onSelect,
}) => {
  const { i18n } = useTranslation();
  const [geoMsg, setGeoMsg] = useState<string>('');
  const [mapCenter, setMapCenter] = useState<[number, number]>([latitude ?? centerLat, longitude ?? centerLng]);

  useEffect(() => {
    if (latitude && longitude) {
      setMapCenter([latitude, longitude]);
    } else {
      setMapCenter([centerLat, centerLng]);
    }
  }, [centerLat, centerLng, latitude, longitude]);

  const requestGps = () => {
    if (!navigator.geolocation) {
      setGeoMsg(
        i18n.language === 'hi'
          ? 'आपके ब्राउज़र में GPS उपलब्ध नहीं है। आप नीचे मैन्युअल पता या मानचित्र पिन चुन सकते हैं।'
          : 'Geolocation is unavailable in this browser. You can use the manual address or adjust the pin.'
      );
      return;
    }
    setGeoMsg(i18n.language === 'hi' ? 'स्थान अनुमति प्रतीक्षित...' : 'Requesting browser location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        onSelect(lat, lng, true);
        setMapCenter([lat, lng]);
        setGeoMsg(i18n.language === 'hi' ? 'GPS स्थान कैप्चर किया गया।' : 'GPS coordinates captured with your consent.');
      },
      () => {
        setGeoMsg(
          i18n.language === 'hi'
            ? 'GPS अनुमति अस्वीकार की गई — आप मानचित्र पर क्लिक करके या बिना GPS के भी शिकायत दर्ज कर सकते हैं।'
            : 'GPS permission declined — click the map to pin manually or submit using only your manual address.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={requestGps}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs font-bold hover:opacity-90 transition"
        >
          <LocateFixed className="w-3.5 h-3.5" />
          <span>{i18n.language === 'hi' ? 'GPS से स्थान प्राप्त करें (वैकल्पिक)' : 'Use GPS Location (Optional)'}</span>
        </button>
        {latitude !== null && longitude !== null && (
          <span className="inline-flex items-center gap-1 text-xs font-mono opacity-80">
            <MapPin className="w-3.5 h-3.5 text-[#E87722]" />
            {latitude}, {longitude}
          </span>
        )}
      </div>

      {geoMsg && <div className="text-xs opacity-75">{geoMsg}</div>}

      <div className="h-56 rounded-xl overflow-hidden border border-[var(--civic-border)] z-0 relative">
        <MapContainer center={mapCenter} zoom={12} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={(lat, lng) => onSelect(lat, lng, true)} />
          {latitude !== null && longitude !== null && <Marker position={[latitude, longitude]} icon={defaultIcon} />}
        </MapContainer>
      </div>
      <p className="text-[11px] opacity-65">
        {i18n.language === 'hi'
          ? 'मानचित्र पर कहीं भी क्लिक करके पिन बदलें, या बिना GPS के केवल मैन्युअल पता भरें।'
          : 'Click anywhere on the map to adjust the pin, or leave blank and rely on manual address.'}
      </p>
    </div>
  );
};
