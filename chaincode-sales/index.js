'use strict';

const { Contract } = require('fabric-contract-api');

class SalesChaincode extends Contract {
    
    async InitLedger(ctx) {
        console.log('Initializing sales ledger');
        await ctx.stub.putState('sales_counter', Buffer.from('0'));
        return Buffer.from('Sales chaincode initialized');
    }
    
    async SellBook(ctx, bookId, quantity, customerName) {
        console.log(`Processing sale: ${quantity}x ${bookId} for ${customerName}`);
        
        const checkArgs = Buffer.from(JSON.stringify({
            function: 'CheckStock',
            Args: [bookId]
        }));
        
        console.log('Calling inventory chaincode to check stock...');
        const stockResponse = await ctx.stub.invokeChaincode(
            'inventory',
            [checkArgs],
            'mychannel'
        );
        
        if (stockResponse.status !== 200) {
            throw new Error(`Failed to check stock: ${stockResponse.message}`);
        }
        
        const stockInfo = JSON.parse(stockResponse.payload.toString());
        const quantityNum = parseInt(quantity);
        
        if (stockInfo.quantity < quantityNum) {
            throw new Error(`Not enough stock! Available: ${stockInfo.quantity}, Requested: ${quantityNum}`);
        }
        
        const reduceArgs = Buffer.from(JSON.stringify({
            function: 'ReduceStock',
            Args: [bookId, quantity]
        }));
        
        console.log('Calling inventory chaincode to reduce stock...');
        const reduceResponse = await ctx.stub.invokeChaincode(
            'inventory',
            [reduceArgs],
            'mychannel'
        );
        
        if (reduceResponse.status !== 200) {
            throw new Error(`Failed to reduce stock: ${reduceResponse.message}`);
        }
        
        const saleId = `SALE_${Date.now()}`;
        const totalAmount = stockInfo.price * quantityNum;
        
        const saleRecord = {
            docType: 'sale',
            saleId: saleId,
            bookId: bookId,
            bookTitle: stockInfo.title,
            quantity: quantityNum,
            pricePerUnit: stockInfo.price,
            totalAmount: totalAmount,
            customer: customerName,
            timestamp: new Date().toISOString()
        };
        
        await ctx.stub.putState(saleId, Buffer.from(JSON.stringify(saleRecord)));
        
        const counterData = await ctx.stub.getState('sales_counter');
        let counter = parseInt(counterData.toString());
        counter++;
        await ctx.stub.putState('sales_counter', Buffer.from(counter.toString()));
        
        console.log(`Sale recorded: ${saleId}`);
        
        return Buffer.from(JSON.stringify({
            saleId: saleId,
            message: `Successfully sold ${quantityNum} x ${stockInfo.title} to ${customerName}`,
            totalAmount: `$${totalAmount}`,
            stockRemaining: JSON.parse(reduceResponse.payload.toString()).newQuantity
        }));
    }
    
    async GetAllSales(ctx) {
        console.log('Getting all sales');
        const iterator = await ctx.stub.getStateByRange('', '');
        const results = [];
        while (true) {
            const result = await iterator.next();
            if (result.value && result.value.value) {
                const sale = JSON.parse(result.value.value.toString('utf8'));
                if (sale.docType === 'sale') {
                    results.push(sale);
                }
            }
            if (result.done) break;
        }
        return Buffer.from(JSON.stringify(results));
    }
}

const main = async () => {
    const { shim } = require('fabric-shim');
    const chaincode = new SalesChaincode();
    shim.start(chaincode);
};

main().catch(console.error);
