/**
 * SUPPLIER FINDER - INTEGRATED APP FLOW
 */

// --- UI Controller Module ---
const UIController = (() => {
    const DOM = {
        form: document.getElementById('search-form'),
        inputUrl: document.getElementById('etsy-url'),
        searchBtn: document.getElementById('search-btn'),
        searchSuppliersBtn: document.getElementById('search-suppliers-btn'),
        loadingContainer: document.getElementById('loading-container'),
        loadingText: document.getElementById('loading-text'),
        errorContainer: document.getElementById('error-container'),
        errorMessage: document.getElementById('error-message'),
        resultsContainer: document.getElementById('results-container'),
        supplierSection: document.getElementById('supplier-section'),
        comparisonSection: document.getElementById('comparison-section'),
        profitSection: document.getElementById('profit-section'),
        etsyCard: document.getElementById('etsy-product-card'),
        suppliersGrid: document.getElementById('suppliers-grid'),
        sortContainer: document.getElementById('sort-container'),
        sortSelect: document.getElementById('sort-price'),
        sortComparisonSelect: document.getElementById('sort-comparison'),
        comparisonTbody: document.getElementById('comparison-tbody'),
        calcSellingPrice: document.getElementById('calc-selling-price'),
        calcProdCost: document.getElementById('calc-prod-cost'),
        calcShipCost: document.getElementById('calc-ship-cost'),
        calcEtsyFee: document.getElementById('calc-etsy-fee'),
        resGrossCost: document.getElementById('res-gross-cost'),
        resEtsyFees: document.getElementById('res-etsy-fees'),
        resEstimatedProfit: document.getElementById('res-estimated-profit'),
        resProfitMargin: document.getElementById('res-profit-margin')
    };

    let currentProductData = null;

    const setLoadingState = (isLoading) => {
        if (isLoading) {
            DOM.resultsContainer.classList.add('hidden');
            DOM.errorContainer.classList.add('hidden');
            DOM.loadingContainer.classList.remove('hidden');
            DOM.searchBtn.disabled = true;
            if (DOM.searchSuppliersBtn) DOM.searchSuppliersBtn.disabled = true;
        } else {
            DOM.loadingContainer.classList.add('hidden');
            DOM.searchBtn.disabled = false;
            if (DOM.searchSuppliersBtn) DOM.searchSuppliersBtn.disabled = false;
        }
    };

    const showError = (message) => {
        DOM.loadingContainer.classList.add('hidden');
        DOM.resultsContainer.classList.add('hidden');
        DOM.errorMessage.textContent = message;
        DOM.errorContainer.classList.remove('hidden');
        DOM.searchBtn.disabled = false;
    };

    const updateLoadingText = (text) => {
        DOM.loadingText.textContent = text;
    };

    const renderEtsyProduct = (product) => {
        currentProductData = product;
        DOM.etsyCard.innerHTML = `
            <img src="${product.image || 'https://via.placeholder.com/200x150?text=No+Image'}" alt="${product.title}">
            <div class="etsy-details">
                <h3>${product.title}</h3>
                <span class="price">${product.price}</span>
                <span class="shop">Shop: <strong>${product.shopName}</strong></span>
                <a href="${product.url}" target="_blank" rel="noopener noreferrer">View Original Etsy Listing</a>
            </div>
        `;

        if (product.numericPrice) {
            DOM.calcSellingPrice.value = product.numericPrice.toFixed(2);
        }
    };

    const renderSupplierResults = (supplierResults) => {
        DOM.supplierSection.classList.remove('hidden');

        let lowestPrice = Infinity;
        supplierResults.forEach(res => {
            if (res.status === 'success' && res.data && res.data.numericPrice < lowestPrice) {
                lowestPrice = res.data.numericPrice;
            }
        });

        const hasSuccessfulResults = supplierResults.some(res => res.status === 'success');
        if (hasSuccessfulResults) {
            DOM.sortContainer.classList.remove('hidden');
        } else {
            DOM.sortContainer.classList.add('hidden');
        }

        DOM.suppliersGrid.innerHTML = supplierResults.map(res => {
            if (res.status === 'unavailable') {
                return `
                    <div class="card supplier-card unavailable">
                        <div class="supplier-header">
                            <span class="supplier-name">${res.supplierName}</span>
                        </div>
                        <div class="unavailable-box">
                            <div class="unavailable-title">Search unavailable</div>
                            <div class="unavailable-reason">${res.errorReason}</div>
                        </div>
                        <a href="#" class="supplier-link disabled">View Product</a>
                    </div>
                `;
            }

            const item = res.data;
            const isLowest = item.numericPrice === lowestPrice && lowestPrice !== Infinity;

            return `
                <div class="card supplier-card">
                    <div class="supplier-header">
                        <span class="supplier-name">${res.supplierName}</span>
                        ${isLowest ? '<span class="badge-lowest">Lowest Price</span>' : ''}
                    </div>
                    <img src="${item.image || 'https://via.placeholder.com/200x150?text=No+Image'}" alt="${item.name}">
                    <div class="supplier-title">${item.name}</div>
                    <div class="supplier-info">
                        <span class="price">${item.currency || '$'}${item.price}</span>
                        ${item.shipping ? `<span class="meta-item">Shipping: ${item.shipping}</span>` : ''}
                        ${item.delivery ? `<span class="meta-item">Delivery: ${item.delivery}</span>` : ''}
                    </div>
                    <a href="${item.url}" class="supplier-link" target="_blank" rel="noopener noreferrer">View Product</a>
                </div>
            `;
        }).join('');
    };

    const renderComparisonTable = (processedComparison) => {
        DOM.comparisonSection.classList.remove('hidden');

        if (processedComparison.length === 0) {
            DOM.comparisonTbody.innerHTML = `<tr><td colspan="7" style="text-align:center;">No valid supplier data available for comparison.</td></tr>`;
            return;
        }

        DOM.comparisonTbody.innerHTML = processedComparison.map(item => `
            <tr>
                <td><strong>${item.supplierName}</strong></td>
                <td>${item.priceFormatted}</td>
                <td>${item.shippingFormatted}</td>
                <td><strong>${item.totalCostFormatted}</strong></td>
                <td>${item.delivery}</td>
                <td>
                    <div class="badge-group">
                        ${item.isBestPrice ? '<span class="badge-lowest">BEST PRICE</span>' : ''}
                        ${item.isFastShipping ? '<span class="badge-fastest">FAST SHIPPING</span>' : ''}
                    </div>
                </td>
                <td>
                    <button class="btn-select-calc" 
                        data-prod="${item.price || 0}" 
                        data-ship="${item.shipping || 0}">
                        Use in Calculator
                    </button>
                </td>
            </tr>
        `).join('');
    };

    const updateProfitCalculation = () => {
        DOM.profitSection.classList.remove('hidden');

        const params = {
            sellingPrice: DOM.calcSellingPrice.value,
            productCost: DOM.calcProdCost.value,
            shippingCost: DOM.calcShipCost.value,
            etsyFeePercent: parseFloat(DOM.calcEtsyFee.value) || 0
        };

        const result = ProfitCalculator.calculateProfit(params);

        DOM.resGrossCost.textContent = `$${result.grossCost.toFixed(2)}`;
        DOM.resEtsyFees.textContent = `$${result.etsyFees.toFixed(2)}`;
        DOM.resEstimatedProfit.textContent = `$${result.estimatedProfit.toFixed(2)}`;
        DOM.resProfitMargin.textContent = `${result.profitMargin.toFixed(2)}%`;

        if (result.estimatedProfit >= 0) {
            DOM.resEstimatedProfit.className = 'summary-value profit-positive';
            DOM.resProfitMargin.className = 'summary-value profit-positive';
        } else {
            DOM.resEstimatedProfit.className = 'summary-value profit-negative';
            DOM.resProfitMargin.className = 'summary-value profit-negative';
        }
    };

    const getCurrentProductData = () => currentProductData;

    return {
        DOM,
        setLoadingState,
        showError,
        updateLoadingText,
        renderEtsyProduct,
        renderSupplierResults,
        renderComparisonTable,
        updateProfitCalculation,
        getCurrentProductData
    };
})();

