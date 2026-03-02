"use client";

import { Loader2, Search } from "lucide-react";
import styles from "./MapSearch.module.css";

export default function MapSearch({
    isLoading,
    facilityCount,
    searchQuery,
    onSearch,
    themes,
    activeThemes,
    onToggleTheme,
    loadedThemes,
}) {
    return (
        <div className={styles.container}>
            {/* Search Bar */}
            <div className={`glass-panel ${styles.searchBar}`}>
                {isLoading
                    ? <Loader2 size={18} color="var(--primary-color)" className={styles.spinner} />
                    : <Search size={18} color="var(--text-secondary)" />
                }
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearch(e.target.value)}
                    placeholder="Search by name or address..."
                    className={styles.searchInput}
                />
                {facilityCount > 0 && (
                    <span className={styles.badge}>{facilityCount}</span>
                )}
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
