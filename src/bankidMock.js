function createBankIdMockService(options = {}) {
    const orders = new Map();
    const completionData = options.completionData;

    if (!completionData) {
        throw new Error('BankID mock requires completionData from config');
    }

    function createOrder() {
        const orderRef = `mock-order-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const order = {
            orderRef,
            autoStartToken: `mock-token-${Math.random().toString(36).slice(2, 10)}`,
            status: 'pending',
            createdAt: Date.now(),
            completeAt: Date.now() + 5000,
            completionData
        };

        orders.set(orderRef, order);
        return order;
    }

    function collectOrder(orderRef) {
        const order = orders.get(orderRef);
        if (!order) {
            return null;
        }

        if (order.status === 'pending' && Date.now() >= order.completeAt) {
            order.status = 'complete';
            orders.set(orderRef, order);
        }

        return order;
    }

    function deleteOrder(orderRef) {
        orders.delete(orderRef);
    }

    return {
        createOrder,
        collectOrder,
        deleteOrder
    };
}

module.exports = { createBankIdMockService };
