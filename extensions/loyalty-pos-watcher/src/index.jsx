import { useEffect, useRef } from "react";
import { useApi, Tile } from "@shopify/ui-extensions-react/point-of-sale";

const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 30000;
const LOYALTY_TAG = "loyalty_free_drink";

const CUSTOMER_TAGS_QUERY = `
  query GetCustomerTags($customerId: ID!) {
    customer(id: $customerId) {
      tags
    }
  }
`;

export default function LoyaltyPosWatcher() {
  const api = useApi("pos.home.tile.render");
  const intervalRef = useRef(null);
  const isPollingRef = useRef(false);
  const redeemedForRef = useRef(null);

  useEffect(() => {
    function stopPolling() {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      isPollingRef.current = false;
    }

    function startPolling(customerId) {
      // Don't re-trigger if we already wrote the cart property for this customer
      if (redeemedForRef.current === customerId) return;
      // Only start one polling loop at a time
      if (isPollingRef.current) return;
      isPollingRef.current = true;

      const deadline = Date.now() + POLL_TIMEOUT_MS;

      intervalRef.current = setInterval(async () => {
        if (Date.now() >= deadline) {
          stopPolling();
          return;
        }

        try {
          const res = await api.fetch("shopify:admin/api/2026-04/graphql.json", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              query: CUSTOMER_TAGS_QUERY,
              variables: { customerId },
            }),
          });

          const { data } = await res.json();
          const tags = data?.customer?.tags ?? [];

          if (tags.includes(LOYALTY_TAG)) {
            stopPolling();
            redeemedForRef.current = customerId;
            await api.cart.addCartProperties({ loyalty_redeem: "true" });
          }
        } catch {
          // Silent fail — keep polling until timeout
        }
      }, POLL_INTERVAL_MS);
    }

    // Check cart state that was already present on mount
    const initialCustomerId = api.cart.current?.buyerIdentity?.customer?.id;
    if (initialCustomerId) {
      startPolling(initialCustomerId);
    }

    // React to customer being added / removed from the cart
    const unsubscribe = api.cart.subscribe((cart) => {
      const customerId = cart?.buyerIdentity?.customer?.id;
      if (customerId) {
        startPolling(customerId);
      } else {
        // Customer removed — cancel any in-flight poll loop
        stopPolling();
      }
    });

    return () => {
      unsubscribe();
      stopPolling();
    };
  }, [api]);

  // pos.home.tile.render must return a Tile — keep it blank and disabled
  return (
    <Tile
      title=""
      subtitle=""
      enabled={false}
    />
  );
}
