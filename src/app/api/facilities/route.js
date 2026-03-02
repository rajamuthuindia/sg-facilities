import { NextResponse } from "next/server";

// In-memory cache for token
let cachedToken = null;
let tokenExpiry = null;

async function getValidToken() {
    const now = Date.now();

    // If token exists and is not expired (buffer of 5 mins)
    if (cachedToken && tokenExpiry && now < tokenExpiry - 300000) {
        return cachedToken;
    }

    const email = process.env.ONEMAP_EMAIL;
    const password = process.env.ONEMAP_PASSWORD;

    if (!email || !password) {
        throw new Error("Missing OneMap credentials in environment variables.");
    }

    try {
        const response = await fetch("https://www.onemap.gov.sg/api/auth/post/getToken", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ email, password }),
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch auth token: ${response.status}`);
        }

        const data = await response.json();

        if (data.access_token) {
            cachedToken = data.access_token;
            // Convert expiry from string (unix timestamp in seconds) to milliseconds
            tokenExpiry = parseInt(data.expiry_timestamp) * 1000;
            return cachedToken;
        } else {
            throw new Error("Invalid format in auth response.");
        }
    } catch (error) {
        console.error("Auth Token Fetch Error:", error);
        throw error;
    }
}

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const theme = searchParams.get("theme");

        if (!theme) {
            return NextResponse.json({ error: "Theme parameter is required" }, { status: 400 });
        }

        const token = await getValidToken();

        // The OneMap API requires extents for retrieveTheme
        // Using extents that cover all of Singapore
        const extents = "1.156,103.605,1.483,104.085";

        // Using getAllThemesInfo allows us to retrieve all data points for a specific theme or all themes
        const url = `https://www.onemap.gov.sg/api/public/themesvc/getAllThemesInfo?queryName=${theme}`;

        const response = await fetch(url, {
            headers: {
                Authorization: `Bearer ${token}`,
            },
            // Ensure we don't cache aggressively at the Next.js edge for dynamic user requests
            cache: "no-store"
        });

        if (!response.ok) {
            return NextResponse.json(
                { error: `OneMap API responded with status: ${response.status}` },
                { status: response.status }
            );
        }

        const mapData = await response.json();
        return NextResponse.json(mapData);
    } catch (error) {
        console.error("Facilities API Error:", error.message);
        return NextResponse.json({ error: "Failed to fetch map data" }, { status: 500 });
    }
}
