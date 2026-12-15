"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function PaymentRefresh() {
  const router = useRouter();
  useEffect(() => {
    let attempts = 0;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
        if (++attempts >= 10) clearInterval(timer);
      }
    }, 20000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
