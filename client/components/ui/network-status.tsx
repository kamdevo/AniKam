import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { networkMonitor } from "@/lib/network-utils";

const TOAST_ID = "network-status";

/**
 * Connection changes surface as the same material toast as everything
 * else: a persistent one while offline, replaced by a short confirmation
 * once the connection returns.
 */
export function NetworkStatusNotification() {
  const wasOnline = useRef(networkMonitor.getStatus().isOnline);

  useEffect(() => {
    return networkMonitor.subscribe((status) => {
      if (!status.isOnline && wasOnline.current) {
        toast.error("You're Offline", {
          id: TOAST_ID,
          description: "Showing what's already loaded. New results will load when you reconnect.",
          duration: Infinity,
        });
      } else if (status.isOnline && !wasOnline.current) {
        toast.success("Back Online", { id: TOAST_ID, duration: 2500 });
      }
      wasOnline.current = status.isOnline;
    });
  }, []);

  return null;
}
