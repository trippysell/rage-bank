const accounts = require('../repositories/accountRepository');
const characters = require('../repositories/characterRepository');
const transactions = require('../repositories/transactionRepository');
const { BankError } = require('../errors');
const { assertValidId, assertValidAmount } = require('../validation');
const { withTransaction } = require('../transaction');

async function getBalance(billId) {
    assertValidId(billId)
    const account = await accounts.findById(billId)
    if (!account) {
        throw new BankError('ACCOUNT_NOT_FOUND', 'Банковский счет не найден')
    }
    return account.balance;
}

async function deposit(characterId, billId, amount) {
    assertValidAmount(amount)
    assertValidId(billId)
    assertValidId(characterId)

    const account = await accounts.findById(billId)

    if(!account) {
        throw new BankError('ACCOUNT_NOT_FOUND', 'Банковский счет не найден')
    }
    
    if (characterId !== account.character_id) {
        throw new BankError('ACCOUNT_OWNER_MISMATCH', 'счёт принадлежит другому персонажу')
    }
    return withTransaction(async (conn) => {
        const cashWasDecreased = await characters.decreaseCash(characterId, amount, conn);

        if(!cashWasDecreased) {
            throw new BankError('INSUFFICIENT_CASH', 'Недостаточно средств для пополнения')
        }

        const balanceWasIncreased = await accounts.increaseBalance(billId, amount, conn);
        
        if(!balanceWasIncreased) {
        throw new BankError('ACCOUNT_UPDATE_FAILED', 'Не удалось пополнить счет')
        }
        
        await transactions.create({
            receiverAccountId: billId,
            amount,
            type: 'deposit',
        }, conn)
    
    })
}

async function withdraw(characterId, billId, amount) {
    assertValidAmount(amount)
    assertValidId(billId)
    assertValidId(characterId)

    const account = await accounts.findById(billId)
    
    if(!account) {
        throw new BankError('ACCOUNT_NOT_FOUND', 'Банковский счет не найден')
    }

    if (characterId !== account.character_id) {
        throw new BankError('ACCOUNT_OWNER_MISMATCH', 'счёт принадлежит другому персонажу')
    }

    return withTransaction(async (conn) => {
        const balanceWasDecreased = await accounts.decreaseBalance(billId, amount, conn);

        if(!balanceWasDecreased){
            throw new BankError('INSUFFICIENT_FUNDS', 'Недостаточно средств на счёте')
        }

        const cashWasIncreased = await characters.increaseCash(characterId, amount, conn)

        if(!cashWasIncreased) {
            throw new BankError('CASH_UPDATE_FAILED', 'Не удалось обновить наличные')
        }

        await transactions.create({
            senderAccountId: billId,
            amount,
            type: 'withdraw',
        }, conn)
    })
}
module.exports = { getBalance, deposit, withdraw}