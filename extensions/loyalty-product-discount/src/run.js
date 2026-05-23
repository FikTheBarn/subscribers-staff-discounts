const EMPTY_DISCOUNT = {
  operations: []
};

const COLLECTION_ID = "gid://shopify/Collection/615282540811";

export function run(input) {
  const hasLoyaltyTag = input.cart?.buyerIdentity?.customer?.hasLoyaltyTag === true;

  if (!hasLoyaltyTag) {
    return EMPTY_DISCOUNT;
  }

  const cartLines = input.cart?.lines ?? [];

  const eligibleLine = cartLines.find(
    (line) =>
      line.merchandise?.__typename === "ProductVariant" &&
      line.merchandise?.product?.inCollection === true
  );

  if (!eligibleLine) {
    return EMPTY_DISCOUNT;
  }

  return {
    operations: [
      {
        productDiscountsAdd: {
          selectionStrategy: "ALL",
          candidates: [
            {
              message: "Espresso Loyalty Discount",
              value: { percentage: { value: 100.0 } },
              targets: [
                {
                  cartLine: {
                    id: eligibleLine.id,
                    quantity: 1
                  }
                }
              ]
            }
          ]
        }
      }
    ]
  };
}
