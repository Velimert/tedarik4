/**
 * SUPPLIER FINDER - BACKEND PROXY (Etsy Open API V3 Integration)
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

/**
 * Etsy Listing URL'sinden Listing ID çıkarır.
 * Örn: https://www.etsy.com/listing/4426302880/necklace -> 4426302880
 */
function extractListingId(url) {
    if (!url) return null;
    const match = url.match(/\/listing\/(\d+)/i);
    return match ? match[1] : null;
}

/**
 * Etsy API'den gelen fiyat bilgisini formatlar.
 */
function formatEtsyPrice(priceObj) {
    if (!priceObj) return { amount: null, currency: '$', formatted: 'N/A' };
    
    const amount = priceObj.amount / priceObj.divisor;
    const currencyCode = priceObj.currency_code || 'USD';
    const symbol = currencyCode === 'USD' ? '$' : `${currencyCode} `;
    
    return {
        amount: amount,
        currency: symbol,
        formatted: `${symbol}${amount.toFixed(2)}`
    };
}

// POST: Etsy Ürün Bilgisi Analiz Uç Noktası
app.post('/api/etsy/analyze', async (req, res) => {
    const { url } = req.body;

    if (!url) {
        return res.status(400).json({ error: 'Etsy product URL is required.' });
    }

    const apiKey = process.env.ETSY_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ 
            error: 'ETSY_API_KEY is missing on server environment variables.' 
        });
    }

    const listingId = extractListingId(url);
    if (!listingId) {
        return res.status(400).json({ 
            error: 'Invalid Etsy URL format. Could not extract Listing ID from URL.' 
        });
    }

    try {
        // Etsy Open API V3 Endpoint (Includes images and shop info)
        const etsyApiUrl = `https://openapi.etsy.com/v3/application/listings/${listingId}?includes=images,shop`;

        const response = await fetch(etsyApiUrl, {
            headers: {
                'x-api-key': apiKey,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 404) {
                return res.status(404).json({ error: 'Etsy listing not found or is private.' });
            }
            if (response.status === 401 || response.status === 403) {
                return res.status(401).json({ error: 'Unauthorized: Invalid Etsy API Key.' });
            }
            const errData = await response.text();
            return res.status(response.status).json({ error: `Etsy API Error: ${errData}` });
        }

        const data = await response.json();
        
        // Ürün Detaylarını Ayıkla
        const priceInfo = formatEtsyPrice(data.price);
        const imageUrl = (data.images && data.images.length > 0) ? data.images[0].url_570xN : '';
        const shopName = data.shop ? data.shop.shop_name : 'N/A';

        const result = {
            listingId: listingId,
            title: data.title || 'N/A',
            price: priceInfo.formatted,
            numericPrice: priceInfo.amount,
            currency: priceInfo.currency,
            shopName: shopName,
            image: imageUrl,
            url: data.url || url
        };

        return res.json(result);

    } catch (error) {
        return res.status(500).json({ 
            error: `Server Error while connecting to Etsy API: ${error.message}` 
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});