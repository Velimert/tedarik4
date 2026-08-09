/**
 * SUPPLIER FINDER - AŞAMA 4
 * Profit Calculator Module
 */

const ProfitCalculator = (() => {

    /**
     * Fiyat metninden sayısal değeri ayıklar (Örn: "$28.50" -> 28.50)
     */
    const parseCurrencyToNumber = (value) => {
        if (typeof value === 'number') return value;
        if (!value) return 0;
        const cleaned = value.toString().replace(/[^0-9.-]+/g, "");
        const parsed = parseFloat(cleaned);
        return isNaN(parsed) ? 0 : parsed;
    };

    /**
     * Kâr ve Kâr Marjını hesaplar.
     */
    const calculateProfit = ({ sellingPrice, productCost, shippingCost, etsyFeePercent = 6.5, etsyFixedFee = 0.20 }) => {
        const sellPrice = parseCurrencyToNumber(sellingPrice);
        const prodCost = parseCurrencyToNumber(productCost);
        const shipCost = parseCurrencyToNumber(shippingCost);

        // Toplam Tedarik Maliyeti
        const grossCost = prodCost + shipCost;

        // Etsy Komisyon Hesabı (Örn: %6.5 + $0.20 sabit işlem ücreti)
        const etsyFees = (sellPrice * (etsyFeePercent / 100)) + etsyFixedFee;

        // Tahmini Kâr
        const estimatedProfit = sellPrice - grossCost - etsyFees;

        // Kâr Marjı (%)
        const profitMargin = sellPrice > 0 ? (estimatedProfit / sellPrice) * 100 : 0;

        return {
            sellingPrice: sellPrice,
            productCost: prodCost,
            shippingCost: shipCost,
            grossCost: grossCost,
            etsyFees: etsyFees,
            estimatedProfit: estimatedProfit,
            profitMargin: profitMargin
        };
    };

    return {
        parseCurrencyToNumber,
        calculateProfit
    };
})();