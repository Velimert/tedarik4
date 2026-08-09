/**
 * SUPPLIER FINDER - AŞAMA 3
 * Real Supplier Search Engine Module
 * 
 * Her tedarikçi için ayrı arama fonksiyonları barındırır.
 * İleride eklenecek Backend API / Proxy uç noktaları için modüler mimariye sahiptir.
 */

const SupplierEngine = (() => {

    /**
     * Product Title'dan anahtar kelimeleri çıkarır.
     * @param {string} title 
     * @returns {string}
     */
    const extractSearchKeywords = (title) => {
        if (!title) return "";
        // Özel karakterleri temizle ve ilk 5-6 anlamlı kelimeyi al
        return title
            .replace(/[^\w\s]/gi, '')
            .split(/\s+/)
            .filter(word => word.length > 2)
            .slice(0, 5)
            .join(' ');
    };

    /**
     * Ortak Tedarikçi Arama Şablonu
     * Backend API / Proxy endpoint'ine istek atar.
     */
    const fetchSupplierData = async (supplierName, keywords, endpointUrl) => {
        console.log(`[SupplierEngine]: Searching ${supplierName} for keywords: "${keywords}"`);
        
        try {
            // Eğer backend API yoksa veya CORS nedeniyle doğrudan istemciden erişilemiyorsa:
            if (!endpointUrl) {
                throw new Error(`Client-side browser requests to ${supplierName} are blocked by CORS / Anti-Bot protection. Backend endpoint required.`);
            }

            const response = await fetch(`${endpointUrl}?q=${encodeURIComponent(keywords)}`);
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }

            const data = await response.json();
            return {
                supplierName,
                status: 'success',
                data: data // Beklenen format: { name, image, price, numericPrice, currency, shipping, delivery, link, inStock }
            };

        } catch (error) {
            console.error(`[SupplierEngine Error - ${supplierName}]:`, error.message);
            return {
                supplierName,
                status: 'unavailable',
                errorReason: error.message
            };
        }
    };

    // --- BİREYSEL TEDARİKÇİ ARAMA FONKSİYONLARI ---

    const searchAlibaba = async (keywords) => {
        // Backend Proxy / API URL (örn: /api/suppliers/alibaba)
        return fetchSupplierData('Alibaba', keywords, null);
    };

    const searchAliExpress = async (keywords) => {
        // Backend Proxy / API URL (örn: /api/suppliers/aliexpress)
        return fetchSupplierData('AliExpress', keywords, null);
    };

    const searchTemu = async (keywords) => {
        // Backend Proxy / API URL (örn: /api/suppliers/temu)
        return fetchSupplierData('Temu', keywords, null);
    };

    const searchDHgate = async (keywords) => {
        // Backend Proxy / API URL (örn: /api/suppliers/dhgate)
        return fetchSupplierData('DHgate', keywords, null);
    };

    const searchCJ = async (keywords) => {
        // Backend Proxy / API URL (örn: /api/suppliers/cjdropshipping)
        return fetchSupplierData('CJdropshipping', keywords, null);
    };

    /**
     * Tüm tedarikçilerde paralel arama çalıştırır.
     * @param {string} productTitle 
     * @param {Function} onProgressUpdate Loading mesajı güncelleyici
     * @returns {Promise<Array>}
     */
    const searchAllSuppliers = async (productTitle, onProgressUpdate) => {
        const keywords = extractSearchKeywords(productTitle);
        const results = [];

        const suppliers = [
            { name: 'Alibaba', fn: searchAlibaba },
            { name: 'AliExpress', fn: searchAliExpress },
            { name: 'Temu', fn: searchTemu },
            { name: 'DHgate', fn: searchDHgate },
            { name: 'CJdropshipping', fn: searchCJ }
        ];

        for (const supplier of suppliers) {
            if (onProgressUpdate) {
                onProgressUpdate(`Searching ${supplier.name}...`);
            }
            // İstekler arası küçük gecikme (UI akıcılığı için)
            await new Promise(resolve => setTimeout(resolve, 500));
            
            const res = await supplier.fn(keywords);
            results.push(res);
        }

        return results;
    };

    /**
     * Sonuçları fiyata göre sıralar.
     * @param {Array} results 
     * @param {'asc' | 'desc'} order 
     */
    const sortResultsByPrice = (results, order = 'asc') => {
        return [...results].sort((a, b) => {
            // Unvailable olanları en sona at
            if (a.status !== 'success') return 1;
            if (b.status !== 'success') return -1;

            const priceA = a.data.numericPrice || 0;
            const priceB = b.data.numericPrice || 0;

            return order === 'asc' ? priceA - priceB : priceB - priceA;
        });
    };

    return {
        extractSearchKeywords,
        searchAlibaba,
        searchAliExpress,
        searchTemu,
        searchDHgate,
        searchCJ,
        searchAllSuppliers,
        sortResultsByPrice
    };
})();