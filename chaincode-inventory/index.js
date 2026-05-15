'use strict';

const { Contract } = require('fabric-contract-api');

class InventoryChaincode extends Contract {
    
    async InitLedger(ctx) {
        console.log('Initializing inventory ledger');
        const books = [
            { docType: 'book', id: 'BOOK1', title: 'Harry Potter', price: 15, quantity: 10 },
            { docType: 'book', id: 'BOOK2', title: 'Lord of the Rings', price: 20, quantity: 5 },
            { docType: 'book', id: 'BOOK3', title: 'The Hobbit', price: 12, quantity: 8 }
        ];
        
        for (const book of books) {
            await ctx.stub.putState(book.id, Buffer.from(JSON.stringify(book)));
            console.log(`Added book: ${book.title}`);
        }
        return Buffer.from('Initialization complete');
    }
    
    async CheckStock(ctx, bookId) {
        console.log(`Checking stock for book: ${bookId}`);
        const bookData = await ctx.stub.getState(bookId);
        if (!bookData || bookData.length === 0) {
            throw new Error(`Book ${bookId} not found`);
        }
        const book = JSON.parse(bookData.toString());
        return Buffer.from(JSON.stringify({
            bookId: book.id,
            title: book.title,
            quantity: book.quantity,
            price: book.price
        }));
    }
    
    async ReduceStock(ctx, bookId, quantity) {
        console.log(`Reducing stock for ${bookId} by ${quantity}`);
        const bookData = await ctx.stub.getState(bookId);
        if (!bookData || bookData.length === 0) {
            throw new Error(`Book ${bookId} not found`);
        }
        
        const book = JSON.parse(bookData.toString());
        const quantityNum = parseInt(quantity);
        
        if (book.quantity < quantityNum) {
            throw new Error(`Insufficient stock. Available: ${book.quantity}, Requested: ${quantityNum}`);
        }
        
        book.quantity = book.quantity - quantityNum;
        await ctx.stub.putState(bookId, Buffer.from(JSON.stringify(book)));
        
        return Buffer.from(JSON.stringify({
            success: true,
            newQuantity: book.quantity,
            message: `Reduced stock of ${book.title} by ${quantityNum}`
        }));
    }
    
    async GetAllBooks(ctx) {
        console.log('Getting all books');
        const iterator = await ctx.stub.getStateByRange('', '');
        const results = [];
        while (true) {
            const result = await iterator.next();
            if (result.value && result.value.value) {
                const book = JSON.parse(result.value.value.toString('utf8'));
                results.push(book);
            }
            if (result.done) break;
        }
        return Buffer.from(JSON.stringify(results));
    }
}

const main = async () => {
    const { shim } = require('fabric-shim');
    const chaincode = new InventoryChaincode();
    shim.start(chaincode);
};

main().catch(console.error);
