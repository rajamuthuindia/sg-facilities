"use client";

import dynamic from "next/dynamic";
import styles from "./page.module.css";

// Dynamically import the map because react-leaflet requires the window object
const Map = dynamic(() => import("@/components/Map"), {
  ssr: false,
  loading: () => <div className={styles.loadingScreen}>Loading Map...</div>
});

export default function Home() {
  return (
    <main className={styles.mainContainer}>
      <Map />
    </main>
  );
}
