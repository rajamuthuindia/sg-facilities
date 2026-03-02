"use client";

import { useState, useEffect, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Circle, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import MapSearch from "./MapSearch";
import FacilityBottomSheet from "./FacilityBottomSheet";
import { Locate } from "lucide-react";

// Confirmed valid queryNames from OneMap retrieveTheme API
export const THEMES = [
    { queryName: "ssot_hawkercentres", label: "Hawker Centre", color: "#f59e0b", emoji: "🍜" },
    { queryName: "nparks_parks", label: "Park", color: "#10b981", emoji: "🌳" },
    { queryName: "communityclubs", label: "Community Club", color: "#8b5cf6", emoji: "🏫" },
    { queryName: "libraries", label: "Library", color: "#3b82f6", emoji: "📚" },
    { queryName: "museum", label: "Museum", color: "#ec4899", emoji: "🏛️" },
    { queryName: "sportsg_sport_facilities", label: "Sports Facility", color: "#06b6d4", emoji: "🏅" },
    { queryName: "vaccination_polyclinics", label: "Polyclinic", color: "#ef4444", emoji: "🏥" },
];

const getIconForColor = (color) => new L.DivIcon({
    html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 40" width="32" height="40">
    <path d="M16 0C7.163 0 0 7.163 0 16c0 10 16 24 16 24s16-14 16-24C32 7.163 24.837 0 16 0z" fill="${color}"/>
    <circle cx="16" cy="16" r="7" fill="white"/>
  </svg>`,
    className: "",
    iconSize: [32, 40],
    iconAnchor: [16, 40],
    popupAnchor: [0, -40],
});

const myLocationIcon = new L.DivIcon({
    html: `<div style="
    width: 18px; height: 18px;
    background: #2563eb;
    border: 3px solid white;
    border-radius: 50%;
    box-shadow: 0 0 0 4px rgba(37,99,235,0.3);
  "></div>`,
    className: "",
    iconSize: [18, 18],
    iconAnchor: [9, 9],
});

function MapController({ center, zoom }) {
    const map = useMap();
    useEffect(() => {
        if (center) {
            map.setView(center, zoom || map.getZoom(), { animate: true, duration: 0.8 });
        }
    }, [center, zoom, map]);
    return null;
}

export default function Map() {
    const sgCenter = [1.3521, 103.8198];
    const [allFacilities, setAllFacilities] = useState({});   // keyed by queryName
    const [activeThemes, setActiveThemes] = useState(new Set(THEMES.map(t => t.queryName)));
    const [loadedThemes, setLoadedThemes] = useState(new Set());
    const [loadingThemes, setLoadingThemes] = useState(new Set());
    const [selectedFacility, setSelectedFacility] = useState(null);
    const [mapCenter, setMapCenter] = useState(null);
    const [mapZoom, setMapZoom] = useState(null);
    const [userLocation, setUserLocation] = useState(null);
    const [locating, setLocating] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => {
        goToCurrentLocation(true);
        // Load all themes on mount
        THEMES.forEach(t => fetchTheme(t.queryName));
    }, []);

    const goToCurrentLocation = useCallback((silent = false) => {
        if (!navigator.geolocation) return;
        if (!silent) setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const { latitude, longitude } = pos.coords;
                setUserLocation([latitude, longitude]);
                setMapCenter([latitude, longitude]);
                setMapZoom(15);
                if (!silent) setLocating(false);
            },
            () => { if (!silent) setLocating(false); },
            { enableHighAccuracy: true, timeout: 8000 }
        );
    }, []);

    const parseThemeData = (data, queryName) => {
        if (!data.SrchResults || data.SrchResults.length < 2) return [];
        return data.SrchResults.slice(1)
            .filter(item => item.LatLng)
            .map(item => {
                const [lat, lng] = item.LatLng.split(",").map(parseFloat);
                if (isNaN(lat) || isNaN(lng)) return null;
                const themeConfig = THEMES.find(t => t.queryName === queryName);
                return {
                    id: `${queryName}-${item.NAME}-${lat}-${lng}`,
                    name: item.NAME || "Unknown",
                    type: themeConfig?.label || queryName,
                    color: themeConfig?.color || "#2563eb",
                    queryName,
                    lat, lng,
                    address: [item.ADDRESSBLOCKHOUSENUMBER, item.ADDRESSSTREETNAME]
                        .filter(Boolean).join(" ") || item.DESCRIPTION || "",
                };
            })
            .filter(Boolean);
    };

    const fetchTheme = async (queryName) => {
        if (loadedThemes.has(queryName) || loadingThemes.has(queryName)) return;
        setLoadingThemes(prev => new Set([...prev, queryName]));
        try {
            const res = await fetch(`/api/facilities?theme=${queryName}`);
            const data = await res.json();
            const facilities = parseThemeData(data, queryName);
            setAllFacilities(prev => ({ ...prev, [queryName]: facilities }));
            setLoadedThemes(prev => new Set([...prev, queryName]));
        } catch {
            setAllFacilities(prev => ({ ...prev, [queryName]: [] }));
        }
        setLoadingThemes(prev => { const s = new Set(prev); s.delete(queryName); return s; });
    };

    const toggleTheme = (queryName) => {
        setActiveThemes(prev => {
            const next = new Set(prev);
            if (next.has(queryName)) {
                next.delete(queryName);
            } else {
                next.add(queryName);
                fetchTheme(queryName);
            }
            return next;
        });
    };

    // Compute visible markers
    const visibleFacilities = Object.entries(allFacilities)
        .filter(([queryName]) => activeThemes.has(queryName))
        .flatMap(([, facs]) => facs)
        .filter(fac => {
            if (!searchQuery) return true;
            const q = searchQuery.toLowerCase();
            return fac.name.toLowerCase().includes(q) || fac.address.toLowerCase().includes(q) || fac.type.toLowerCase().includes(q);
        });

    const totalLoaded = Object.values(allFacilities).flat().length;
    const isLoading = loadingThemes.size > 0;

    return (
        <div style={{ position: "relative", width: "100%", height: "100%" }}>
            <MapSearch
                isLoading={isLoading}
                facilityCount={visibleFacilities.length}
                searchQuery={searchQuery}
                onSearch={setSearchQuery}
                themes={THEMES}
                activeThemes={activeThemes}
                onToggleTheme={toggleTheme}
                loadedThemes={loadedThemes}
            />

            {/* Current Location Button */}
            <button
                onClick={() => goToCurrentLocation(false)}
                aria-label="Go to my location"
                style={{
                    position: "absolute",
                    bottom: "2rem",
                    right: "1.5rem",
                    zIndex: 1000,
                    width: "52px",
                    height: "52px",
                    borderRadius: "50%",
                    border: "none",
                    background: "var(--glass-bg)",
                    backdropFilter: "blur(12px)",
                    WebkitBackdropFilter: "blur(12px)",
                    boxShadow: "var(--shadow-lg)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "transform 0.2s",
                    color: locating ? "var(--primary-color)" : "var(--text-primary)",
                }}
                onMouseEnter={e => e.currentTarget.style.transform = "scale(1.1)"}
                onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
            >
                <Locate size={22} style={locating ? { animation: "spin 1s linear infinite" } : {}} />
            </button>

            <MapContainer
                center={sgCenter}
                zoom={12}
                zoomControl={false}
                style={{ height: "100%", width: "100%" }}
            >
                <MapController center={mapCenter} zoom={mapZoom} />
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                />

                {userLocation && (
                    <>
                        <Circle
                            center={userLocation}
                            radius={100}
                            pathOptions={{ color: "#2563eb", fillColor: "#2563eb", fillOpacity: 0.1, weight: 1 }}
                        />
                        <Marker position={userLocation} icon={myLocationIcon} />
                    </>
                )}

                {visibleFacilities.map((fac) => (
                    <Marker
                        key={fac.id}
                        position={[fac.lat, fac.lng]}
                        icon={getIconForColor(fac.color)}
                        eventHandlers={{ click: () => { setSelectedFacility(fac); setMapCenter([fac.lat, fac.lng]); setMapZoom(null); } }}
                    />
                ))}
            </MapContainer>

            {selectedFacility && (
                <FacilityBottomSheet
                    facility={selectedFacility}
                    onClose={() => setSelectedFacility(null)}
                />
            )}
        </div>
    );
}
