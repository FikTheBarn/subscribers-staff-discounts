import { describe, it, expect } from 'vitest';
import { run } from './run';

const TAGGED_CUSTOMER = { hasLoyaltyTag: true };
const UNTAGGED_CUSTOMER = { hasLoyaltyTag: false };
const NO_CUSTOMER = null;

const COLLECTION_LINE = (id, quantity) => ({
  id,
  quantity,
  merchandise: {
    __typename: "ProductVariant",
    product: { inCollection: true }
  }
});

const NON_COLLECTION_LINE = (id, quantity) => ({
  id,
  quantity,
  merchandise: {
    __typename: "ProductVariant",
    product: { inCollection: false }
  }
});

const buildCart = (customer, lines, redeemProperty = null) => ({
  cart: {
    attribute: redeemProperty !== null ? { value: redeemProperty } : null,
    buyerIdentity: customer ? { customer } : { customer: null },
    lines
  }
});

describe('loyalty-product-discount', () => {

  // --- Tag gate ---
  it('returns no discount when customer has no loyalty tag', () => {
    const result = run(buildCart(UNTAGGED_CUSTOMER, [COLLECTION_LINE('line/1', 1)]));
    expect(result).toEqual({ operations: [] });
  });

  it('returns no discount when there is no logged-in customer', () => {
    const result = run(buildCart(NO_CUSTOMER, [COLLECTION_LINE('line/1', 1)]));
    expect(result).toEqual({ operations: [] });
  });

  // --- Example A: tagged customer, single eligible item x1 → 100% off ---
  it('discounts the only eligible item at qty 1 for tagged customer', () => {
    const result = run(buildCart(TAGGED_CUSTOMER, [COLLECTION_LINE('line/1', 1)]));

    expect(result.operations).toHaveLength(1);
    const candidate = result.operations[0].productDiscountsAdd.candidates[0];
    expect(candidate.value.percentage.value).toBe(100.0);
    expect(candidate.targets[0].cartLine).toEqual({ id: 'line/1', quantity: 1 });
  });

  // --- Example B: tagged customer, eligible item x3 → only 1 unit discounted ---
  it('discounts only 1 quantity when eligible line has qty > 1', () => {
    const result = run(buildCart(TAGGED_CUSTOMER, [COLLECTION_LINE('line/1', 3)]));

    const target = result.operations[0].productDiscountsAdd.candidates[0].targets[0];
    expect(target.cartLine).toEqual({ id: 'line/1', quantity: 1 });
  });

  // --- Example C: tagged customer, multiple eligible items → only first discounted ---
  it('discounts only the first eligible cart line when multiple exist', () => {
    const result = run(buildCart(TAGGED_CUSTOMER, [
      COLLECTION_LINE('line/1', 1),
      COLLECTION_LINE('line/2', 1),
      COLLECTION_LINE('line/3', 1)
    ]));

    expect(result.operations).toHaveLength(1);
    const target = result.operations[0].productDiscountsAdd.candidates[0].targets[0];
    expect(target.cartLine.id).toBe('line/1');
  });

  // --- Example D: tagged customer, no eligible products → no discount ---
  it('returns no discount when no eligible items in cart', () => {
    const result = run(buildCart(TAGGED_CUSTOMER, [
      NON_COLLECTION_LINE('line/1', 1),
      NON_COLLECTION_LINE('line/2', 2)
    ]));
    expect(result).toEqual({ operations: [] });
  });

  // --- Mixed cart: tagged customer, eligible line among non-eligible ---
  it('ignores non-collection lines and discounts the first eligible one', () => {
    const result = run(buildCart(TAGGED_CUSTOMER, [
      NON_COLLECTION_LINE('line/1', 1),
      COLLECTION_LINE('line/2', 2),
      COLLECTION_LINE('line/3', 1)
    ]));

    const target = result.operations[0].productDiscountsAdd.candidates[0].targets[0];
    expect(target.cartLine).toEqual({ id: 'line/2', quantity: 1 });
  });

  // --- Empty cart ---
  it('returns no discount for an empty cart', () => {
    const result = run(buildCart(TAGGED_CUSTOMER, []));
    expect(result).toEqual({ operations: [] });
  });

  // --- loyalty_redeem cart attribute gate ---
  it('applies discount when loyalty_redeem property is "true" even without tag', () => {
    const result = run(buildCart(UNTAGGED_CUSTOMER, [COLLECTION_LINE('line/1', 1)], "true"));
    expect(result.operations).toHaveLength(1);
    const candidate = result.operations[0].productDiscountsAdd.candidates[0];
    expect(candidate.value.percentage.value).toBe(100.0);
    expect(candidate.targets[0].cartLine).toEqual({ id: 'line/1', quantity: 1 });
  });

  it('applies discount when both tag and loyalty_redeem property are present', () => {
    const result = run(buildCart(TAGGED_CUSTOMER, [COLLECTION_LINE('line/1', 1)], "true"));
    expect(result.operations).toHaveLength(1);
  });

  it('returns no discount when loyalty_redeem property is absent and no tag', () => {
    const result = run(buildCart(UNTAGGED_CUSTOMER, [COLLECTION_LINE('line/1', 1)], null));
    expect(result).toEqual({ operations: [] });
  });

  it('returns no discount when loyalty_redeem property is not "true"', () => {
    const result = run(buildCart(UNTAGGED_CUSTOMER, [COLLECTION_LINE('line/1', 1)], "false"));
    expect(result).toEqual({ operations: [] });
  });

  it('applies no discount via loyalty_redeem when no eligible item in cart', () => {
    const result = run(buildCart(UNTAGGED_CUSTOMER, [NON_COLLECTION_LINE('line/1', 1)], "true"));
    expect(result).toEqual({ operations: [] });
  });
});