// --- App Flow Module ---
const App = ((UI, Etsy, Supplier, Comparison, Profit) => {

    let currentSupplierResults = [];
    let currentComparisonData = [];

    const executeEtsyAnalysisFlow = async (submittedUrl) => {
        UI.setLoadingState(true);
        UI.DOM.supplierSection.classList.add('hidden');
        UI.DOM.comparisonSection.classList.add('hidden');
        UI.DOM.profitSection.classList.add('hidden');

        try {
            // Yükleme Aşamaları Gösterimi
            UI.updateLoadingText('Reading Etsy URL...');
            await new Promise(res => setTimeout(res, 400));

            UI.updateLoadingText('Connecting to Etsy...');
            await new Promise(res => setTimeout(res, 400));

            UI.updateLoadingText('Analyzing Product...');
            
            // Backend Proxy üzerinden Etsy API çağrısı
            const productData = await Etsy.fetchEtsyProductData(submittedUrl);

            UI.renderEtsyProduct(productData);
            UI.setLoadingState(false);
            UI.DOM.resultsContainer.classList.remove('hidden');

        } catch (error) {
            UI.showError(error.message);
        }
    };

    const executeSupplierSearchFlow = async () => {
        const productData = UI.getCurrentProductData();
        if (!productData || !productData.title) return;

        UI.setLoadingState(true);

        try {
            const results = await Supplier.searchAllSuppliers(productData.title, (loadingMsg) => {
                UI.updateLoadingText(loadingMsg);
            });

            currentSupplierResults = results;
            
            UI.setLoadingState(false);
            UI.DOM.resultsContainer.classList.remove('hidden');
            
            UI.renderSupplierResults(currentSupplierResults);

            currentComparisonData = Comparison.processComparisonData(currentSupplierResults);
            const sortedComparison = Comparison.sortComparison(currentComparisonData, 'lowestPrice');
            UI.renderComparisonTable(sortedComparison);

            UI.updateProfitCalculation();

        } catch (error) {
            UI.showError("An error occurred while searching suppliers.");
        }
    };

    const handleSortChange = (e) => {
        const order = e.target.value;
        const sorted = Supplier.sortResultsByPrice(currentSupplierResults, order);
        UI.renderSupplierResults(sorted);
    };

    const handleComparisonSortChange = (e) => {
        const sortBy = e.target.value;
        const sorted = Comparison.sortComparison(currentComparisonData, sortBy);
        UI.renderComparisonTable(sorted);
    };

    const init = () => {
        UI.DOM.form.addEventListener('submit', (e) => {
            e.preventDefault();
            const urlValue = UI.DOM.inputUrl.value.trim();
            if (urlValue) {
                executeEtsyAnalysisFlow(urlValue);
            }
        });

        if (UI.DOM.searchSuppliersBtn) {
            UI.DOM.searchSuppliersBtn.addEventListener('click', executeSupplierSearchFlow);
        }

        if (UI.DOM.sortSelect) {
            UI.DOM.sortSelect.addEventListener('change', handleSortChange);
        }

        if (UI.DOM.sortComparisonSelect) {
            UI.DOM.sortComparisonSelect.addEventListener('change', handleComparisonSortChange);
        }

        const profitInputs = [UI.DOM.calcSellingPrice, UI.DOM.calcProdCost, UI.DOM.calcShipCost, UI.DOM.calcEtsyFee];
        profitInputs.forEach(input => {
            if (input) {
                input.addEventListener('input', UI.updateProfitCalculation);
            }
        });

        if (UI.DOM.comparisonTbody) {
            UI.DOM.comparisonTbody.addEventListener('click', (e) => {
                if (e.target.classList.contains('btn-select-calc')) {
                    const prodCost = e.target.getAttribute('data-prod');
                    const shipCost = e.target.getAttribute('data-ship');
                    
                    UI.DOM.calcProdCost.value = parseFloat(prodCost).toFixed(2);
                    UI.DOM.calcShipCost.value = parseFloat(shipCost).toFixed(2);
                    
                    UI.updateProfitCalculation();
                }
            });
        }
    };

    return { init };
})(UIController, EtsyAnalyzer, SupplierEngine, ComparisonEngine, ProfitCalculator);

document.addEventListener('DOMContentLoaded', App.init);