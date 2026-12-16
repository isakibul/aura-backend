import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { JWT } from "next-auth/jwt";

const GATEWAY_API_URL =
  process.env.GATEWAY_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8081/api";

const ACCESS_TOKEN_TTL_MS = 14 * 60 * 1000;
const REFRESH_CACHE_TTL_MS = 10 * 1000;

const inFlightRefreshes = new Map<string, Promise<JWT>>();
const recentRefreshes = new Map<string, { token: JWT; expiresAt: number }>();

async function performRefreshGatewayToken(token: JWT): Promise<JWT> {
  try {
    const res = await fetch(`${GATEWAY_API_URL}/auth/refresh-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: token.refreshToken }),
    });

    if (!res.ok) {
      return { ...token, error: "RefreshAccessTokenError" };
    }

    const data = (await res.json()) as {
      accessToken: string;
      refreshToken: string;
    };

    const refreshed: JWT = {
      ...token,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      accessTokenExpires: Date.now() + ACCESS_TOKEN_TTL_MS,
      error: undefined,
    };

    if (token.refreshToken) {
      recentRefreshes.set(token.refreshToken, {
        token: refreshed,
        expiresAt: Date.now() + REFRESH_CACHE_TTL_MS,
      });
    }

    return refreshed;
  } catch {
    return { ...token, error: "RefreshAccessTokenError" };
  }
}

async function refreshGatewayToken(token: JWT): Promise<JWT> {
  const key = token.refreshToken;
  if (!key) {
    return { ...token, error: "RefreshAccessTokenError" };
  }

  const cached = recentRefreshes.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.token;
  }

  const existing = inFlightRefreshes.get(key);
  if (existing) {
    return existing;
  }

  const promise = performRefreshGatewayToken(token).finally(() => {
    inFlightRefreshes.delete(key);
  });
  inFlightRefreshes.set(key, promise);

  return promise;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email;
        const password = credentials?.password;
        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }

        const loginRes = await fetch(`${GATEWAY_API_URL}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        if (!loginRes.ok) {
          const err = (await loginRes.json().catch(() => ({}))) as {
            message?: string;
            details?: { message?: string };
          };
          const msg =
            err.details?.message || err.message || "Invalid credentials";
          if (loginRes.status >= 500) {
            class AuthServerError extends CredentialsSignin {
              code = msg;
            }
            throw new AuthServerError();
          }
          return null;
        }

        const tokens = (await loginRes.json()) as {
          accessToken: string;
          refreshToken: string;
        };

        const verifyRes = await fetch(`${GATEWAY_API_URL}/auth/verify-token`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken: tokens.accessToken }),
        });

        if (!verifyRes.ok) {
          return null;
        }

        const verified = (await verifyRes.json()) as {
          user: { id: string; name: string; email: string; role: string };
        };

        return {
          id: verified.user.id,
          name: verified.user.name,
          email: verified.user.email,
          role: verified.user.role,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          accessTokenExpires: Date.now() + ACCESS_TOKEN_TTL_MS,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        return {
          ...token,
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          accessToken: user.accessToken,
          refreshToken: user.refreshToken,
          accessTokenExpires: user.accessTokenExpires,
        };
      }

      if (Date.now() < token.accessTokenExpires) {
        return token;
      }

      return refreshGatewayToken(token);
    },
    async session({ session, token }) {
      session.user = {
        ...session.user,
        id: token.id,
        name: token.name,
        email: token.email,
        role: token.role,
      };
      session.accessToken = token.accessToken;
      session.error = token.error;
      return session;
    },
  },
  events: {
    async signOut(message) {
      if ("token" in message && message.token?.refreshToken) {
        await fetch(`${GATEWAY_API_URL}/auth/logout`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: message.token.refreshToken }),
        }).catch(() => {});
      }
    },
  },
});
