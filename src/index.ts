import { createMcpExpressApp, requireBearerAuth } from '@modelcontextprotocol/express';
import { toNodeHandler } from '@modelcontextprotocol/node';
import type { McpServerFactory } from '@modelcontextprotocol/server';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import jwt from "jsonwebtoken";
import express from 'express';
import bodyParser from "body-parser";
import cors from "cors";
import helmet from "helmet";

import dotenv from 'dotenv';
import {staticTokenVerifier} from "./TokenVerifier";
import {getTools} from "./Enterprise";

import path from "node:path";
import { fileURLToPath } from "node:url";

// @ts-ignore
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env") });

const PORT = Number(process.env.PORT ?? "3000");
const ALLOWED_HOSTS = process.env.ALLOWED_HOSTS ?? "127.0.0.1";
const JWT_SECRET = process.env.JWT_SECRET ?? "";

const mcpServerUrl = new URL(`http://${ALLOWED_HOSTS}:${PORT}/mcp`);

const buildServer: McpServerFactory = async ctx => {
    const server = new McpServer({ name: '1C MCP Server', version: '1.0.0' });

    server.registerTool('whoami', { description: 'Returns the authenticated subject.', inputSchema: z.object({}) }, async () => ({
        content: [{ type: 'text', text: `client=${ctx.authInfo?.clientId ?? 'anon'}` }]
    }));

    const content = await getTools<object>("/mcp");

    //{ items: z.too }

    // server.registerTool("tools/list", {description:'sss', inputSchema: z.object({}) }, async () => ({
    //
    // }));
    return server;
};

// Bearer auth is HTTP-layer (no stdio arm). The MCP handler is the canonical
// `createMcpHandler(buildServer)`; the Express auth middleware in front of it
// is the point of this story.
const handler = createMcpHandler(buildServer);

const app = createMcpExpressApp({ host: '0.0.0.0', allowedHosts: [`${ALLOWED_HOSTS}`] }); //allowedHosts: [api.example.com] }

app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.json({
    // verify: (req, res, buf) => {
    //     req.rawBody = buf.toString()
    // },
    limit: '50mb'
}));

app.use(express.json());
app.use(helmet());
app.use(helmet.crossOriginResourcePolicy({ policy: "cross-origin" }));
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({limit: '50mb', extended: true }));
app.use(cors());

// `expectedResource`: only tokens the verifier reports as issued for this server are accepted.
const auth = requireBearerAuth({ verifier: staticTokenVerifier, requiredScopes: ['mcp'], expectedResource: mcpServerUrl });
// `requireBearerAuth` sets `req.auth`; `toNodeHandler` reads it and passes it
// to the factory as `ctx.authInfo`.
const node = toNodeHandler(handler);

app.all('/mcp', auth, (req, res) => void node(req, res, req.body));

// Health endpoint for Container Apps probes
app.get("/health", (_req, res) => {
    res.json({ status: "healthy" });
});
/* default */
app.get("/", async (req, res)=>{
    res.status(200).json({ message: `/ Server is running ${new Date()}` });
});

app.listen(PORT, async () => {
    //console.error(`[server] listening on http://127.0.0.1:${PORT}/mcp`);

    const today = new Date();

    const token = jwt.sign({
        id: process.env.USERNAME,
        pwd:process.env.PASSWORD,
        received: today.toUTCString()
    }, JWT_SECRET, {expiresIn: "10h"});

    const expirationTo = new Date();
    expirationTo.setTime(expirationTo.getTime() + (10 * 60 * 60 * 1000));

    console.log(`MCP server running on http://127.0.0.1:${PORT}/mcp`);
    console.log(`token: ${token}`);
    console.log(`expiration: ${expirationTo.toUTCString()}`);
});