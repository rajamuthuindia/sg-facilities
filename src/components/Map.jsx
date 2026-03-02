"use client";

import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import MapSearch from "./MapSearch";
import FacilityBottomSheet from "./FacilityBottomSheet";

// Custom icons based on theme
const getIconForTheme = (theme) => {
    let color = "#2563eb"; // default blue

    if (theme === "hawker_centres") color = "#f59e0b"; // orange
    if (theme === "park_facilities" || theme === "nationalparks") color = "#10b981"; // green
    if (theme === "mrt_stations") color = "#ef4444"; // red
    if (theme === "libraries") color = "#8b5cf6"; // purple

    const svgIcon = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
      <circle cx="12" cy="10" r="3"></circle>
    </svg>`;

    return new L.DivIcon({
        html: svgIcon,
        className: "custom-leaflet-icon",
        iconSize: [32, 32],
        iconAnchor: [16, 32],
    });
};

function MapController({ center, zoom }) {
    const map = useMap();
    useEffect(() => {
        if (center) {
            map.setView(center, zoom || map.getZoom(), {
                animate: true,
                duration: 1
            });
        }
    }, [center, zoom, map]);
    return null;
}

export default function Map() {
    const sgCenter = [1.3521, 103.8198];
    const [facilities, setFacilities] = useState([]);
    const [selectedFacility, setSelectedFacility] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [mapCenter, setMapCenter] = useState(sgCenter);

    const themesToLoad = [
        "hawker_centres", "mrt_stations", "park_facilities",
        "libraries", "communityclubs", "museum", "swimming_pools", "polyclinics"
    ];

    useEffect(() => {
        loadInitialData();
    }, []);

    const fetchThemeData = async (theme) => {
        try {
            const res = await fetch(`/api/facilities?theme=${theme}`);
            if (!res.ok) return [];
            const data = await res.json();

            // Parse Onemap response structure
            if (data && data.SrchResults && data.SrchResults.length > 0) {
                // First item is often metadata
                const items = data.SrchResults.slice(1).map(item => {
                    // Normalize coordinates depending on Onemap's exact response structure
                    const lat = parseFloat(item.LatLng?.split(',')[0] || item.Y || item.LATITUDE);
                    const lng = parseFloat(item.LatLng?.split(',')[1] || item.X || item.LONGITUDE);

                    return {
                        id: item.NAME || `${lat}-${lng}`,
                        name: item.NAME || item.DESCRIPTION || "Unknown Facility",
                        type: theme.replace('_', ' '),
                        lat,
                        lng,
                        address: item.ADDRESSSTREETNAME || item.ADDRESS || item.BLK_NO,
                        itemData: item
                    };
                }).filter(f => !isNaN(f.lat) && !isNaN(f.lng));

                return items;
            }
            return [];
        } catch (e) {
            console.error(`Error loading theme ${theme}:`, e);
            return [];
        }
    };

    const loadInitialData = async () => {
        setIsLoading(true);
        // Load a few essential themes first so app is fast
        const initialThemes = ["hawker_centres", "park_facilities", "polyclinics"];

        let allData = [];
        for (const theme of initialThemes) {
            const data = await fetchThemeData(theme);
            allData = [...allData, ...data];
        }

        setFacilities(allData);
        setIsLoading(false);
    };

    const handleSearch = async (query) => {
        if (!query) return;
        setIsLoading(true);

        // In a real app we might call a search API, but here we can just 
        // fetch a specific theme or filter existing data
        // Let's check if the query matches a theme
        const matchingTheme = themesToLoad.find(t => t.includes(query.toLowerCase().replace(' ', '_')));

        if (matchingTheme) {
            const data = await fetchThemeData(matchingTheme);
            setFacilities(data);
            if (data.length > 0) {
                setMapCenter([data[0].lat, data[0].lng]);
            }
        } else {
            // Filter existing
            const filtered = facilities.filter(f =>
                f.name.toLowerCase().includes(query.toLowerCase()) ||
                f.type.toLowerCase().includes(query.toLowerCase())
            );
            if (filtered.length > 0) {
                setFacilities(filtered);
                setMapCenter([filtered[0].lat, filtered[0].lng]);
            }
        }

        setIsLoading(false);
    };

    const handleMarkerClick = (facility) => {
        setSelectedFacility(facility);
        setMapCenter([facility.lat, facility.lng]);
    };

    return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <MapSearch onSearch={handleSearch} />

            {isLoading && (
                <div style={{
                    position: 'absolute', top: '5rem', left: '50%', transform: 'translateX(-50%)',
                    zIndex: 1000, background: 'var(--primary-color)', color: 'white',
                    padding: '0.5rem 1rem', borderRadius: '20px', fontSize: '0.875rem', fontWeight: 600,
                    boxShadow: 'var(--shadow-md)'
                }}>
                    Loading facilities...
                </div>
            )}

            <MapContainer center={sgCenter} zoom={12} zoomControl={false} style={{ height: "100%", width: "100%" }}>
                <MapController center={mapCenter} />
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                />

                {facilities.map((fac, i) => (
                    <Marker
                        key={`${fac.id}-${i}`}
                        position={[fac.lat, fac.lng]}
                        icon={getIconForTheme(fac.type.replace(' ', '_'))}
                        eventHandlers={{
                            click: () => handleMarkerClick(fac),
                        }}
                    />
                ))}
            </MapContainer>

            <FacilityBottomSheet
                facility={selectedFacility}
                onClose={() => setSelectedFacility(null)}
            />
        </div>
    );
}
