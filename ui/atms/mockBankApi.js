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

window.mockBankApi = {
    getAccount(accountType) {
        return accounts[accountType] ?? null
    },
    deposit(accountType, amount) {
        const account = accounts[accountType]

        if(!account) {
            throw new Error('Счет не найден')
        }
        account.balance += amount
        account.history.unshift({
            title: "Пополнение",
            amount
        })
        return account
    },
    withdraw(accountType, amount) {
        const account = accounts[accountType]

        if(!account) {
            throw new Error('Счет не найден')
        }

        account.balance -= amount
        account.history.unshift({
            title: 'Снятие',
            amount: - amount,
        })
        return account
    },
    transfer(senderType, recipientType, amount) {
        const sender = accounts[senderType]
        const recipient = accounts[recipientType]

        if(!sender || !recipient){
            throw new Error('Счёт не найден')
        }
        if (senderType === recipientType){
            throw new Error('Выбери другой счёт для перевода')
        }
        if(!Number.isSafeInteger(amount) || amount <= 0) {
            throw new Error('Введи положительную целую сумму')
        }
        if(amount > sender.balance){
            throw new Error('На счёте недостаточно средств')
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