"use client";
import { useEffect } from "react";
import { rememberCreator } from "@/app/actions/auth";

// Remembers which creator's bio link brought the visitor, so a new account is credited to them.
export function RememberCreator({ handle }: { handle: string }) {
  useEffect(() => {
    rememberCreator(handle);
  }, [handle]);
  return null;
}
