"use client";

import React, { useEffect } from "react";
import type { Session } from "next-auth";
import { SessionProvider, signOut, useSession } from "next-auth/react";
import { setClientAccessToken } from "@/lib/api";

function SessionTokenSync() {
  const { data: session } = useSession();

  useEffect(() => {
    if (session?.error === "RefreshAccessTokenError") {
      setClientAccessToken(null);
      void signOut({ callbackUrl: "/login" });
      return;
    }

    setClientAccessToken(session?.accessToken ? session.accessToken : null);
  }, [session?.accessToken, session?.error]);

  return null;
}

export function AppSessionProvider({
  children,
  session,
}: {
  children: React.ReactNode;
  session: Session | null;
}) {
  return (
    <SessionProvider session={session}>
      <SessionTokenSync />
      {children}
    </SessionProvider>
  );
}
