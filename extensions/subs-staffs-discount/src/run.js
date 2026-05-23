
const DISCOUNT_APPLICATION_STRATEGY_FIRST = "FIRST";
const DISCOUNT_APPLICATION_STRATEGY_ALL = "ALL"; 


const EMPTY_DISCOUNT = {
  discountApplicationStrategy: DISCOUNT_APPLICATION_STRATEGY_ALL, 
  discounts: []
};


const drinksStaffDiscount = {
  name: "Drinks 30%", // Descriptive name for messages
  discount: 30, // Percentage
  eligible: (line) => {
    return (
      line.merchandise && 
      line.merchandise.__typename === "ProductVariant" &&
      line.merchandise.product && 
      line.merchandise.product.isCafeProduct === true
    );
  }
};


const beansStaffDiscount = {
  name: "Beans 20%", // Descriptive name for messages
  discount: 20, // Percentage
  eligible: (line) => {
    return (
      line.merchandise && 
      line.merchandise.__typename === "ProductVariant" &&
      line.merchandise.product && 
      line.merchandise.product.isCoffeeProduct === true
    );
  }
};



// --- Map customer tags to your discount rules ---

// Ensure keys here exactly match the customer tags you expect.

const discountRules = {

  "Active Subscriber": drinksStaffDiscount,
  "StaffDiscount": beansStaffDiscount,

  // Add other rules here, e.g.:

  // "Staff Discount": {

  //   name: "Staff 20%",

  //   discount: 20,

  //   eligible: (line) => line.merchandise && line.merchandise.__typename === "ProductVariant"

  // },

};



// --- Main run function ---

export function run(input) {

  // Log the entire input for easier debugging during development

  console.log("Run Input:", JSON.stringify(input, null, 2));



  // Extract customer tags and cart lines from the input

  const customerTags = (input.cart && input.cart.buyerIdentity && input.cart.buyerIdentity.customer && input.cart.buyerIdentity.customer.hasTags) || [];

  const cartLines = (input.cart && input.cart.lines) || [];

  const allApplicableDiscounts = []; // Array to hold all discount objects we generate



  console.log("Customer Tags:", JSON.stringify(customerTags, null, 2));



  // Iterate over each tag the customer possesses

  customerTags.forEach(tagObj => {

    // Check if the customer actually has this tag (hasTag === true),

    // if the tag string exists, and if we have a defined rule for this tag.

    if (tagObj && tagObj.hasTag === true && tagObj.tag && discountRules.hasOwnProperty(tagObj.tag)) {

      const ruleKey = tagObj.tag; // The customer tag string, e.g., "10%beansdiscount"

      const rule = discountRules[ruleKey]; // Get the corresponding rule object (name, discount, eligible function)

      const discountPercentage = rule.discount;



      console.log(`Processing rule for customer tag: "${ruleKey}" (Rule Name: "${rule.name || ruleKey}")`);



      // Find all cart lines that are eligible for THIS specific rule

      const targets = cartLines

        .filter(line => rule.eligible(line)) // Call the rule's specific eligibility function for each line

        .map(line => ({ // Transform eligible lines into the required target format

          productVariant: {

            id: line.merchandise.id // Target the specific product variant ID

          }

        }));



      // If any products in the cart are eligible for this rule, create a discount object

      if (targets.length > 0) {

        console.log(`Found ${targets.length} target(s) for rule "${rule.name || ruleKey}".`);

        allApplicableDiscounts.push({

          targets, // Array of product variants this discount applies to

          value: {

            percentage: {

              // Ensure value is a number as expected by Shopify's Float type for percentage value

              value: parseFloat(discountPercentage.toFixed(1))

            }

          },

          message: `${rule.name || ruleKey} Applied` // Message to display for this discount

        });

      } else {

        // Log if no products were found eligible for the current rule

        console.log(`No eligible products found in cart for rule "${rule.name || ruleKey}".`);

      }

    } else if (tagObj && tagObj.tag && !discountRules.hasOwnProperty(tagObj.tag)) {

      // Log if the customer has a tag for which no rule is defined

      console.log(`Customer has tag "${tagObj.tag}", but no matching rule is defined in discountRules.`);

    }

  });



  // If no discounts were generated at all, return the empty discount object

  if (allApplicableDiscounts.length === 0) {

    console.log("No applicable discounts generated for this cart.");

    return EMPTY_DISCOUNT;

  }



  // Log the final array of discount objects that will be returned to Shopify

  console.log("All applicable discounts to be returned:", JSON.stringify(allApplicableDiscounts, null, 2));



  // Return all found discounts, attempting to use the "ALL" strategy

  return {

    discounts: allApplicableDiscounts,

    discountApplicationStrategy: DISCOUNT_APPLICATION_STRATEGY_ALL // Using "ALL" string

  };

}