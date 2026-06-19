import React, { useEffect, useRef, useState } from 'react';
import { reactExtension, Tile, useApi, useCartSubscription } from '@shopify/ui-extensions-react/point-of-sale';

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

export default reactExtension('pos.home.tile.render', () => <LoyaltyWatcherTile />);

function LoyaltyWatcherTile() {
  const api = useApi();
  const cart = useCartSubscription();
  const intervalRef = useRef(null);
  const isPollingRef = useRef(false);
  const [status, setStatus] = useState("ready");

  const customerId = cart?.customer?.id ?? null;

  useEffect(() => {
    function stopPolling() {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      isPollingRef.current = false;
    }

    function startPolling(id) {
      if (isPollingRef.current) return;
      isPollingRef.current = true;
      setStatus("polling...");

      const deadline = Date.now() + POLL_TIMEOUT_MS;

      intervalRef.current = setInterval(async () => {
        if (Date.now() >= deadline) {
          stopPolling();
          setStatus("timeout");
          return;
        }

        try {
          const res = await api.fetch("shopify:admin/api/2026-04/graphql.json", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              query: CUSTOMER_TAGS_QUERY,
              variables: { customerId: id },
            }),
          });

          const { data } = await res.json();
          const tags = data?.customer?.tags ?? [];

          if (tags.includes(LOYALTY_TAG)) {
            stopPolling();
            setStatus("writing...");
            api.toast.show("Adding loyalty discount...");
            await api.cart.addCartProperties({ loyalty_redeem: "true" });
            setStatus("done");
            api.toast.show("Loyalty discount applied ✓");
          }
        } catch (err) {
          api.toast.show("Could not apply loyalty discount");
          setStatus(`err: ${String(err).slice(0, 30)}`);
        }
      }, POLL_INTERVAL_MS);
    }

    if (customerId) {
      setStatus("polling...");
      startPolling(customerId);
    } else {
      stopPolling();
      setStatus("no customer");
    }

    return () => stopPolling();
  }, [customerId]);

  return (
    <Tile
      title={`Loyalty: ${status}`}
      subtitle=""
      enabled={false}
    />
  );
}
