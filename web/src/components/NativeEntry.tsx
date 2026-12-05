"use client";

import { Capacitor } from "@capacitor/core";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";

/** In the installed app, skip the marketing page: go straight to the app, sign-up or onboarding. */
export function NativeEntry() {
  const { state } = useStore();
  const router = useRouter();
  useEffect(() => {
    if (!state.hydrated || !Capacitor.isNativePlatform()) return;
    router.replace(!state.user ? "/signup" : state.accounts.length ? "/app" : "/onboarding");
  }, [state.hydrated, state.user, state.accounts.length, router]);
  return null;
}
