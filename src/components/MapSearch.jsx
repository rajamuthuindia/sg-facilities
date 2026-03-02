"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import styles from "./MapSearch.module.css";

export default function MapSearch({ onSearch }) {
    const [query, setQuery] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();
        if (onSearch) {
            onSearch(query);
        }
    };

    return (
        <div className={styles.searchContainer}>
            <form onSubmit={handleSubmit} className="glass-panel" style={{ display: 'flex', alignItems: 'center', padding: '0.5rem 1rem', borderRadius: 'var(--border-radius-lg)' }}>
                <Search size={20} color="var(--text-secondary)" style={{ marginRight: '0.5rem' }} />
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search locations or facilities..."
                    className={styles.searchInput}
                />
            </form>
        </div>
    );
}
