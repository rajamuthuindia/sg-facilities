import { NextResponse } from "next/server";

// In-memory cache for token
let cachedToken = null;
let tokenExpiry = null;

async function getValidToken() {
    const now = Date.now();

    if (cachedToken && tokenExpiry && now < tokenExpiry - 300000) {
        return cachedToken;
    }

    const email = process.env.ONEMAP_EMAIL;
    const password = process.env.ONEMAP_PASSWORD;

    if (!email || !password) {
        throw new Error("Missing OneMap credentials in environment variables.");
    }

    const response = await fetch("https://www.onemap.gov.sg/api/auth/post/getToken", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
        throw new Error(`Failed to fetch auth token: ${response.status}`);
    }

    const data = await response.json();

    if (!data.access_token) {
        throw new Error("Invalid auth response from OneMap.");
    }

    cachedToken = data.access_token;
    tokenExpiry = parseInt(data.expiry_timestamp) * 1000;
    return cachedToken;
}

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const theme = searchParams.get("theme");

        if (!theme) {
            return NextResponse.json({ error: "Theme parameter is required" }, { status: 400 });
        }

        const token = await getValidToken();

        const url = `https://www.onemap.gov.sg/api/public/themesvc/retrieveTheme?queryName=${theme}`;

        const response = await fetch(url, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
            },
            cache: "no-store",
        });

        const text = await response.text();

        let mapData;
        try {
            mapData = JSON.parse(text);
        } catch {
            return NextResponse.json({ error: "Failed to parse OneMap response", raw: text.slice(0, 200) }, { status: 500 });
        }

        // OneMap returns json with "error" key if theme is not found
        if (mapData.error) {
            return NextResponse.json({ error: mapData.error, theme }, { status: 404 });
        }

        return NextResponse.json(mapData);
    } catch (error) {
        console.error("Facilities API Error:", error.message);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
