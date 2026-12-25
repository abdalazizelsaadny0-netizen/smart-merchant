export interface PricingInput {
  costPrice: number;
  shippingCost: number;
  adCost: number;
  platformFeePct: number;
  returnRatePct: number;
  targetMarginPct: number;
  expectedMonthlyQty: number;
}

export interface PricingResult {
  baseCost: number;
  trueCost: number;
  breakEvenPrice: number;
  recommendedPrice: number;
  netProfitPerUnit: number;
  roiPct: number;
  actualMarginPct: number;
  monthlyRevenue: number;
  monthlyProfit: number;
  feeAmountAtRecommended: number;
  returnBufferAtRecommended: number;
  isValidRate: boolean;
}

/**
 * Commerce pricing formula accounting for percentage-based fees and return/waste buffers:
 * Price = baseCost / (1 - platformFeeRate - returnRate - targetMarginRate)
 * Break-even = baseCost / (1 - platformFeeRate - returnRate)
 */
export function calculatePricing(input: PricingInput): PricingResult {
  const cost = Math.max(0, Number(input.costPrice) || 0);
  const shipping = Math.max(0, Number(input.shippingCost) || 0);
  const ad = Math.max(0, Number(input.adCost) || 0);
  const feeRate = Math.max(0, Math.min(80, Number(input.platformFeePct) || 0)) / 100;
  const returnRate = Math.max(0, Math.min(80, Number(input.returnRatePct) || 0)) / 100;
  const marginRate = Math.max(0, Math.min(90, Number(input.targetMarginPct) || 0)) / 100;
  const qty = Math.max(0, Number(input.expectedMonthlyQty) || 0);

  const baseCost = cost + shipping + ad;
  const breakEvenDenom = 1 - feeRate - returnRate;
  const priceDenom = 1 - feeRate - returnRate - marginRate;

  const isValidRate = priceDenom > 0.05 && breakEvenDenom > 0.05;
  const safeBreakEvenDenom = Math.max(0.05, breakEvenDenom);
  const safePriceDenom = Math.max(0.05, priceDenom);

  const breakEvenPrice = baseCost / safeBreakEvenDenom;
  const recommendedPrice = baseCost / safePriceDenom;
  const feeAmountAtRecommended = recommendedPrice * feeRate;
  const returnBufferAtRecommended = recommendedPrice * returnRate;
  const trueCost = baseCost + feeAmountAtRecommended + returnBufferAtRecommended;
  const netProfitPerUnit = recommendedPrice - trueCost;
  const roiPct = baseCost > 0 ? (netProfitPerUnit / baseCost) * 100 : 0;
  const actualMarginPct = recommendedPrice > 0 ? (netProfitPerUnit / recommendedPrice) * 100 : 0;

  return {
    baseCost,
    trueCost,
    breakEvenPrice,
    recommendedPrice,
    netProfitPerUnit,
    roiPct,
    actualMarginPct,
    monthlyRevenue: recommendedPrice * qty,
    monthlyProfit: netProfitPerUnit * qty,
    feeAmountAtRecommended,
    returnBufferAtRecommended,
    isValidRate,
  };
}
