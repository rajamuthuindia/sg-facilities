"use client";

import { MapPin, Navigation } from "lucide-react";
import styles from "./FacilityBottomSheet.module.css";

export default function FacilityBottomSheet({ facility, onClose }) {
    if (!facility) return null;

    const handleDirections = () => {
        if (!facility.lat || !facility.lng) return;

        const lat = facility.lat;
        const lng = facility.lng;

        // Check if device is iOS or Mac
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;

        let url;
        if (isIOS || isMac) {
            // Apple Maps
            url = `http://maps.apple.com/?daddr=${lat},${lng}`;
        } else {
            // Google Maps
            url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
        }

        window.open(url, '_blank');
    };

    return (
        <div className={`${styles.bottomSheet} glass-panel`}>
            <button className={styles.closeHandle} onClick={onClose} aria-label="Close details" />

            <div className={styles.content}>
                <div className={styles.header}>
                    <div className={styles.iconWrapper}>
                        <MapPin size={24} color="white" />
                    </div>
                    <div className={styles.titleSection}>
                        <h2 className={styles.title}>{facility.name || "Unknown Facility"}</h2>
                        <p className={styles.type}>{facility.type || "Facility"}</p>
                    </div>
                </div>

                {facility.address && (
                    <div className={styles.detailsRow}>
                        <p className={styles.address}>{facility.address}</p>
                    </div>
                )}

                <button className={styles.directionsBtn} onClick={handleDirections}>
                    <Navigation size={18} />
                    <span>Get Directions</span>
                </button>
            </div>
        </div>
    );
}
