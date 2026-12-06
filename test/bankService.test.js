require('dotenv').config();

process.env.DB_HOST = '127.0.0.1';
process.env.DB_PORT = '3308';
process.env.DB_USER = 'rage_test';
process.env.DB_NAME = 'rage_bank_test';
process.env.DB_PASSWORD = process.env.MYSQL_PASSWORD;

const { test, after, beforeEach } = require("node:test")
const assert = require('node:assert/strict')
const pool = require('../src/db')
const bank = require('../src/services/bankService')
const accounts = require('../src/repositories/accountRepository')
const { BankError } = require('../src/errors');




async function resetFixtures() {
    await pool.execute('DELETE FROM transactions')
    await pool.execute('DELETE FROM bank_accounts WHERE character_id = 1 AND bill_type = "savings"')
    await pool.execute(`UPDATE characters SET cash = CASE id WHEN 1 THEN 5000 WHEN 2 THEN 1000 WHEN 3 THEN 50 END WHERE id IN (1, 2, 3)`)
    await pool.execute('UPDATE bank_accounts SET balance = CASE bill_id WHEN 1 THEN 400 WHEN 2 THEN 700 WHEN 3 THEN 0 END WHERE bill_id IN (1, 2, 3)');
}
beforeEach(resetFixtures)

async function getCash(characterId) {
    const [rows] = await pool.execute('SELECT cash FROM characters WHERE id = ?', [characterId])
    return rows[0].cash
}

test('getBalance возвращает баланс существующего счёта', async () => {
    const balance = await bank.getBalance(1)

    assert.equal(balance, 400)
})
test('getBalance сообщает, если счёт не найден', async () => {
    await assert.rejects(bank.getBalance(999), 
    (err) => err instanceof BankError && err.code === "ACCOUNT_NOT_FOUND"
    )
})

test('deposit уменьшает наличные и увеличивает баланс счёта', async () => {
    const cashBefore = await getCash(1)
    const balanceBefore = await bank.getBalance(1)

    await bank.deposit(1, 1, 100)

    const cashAfter = await getCash(1)
    const balanceAfter = await bank.getBalance(1)

    assert.equal(cashAfter, cashBefore - 100)
    assert.equal(balanceAfter, balanceBefore + 100)
})

test('deposit сообщает об ошибке, если наличных не хватает', async () => {
    const cashBefore = await getCash(3)
    const balanceBefore = await bank.getBalance(3)

    await assert.rejects(bank.deposit(3, 3, 100), 
    (err) => err instanceof BankError && err.code === 'INSUFFICIENT_CASH'
    )
    const cashAfter = await getCash(3)
    const balanceAfter = await bank.getBalance(3)

    assert.equal(cashAfter, cashBefore)
    assert.equal(balanceAfter, balanceBefore)
})

test('withdraw увеличивает наличные и уменьшает баланс счёта', async () => {
    const cashBefore = await getCash(1)
    const balanceBefore = await bank.getBalance(1)

    await bank.withdraw(1, 1, 100)

    const cashAfter = await getCash(1)
    const balanceAfter = await bank.getBalance(1)

    assert.equal(cashAfter, cashBefore + 100)
    assert.equal(balanceAfter, balanceBefore - 100)
})

test('transfer уменьшает деньги отправителя и увеличивает деньги получателя', async () => {
    const balanceBefore = await bank.getBalance(1)
    const secondBalanceBefore = await bank.getBalance(2)

    await bank.transfer(1, 1, 2, 50)

    const balanceAfter = await bank.getBalance(1)
    const secondBalanceAfter = await bank.getBalance(2)

    assert.equal(balanceAfter, balanceBefore - 50)
    assert.equal(secondBalanceAfter, secondBalanceBefore + 50)
})

