/**
 * SUPPLIER FINDER - ETSY ANALYZER MODULE
 * Backend Proxy Ulaşımı
 */

const EtsyAnalyzer = (() => {

    const BACKEND_ENDPOINT = 'http://localhost:3000/api/etsy/analyze';

    /**
     * Backend API üzerinden Etsy ürün verilerini çeker.
     */
    const fetchEtsyProductData = async (etsyUrl) => {
        try {
            const response = await fetch(BACKEND_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ url: etsyUrl })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to fetch Etsy product data from server.');
            }

            return data;

        } catch (error) {
            throw error;
        }
    };

    return {
        fetchEtsyProductData
    };
})();