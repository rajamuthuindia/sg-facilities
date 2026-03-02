"use client";

import { Loader2 } from "lucide-react";
import styles from "./MapSearch.module.css";

export default function MapSearch({
    isLoading,
    facilityCount,
    themes,
    activeThemes,
    onToggleTheme,
    loadedThemes,
}) {
    return (
        <div className={styles.container}>
            {/* Status badge */}
            <div className={styles.statusRow}>
                {isLoading
                    ? <span className={styles.badge}><Loader2 size={11} className={styles.spinner} /> Loading...</span>
                    : facilityCount > 0 && <span className={styles.badge}>{facilityCount} locations</span>
                }
            </div>

            {/* Theme Filter Chips */}
            <div className={styles.chipsRow}>
                {themes.map(t => {
                    const isActive = activeThemes.has(t.queryName);
                    const isLoaded = loadedThemes.has(t.queryName);
                    return (
                        <button
                            key={t.queryName}
                            onClick={() => onToggleTheme(t.queryName)}
                            className={`${styles.chip} ${isActive ? styles.chipActive : ""}`}
                            style={isActive ? { borderColor: t.color, background: t.color + "22", color: t.color } : {}}
                        >
                            <span>{t.emoji}</span>
                            <span>{t.label}</span>
                            {!isLoaded && isActive && <Loader2 size={10} className={styles.spinner} />}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
