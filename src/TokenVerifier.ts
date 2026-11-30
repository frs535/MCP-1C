import type { OAuthTokenVerifier } from '@modelcontextprotocol/express';
import type { AuthInfo } from '@modelcontextprotocol/server';
import { OAuthError, OAuthErrorCode } from '@modelcontextprotocol/server';
import jwt from "jsonwebtoken";

// Replace with JWT verification, RFC 7662 introspection, etc.
export const staticTokenVerifier: OAuthTokenVerifier = {
    async verifyAccessToken(token): Promise<AuthInfo> {

        const PORT = Number(process.env.PORT ?? "3000");
        const ALOOWED_HOST = process.env.ALOOWED_HOST ?? "127.0.0.1";
        const mcpServerUrl = new URL(`http://${ALOOWED_HOST}:${PORT}/mcp`);

        let user:User;
        try {
            user  = jwt.verify(token, process.env.JWT_SECRET ?? "") as User;
        }
        catch {
            throw new OAuthError(OAuthErrorCode.AccessDenied, 'Unknown verification token');
        }

        if (!user)
            throw new OAuthError(OAuthErrorCode.AccessDenied, 'Unknown verification token');

        // `resource` says which server the token was issued for: the token's `aud` in a real verifier.
        return { token, clientId: user.id, scopes: ['mcp'], expiresAt: user.exp, resource: mcpServerUrl };
    }
};