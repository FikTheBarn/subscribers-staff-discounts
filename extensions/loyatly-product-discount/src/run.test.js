import { describe, it, expect } from 'vitest';
import { run } from './run';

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

describe('b2c-product-discount', () => {
  // Example A: single eligible item x1 → 100% off
  it('discounts the only eligible item at qty 1', () => {
    const result = run({
      cart: { lines: [COLLECTION_LINE('line/1', 1)] }
    });

    expect(result.operations).toHaveLength(1);
    const candidate = result.operations[0].productDiscountsAdd.candidates[0];
    expect(candidate.value.percentage.value).toBe(100.0);
    expect(candidate.targets[0].cartLine).toEqual({ id: 'line/1', quantity: 1 });
  });

  // Example B: eligible item x3 → only quantity 1 discounted
  it('discounts only 1 quantity when eligible line has qty > 1', () => {
    const result = run({
      cart: { lines: [COLLECTION_LINE('line/1', 3)] }
    });

    expect(result.operations).toHaveLength(1);
    const target = result.operations[0].productDiscountsAdd.candidates[0].targets[0];
    expect(target.cartLine).toEqual({ id: 'line/1', quantity: 1 });
  });

  // Example C: multiple eligible items → only first line discounted
  it('discounts only the first eligible cart line when multiple exist', () => {
    const result = run({
      cart: {
        lines: [
          COLLECTION_LINE('line/1', 1),
          COLLECTION_LINE('line/2', 1),
          COLLECTION_LINE('line/3', 1)
        ]
      }
    });

    expect(result.operations).toHaveLength(1);
    const target = result.operations[0].productDiscountsAdd.candidates[0].targets[0];
    expect(target.cartLine.id).toBe('line/1');
  });

  // Example D: no eligible items → no discount
  it('returns no discount when no eligible items in cart', () => {
    const result = run({
      cart: {
        lines: [
          NON_COLLECTION_LINE('line/1', 1),
          NON_COLLECTION_LINE('line/2', 2)
        ]
      }
    });

    expect(result).toEqual({ operations: [] });
  });

  // Mixed cart: only the eligible line gets discounted
  it('ignores non-collection lines and discounts the first eligible one', () => {
    const result = run({
      cart: {
        lines: [
          NON_COLLECTION_LINE('line/1', 1),
          COLLECTION_LINE('line/2', 2),
          COLLECTION_LINE('line/3', 1)
        ]
      }
    });

    expect(result.operations).toHaveLength(1);
    const target = result.operations[0].productDiscountsAdd.candidates[0].targets[0];
    expect(target.cartLine).toEqual({ id: 'line/2', quantity: 1 });
  });

  // Empty cart
  it('returns no discount for an empty cart', () => {
    const result = run({ cart: { lines: [] } });
    expect(result).toEqual({ operations: [] });
  });
});
