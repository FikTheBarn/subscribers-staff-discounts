const EMPTY_DISCOUNT = {
  operations: []
};

export function run(input) {
  const hasLoyaltyTag = input.cart?.buyerIdentity?.customer?.hasLoyaltyTag === true;
  const hasRedeemProperty = input.cart?.attribute?.value === "true";

  if (!hasLoyaltyTag && !hasRedeemProperty) {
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
