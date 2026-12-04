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
async function transfer(characterId, senderBillId, receiverBillId, amount) {
    assertValidAmount(amount)
    assertValidId(senderBillId)
    assertValidId(characterId)
    assertValidId(receiverBillId)

    if(senderBillId === receiverBillId) {
        throw new BankError('TRANSFER_TO_SAME_ACCOUNT', "Нельзя перевести деньги на тот же счет")
    }

    return withTransaction(async (conn) => {
        const [firstBillId, secondBillId] = [senderBillId, receiverBillId]
            .sort((a, b) => a - b);

        const firstAccount = await accounts.findByIdForUpdate(firstBillId, conn)
        const secondAccount = await accounts.findByIdForUpdate(secondBillId, conn)

        if(!firstAccount || !secondAccount) {
            throw new BankError('ACCOUNT_NOT_FOUND', 'Счёт отправителя или получателя не найден')
        }
        
        const senderAccount = firstAccount.bill_id === senderBillId ? firstAccount : secondAccount

        const receiverAccount = firstAccount.bill_id === receiverBillId ? firstAccount : secondAccount

        if ( senderAccount.character_id !== characterId) {
            throw new BankError ('ACCOUNT_OWNER_MISMATCH', 'Счёт отправителя принадлежит другому персонажу')
        }
        if(senderAccount.balance < amount){
            throw new BankError ('INSUFFICIENT_FUNDS', 'Недостаточно средств на счёте отправителя')
        }
        const senderWasDebited = await accounts.decreaseBalance(senderBillId, amount, conn)

        if(!senderWasDebited) {
            throw new BankError('INSUFFICIENT_FUNDS', 'Недостаточно средств на счёте отправителя')
        }

        const receiverWasCredited = await accounts.increaseBalance(receiverBillId, amount, conn)

        if(!receiverWasCredited){
            throw new BankError('ACCOUNT_UPDATE_FAILED', 'Не удалось зачислить деньги получателю')
        }
        await transactions.create({
            senderAccountId: senderBillId,
            receiverAccountId: receiverBillId,
            amount,
            type: 'transfer'
        }, conn)
    })
}

const ACCOUNT_TYPES = ['main', 'savings'];

async function openAccount(characterId, billType) {
    assertValidId(characterId)
    const checkCharacter = await characters.findById(characterId)

    if(!checkCharacter){
        throw new BankError('CHARACTER_NOT_FOUND', 'Пользователь не найден')
    }

    if(!ACCOUNT_TYPES.includes(billType)){
        throw new BankError('INVALID_ACCOUNT_TYPE', 'Неизвестный тип счёта')
    }
    const existingAccounts = await accounts.findByCharacterId(characterId)
    const alreadyHasType = existingAccounts.some(
        (account) => account.bill_type === billType
    )

    if(alreadyHasType) {
        throw new BankError('ACCOUNT_TYPE_ALREADY_EXISTS','У персонажа уже есть счёт этого типа')
    }

    try{
        return await accounts.create(characterId, billType)
    } catch(err) {
        if(err.code === "ER_DUP_ENTRY"){
            throw new BankError('ACCOUNT_TYPE_ALREADY_EXISTS','У персонажа уже есть счёт этого типа')
        }
        throw err
    }
}

async function getHistory(billId, limit = 20) {
    assertValidId(billId)

    if(!Number.isSafeInteger(limit) || limit <= 0){
        throw new BankError('INVALID_LIMIT', 'Лимит истории должен быть положительным целым числом')
    }

    const account = await accounts.findById(billId)

    if(!account){
        throw new BankError('ACCOUNT_NOT_FOUND', 'Банковский счёт не найден')
    }

    return transactions.findByAccountId(billId, limit)
}

module.exports = { getBalance, deposit, withdraw, transfer, openAccount, getHistory}
