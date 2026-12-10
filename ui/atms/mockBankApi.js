const accounts = { 
    main: {
        balance: 5000,
        history: [
            {title: 'Пополнение', amount: 1000},
            { title: 'Снятие', amount: -500 },
        ],
    },
    savings: {
        balance: 12500,
        history: [],
    },
}

const accountName = {
    main: 'Основной',
    savings: 'Накопительный',
}

function createApiError(code, message) {
    const error = new Error(message)
    error.code = code 
    return error
}

 /**
 * Контракт bankApi:
 * getAccount(type) -> Promise<AccountSnapshot | null>
 * deposit(type, amount) -> Promise<void>
 * withdraw(type, amount) -> Promise<void>
 * transfer(senderType, recipientType, amount) -> Promise<void>
 *
 * Ошибки операций: Error с полями code и message.
 */

window.bankApi = {
    async getAccount(accountType) {
        const account = accounts[accountType]

        if(! account) {
            return null
        }

        return {
            balance: account.balance,
            history: account.history.map((transaction) => ({...transaction}))
        }
    },
    async deposit(accountType, amount) {
        const account = accounts[accountType]

        if(!account) {
            throw createApiError('ACCOUNT_NOT_FOUND', 'Счёт не найден')
        }
        if(!Number.isSafeInteger(amount) || amount <= 0){
            throw createApiError('INVALID_AMOUNT', 'Введи положительную целую сумму')
        }
        account.balance += amount
        account.history.unshift({
            title: "Пополнение",
            amount
        })
    },
   async withdraw(accountType, amount) {
        const account = accounts[accountType]

        if(!account) {
            throw createApiError('ACCOUNT_NOT_FOUND', 'Счёт не найден')
        }

        if(!Number.isSafeInteger(amount) || amount <= 0){
            throw createApiError('INVALID_AMOUNT', 'Введи положительную целую сумму')
        }
        if(amount > account.balance) {
            throw createApiError('INSUFFICIENT_FUNDS', 'На счёте недостаточно средств')
        }

        account.balance -= amount
        account.history.unshift({
            title: 'Снятие',
            amount: - amount,
        })
    },
    async transfer(senderType, recipientType, amount) {
        const sender = accounts[senderType]
        const recipient = accounts[recipientType]

        if(!sender || !recipient){
            throw createApiError('ACCOUNT_NOT_FOUND', 'Счёт не найден')
        }
        if (senderType === recipientType){
            throw createApiError('TRANSFER_TO_SAME_ACCOUNT', 'Выбери другой счёт для перевода')
        }
        if(!Number.isSafeInteger(amount) || amount <= 0) {
            throw createApiError('INVALID_AMOUNT', 'Введи положительную целую сумму')
        }
        if(amount > sender.balance){
            throw createApiError('INSUFFICIENT_FUNDS', 'На счёте недостаточно средств')
        }
        sender.balance -= amount
        recipient.balance += amount

        sender.history.unshift({
            title: `Перевод на счёт «${accountName[recipientType]}»`,
            amount: -amount,
        })

        recipient.history.unshift({
            title: `Перевод со счёта «${accountName[senderType]}»`,
            amount,
        })
    }
}