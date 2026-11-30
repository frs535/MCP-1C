// client.ts
const BASE_URL = process.env.ONEC_URL ?? "http://localhost/mybase/hs/api";
const USER = process.env.ONEC_USER ?? "";
const PASS = process.env.ONEC_PASS ?? "";

// 1C expects UTF-8 credentials, so encode with Buffer, not btoa
const authHeader =
    "Basic " + Buffer.from(`${USER}:${PASS}`, "utf8").toString("base64");

export async function call1C<T>(
    path: string,
    method: "GET" | "POST" = "GET",
    body?: unknown
): Promise<T> {
    const res = await fetch(`${BASE_URL}${path}`, {
        method,
        headers: {
            Authorization: authHeader,
            Accept: "application/json",
            ...(body ? { "Content-Type": "application/json; charset=utf-8" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(30_000),
    });

    if (!res.ok) {
        const text = await res.text();
        throw new Error(`1C HTTP ${res.status}: ${text}`);
    }
    return (await res.json()) as T;
}

// usage
const data = await call1C<{ items: unknown[] }>("/catalog/products");
console.log(data);