test('transfer сообщает об ошибке, одинаковый ID отправителя и получателя', async () => {
    const balanceBefore = await bank.getBalance(1)
    await assert.rejects(bank.transfer(1, 1, 1, 50),
    (err) => err instanceof BankError && err.code === 'TRANSFER_TO_SAME_ACCOUNT'
    )

    const balanceAfter = await bank.getBalance(1)

    assert.equal(balanceAfter, balanceBefore)
})

test('transfer сообщает об ошибке, персонаж не владеет счетом', async () => {
    const balanceBefore = await bank.getBalance(1)

    await assert.rejects(bank.transfer(2, 1, 2, 50),
    (err) => err instanceof BankError && err.code === 'ACCOUNT_OWNER_MISMATCH'
    )

    const balanceAfter = await bank.getBalance(1)

    assert.equal(balanceAfter, balanceBefore)
})

test('transfer сообщает об ошибке, на счете не достаточно средств', async () => {
    const balanceBefore = await bank.getBalance(1)
    const secondBalanceBefore = await bank.getBalance(3)

    await assert.rejects(bank.transfer(3, 3, 1, 50),
    (err) => err instanceof BankError && err.code === 'INSUFFICIENT_FUNDS'
    )

    const balanceAfter = await bank.getBalance(1)
    const secondBalanceAfter = await bank.getBalance(3)

    assert.equal(balanceAfter, balanceBefore)
    assert.equal(secondBalanceAfter, secondBalanceBefore)
})

test('transfer проверяет два одновременных перевода', async () => {
    const balanceBefore = await bank.getBalance(1)
    const secondBalanceBefore = await bank.getBalance(2)

    await Promise.all([
        bank.transfer(1, 1, 2, 25),
        bank.transfer(1, 1, 2, 25)
    ])

    const balanceAfter = await bank.getBalance(1)
    const secondBalanceAfter = await bank.getBalance(2)

    assert.equal(balanceAfter, balanceBefore - 50)
    assert.equal(secondBalanceAfter, secondBalanceBefore + 50)
})

test('OpenAccount создает персонажу счет savings', async () => {
    const billId = await bank.openAccount(1, 'savings')
    const account = await accounts.findById(billId)

    assert.equal(account.character_id, 1)
    assert.equal(account.bill_type, 'savings')
    assert.equal(account.balance, 0)
})

test('OpenAccount сообщает об ошибке, персонаж не найден', async () => {
    await assert.rejects(bank.openAccount(999, 'savings'),
    (err) => err instanceof BankError && err.code === 'CHARACTER_NOT_FOUND'
    )
})

test('OpenAccount сообщает об ошибке, неправильное название счета', async () => {
    await assert.rejects(bank.openAccount(1, 'crypto'),
    (err) => err instanceof BankError && err.code === 'INVALID_ACCOUNT_TYPE'
    )
})

test('OpenAccount сообщает об ошибке, такой счет уже создан', async () => {
    await assert.rejects(bank.openAccount(1, 'main'),
    (err) => err instanceof BankError && err.code === 'ACCOUNT_TYPE_ALREADY_EXISTS'
    )
})

test('getHistory сообщает об ошибке, если счёт не найден', async () => {
    await assert.rejects(bank.getHistory(999),
    (err) => err instanceof BankError && err.code === 'ACCOUNT_NOT_FOUND'
    )
})

test('getHistory отклоняет нулевой лимит', async () => {
    await assert.rejects(bank.getHistory(1, 0),
    (err) => err instanceof BankError && err.code === 'INVALID_LIMIT'
    )
})

test('getHistory ограничивает количество и возвращает последние операции', async () => {
    await bank.transfer(1, 1, 2, 25)
    await bank.deposit(1, 1, 100)
    await bank.withdraw(1, 1, 100)

    const history = await bank.getHistory(1, 2)

    assert.equal(history.length, 2)
    assert.deepEqual(
        history.map(({ transaction_type, amount}) => ({transaction_type, amount})),
        [
            {transaction_type: 'withdraw', amount: 100},
            {transaction_type: 'deposit', amount: 100}
        ]
)
})

after(async () => {
    await pool.end()
})