/**
 * SUPPLIER FINDER - AŞAMA 4
 * Supplier Comparison Module
 */

const ComparisonEngine = (() => {

    /**
     * Teslimat metninden sayısal gün değerini çıkarır (Örn: "7-12 Days" -> 7).
     * Sıralama ve FAST SHIPPING tespiti için kullanılır.
     */
    const parseDeliveryDays = (deliveryStr) => {
        if (!deliveryStr || deliveryStr === 'N/A') return Infinity;
        const match = deliveryStr.match(/\d+/);
        return match ? parseInt(match[0], 10) : Infinity;
    };

    /**
     * Tedarikçi sonuçlarını işleyerek Total Cost, Best Price ve Fast Shipping rozetlerini hesaplar.
     */
    const processComparisonData = (supplierResults) => {
        let minTotalCost = Infinity;
        let minDeliveryDays = Infinity;

        // Başarılı tedarikçileri analiz et
        const validResults = supplierResults
            .filter(res => res.status === 'success' && res.data)
            .map(res => {
                const item = res.data;
                const prodPrice = typeof item.numericPrice === 'number' ? item.numericPrice : null;
                const shipPrice = typeof item.numericShipping === 'number' ? item.numericShipping : 0;
                
                const hasValidPrice = prodPrice !== null;
                const totalCost = hasValidPrice ? (prodPrice + shipPrice) : null;
                const deliveryDays = parseDeliveryDays(item.delivery);

                if (hasValidPrice && totalCost < minTotalCost) {
                    minTotalCost = totalCost;
                }
                if (deliveryDays < minDeliveryDays) {
                    minDeliveryDays = deliveryDays;
                }

                return {
                    supplierName: res.supplierName,
                    productName: item.name || 'N/A',
                    price: hasValidPrice ? prodPrice : null,
                    priceFormatted: hasValidPrice ? `${item.currency || '$'}${prodPrice.toFixed(2)}` : 'N/A',
                    shipping: typeof item.numericShipping === 'number' ? shipPrice : null,
                    shippingFormatted: item.shipping || (shipPrice === 0 ? '$0.00' : 'N/A'),
                    totalCost: totalCost,
                    totalCostFormatted: totalCost !== null ? `${item.currency || '$'}${totalCost.toFixed(2)}` : 'N/A',
                    delivery: item.delivery || 'N/A',
                    deliveryDays: deliveryDays,
                    productUrl: item.url || '#',
                    currency: item.currency || '$',
                    rawItem: item
                };
            });

        // Best Price ve Fast Shipping Etiketlerini Ekle
        return validResults.map(item => {
            return {
                ...item,
                isBestPrice: item.totalCost !== null && item.totalCost === minTotalCost && minTotalCost !== Infinity,
                isFastShipping: item.deliveryDays !== Infinity && item.deliveryDays === minDeliveryDays && minDeliveryDays !== Infinity
            };
        });
    };

    /**
     * Karşılaştırma sonuçlarını sıralar.
     */
    const sortComparison = (processedData, sortBy = 'lowestPrice') => {
        const sorted = [...processedData];

        switch (sortBy) {
            case 'lowestPrice':
                return sorted.sort((a, b) => {
                    if (a.totalCost === null) return 1;
                    if (b.totalCost === null) return -1;
                    return a.totalCost - b.totalCost;
                });
            case 'fastestShipping':
                return sorted.sort((a, b) => a.deliveryDays - b.deliveryDays);
            case 'supplierName':
                return sorted.sort((a, b) => a.supplierName.localeCompare(b.supplierName));
            default:
                return sorted;
        }
    };

    return {
        processComparisonData,
        sortComparison
    };
})();