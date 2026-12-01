import * as z from 'zod/v4';

const BASE_URL = process.env.URL1C ?? "";
const USER = process.env.USERNAME ?? "";
const PASS = process.env.PASSWORD ?? "";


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

export async function getTools<T>(
    path: string,
): Promise<object> {

    const body={
        "id":1,
        "jsonrpc":"2.0",
        "method":"tools/list"
    };

    const BASE_URL = process.env.URL1C ?? "";
    const USER = process.env.USERNAME ?? "";
    const PASS = process.env.PASSWORD ?? "";

    const authHeader =
        "Basic " + Buffer.from(`${USER}:${PASS}`, "utf8").toString("base64");

    const res = await fetch(`${BASE_URL}${path}`, {
        method: "POST",
        headers: {
            Authorization: authHeader,
            Accept: "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
    });

    if (!res.ok) {
        const text = await res.text();
        throw new Error(`1C HTTP ${res.status}: ${text}`);
    }
    return (await res.json()) as object;
}

// usage
// const data = await call1C<{ items: unknown[] }>("/catalog/products");
// console.log(data);