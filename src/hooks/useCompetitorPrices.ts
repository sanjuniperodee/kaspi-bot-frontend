import { useState } from 'react';
import api from '../services/auth.service';

interface CompetitorPricesData {
    price0?: number | null;
    price1?: number | null;
    price2?: number | null;
    merchant_name_1?: string | null;
    merchant_name_2?: string | null;
    merchant_name_3?: string | null;
    place: number;
    prices_received_at?: Date | null;
    our_price: number;
    is_cheapest: boolean;
    offers?: Array<{
        price: number;
        merchant_id: string;
        merchant_name: string;
    }>;
}

export const useCompetitorPrices = () => {
    const [competitorModal, setCompetitorModal] = useState<{
        isOpen: boolean;
        productId: number | null;
        productTitle: string;
        data: CompetitorPricesData | null;
    }>({
        isOpen: false,
        productId: null,
        productTitle: '',
        data: null,
    });

    const [loadingPrices, setLoadingPrices] = useState(false);
    const [syncingPrices, setSyncingPrices] = useState(false);

    /**
     * Fetch competitor prices for a single product
     */
    const fetchCompetitorPrices = async (productId: number, productTitle: string) => {
        setLoadingPrices(true);
        try {
            const response = await api.get(`/kaspi-products/${productId}/competitors`);
            const data = response.data;

            setCompetitorModal({
                isOpen: true,
                productId,
                productTitle,
                data,
            });

            return data;
        } catch (error: any) {
            console.error('Failed to fetch competitor prices:', error);
            throw error;
        } finally {
            setLoadingPrices(false);
        }
    };

    /**
     * Sync competitor prices for multiple products
     */
    const syncCompetitorPrices = async (
        productIds?: number[],
        kaspiAccountId?: number,
    ): Promise<{ synced: number; failed: number; message: string }> => {
        setSyncingPrices(true);
        try {
            const response = await api.post('/kaspi-products/sync-competitor-prices', {
                productIds,
                kaspiAccountId,
            });

            return response.data;
        } catch (error: any) {
            console.error('Failed to sync competitor prices:', error);
            throw error;
        } finally {
            setSyncingPrices(false);
        }
    };

    /**
     * Refresh prices in the modal
     */
    const refreshCompetitorPrices = async () => {
        if (competitorModal.productId) {
            await fetchCompetitorPrices(competitorModal.productId, competitorModal.productTitle);
        }
    };

    /**
     * Close the competitor modal
     */
    const closeCompetitorModal = () => {
        setCompetitorModal({
            isOpen: false,
            productId: null,
            productTitle: '',
            data: null,
        });
    };

    return {
        competitorModal,
        loadingPrices,
        syncingPrices,
        fetchCompetitorPrices,
        syncCompetitorPrices,
        refreshCompetitorPrices,
        closeCompetitorModal,
    };
};
