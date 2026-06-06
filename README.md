# Loyalty Drinks & Staff Discounts — Shopify Function + POS UI Extension

A custom Shopify app combining a Discount Function and a React POS UI Extension to automate loyalty drink rewards and staff discounts — eliminating manual discount codes across both online checkout and point of sale.

## What it does
- Reads customer tags at checkout (online and POS)
- Applies 100% discount to eligible loyalty drink products when the correct tag is present
- Background POS UI Extension polls for customer loyalty tag every 2 seconds and writes a cart attribute to trigger the discount at the POS terminal
- Supports staff discount rules via separate tag logic
- Works seamlessly across online checkout and Shopify POS without staff intervention

## Tech stack
- Shopify Functions (discount generation — WebAssembly)
- React + TypeScript (POS UI Extension)
- Shopify CLI
- Zapier (webhook middleware for tag assignment from LoyaltyLion)

## Architecture

```
LoyaltyLion reward redeemed
        ↓
Zapier webhook → writes customer tag in Shopify
        ↓
POS UI Extension polls for tag (every 2s) → writes cart attribute
        ↓
Shopify Discount Function reads tag/cart attribute + cart contents
        ↓
100% discount applied to eligible item at checkout
```

## Setup
1. Clone the repo
2. Copy `.env.example` to `.env` and fill in your values
3. Run `shopify app dev` to start local development
4. Deploy with `shopify app deploy`
5. Configure your Zapier webhook to write the appropriate customer tag on loyalty redemption

## Environment variables
See `.env.example` for required configuration.
