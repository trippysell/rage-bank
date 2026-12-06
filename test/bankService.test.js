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
const { BankError } = require('../src/errors');


async function resetFixtures() {
    await pool.execute('DELETE FROM transactions')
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

after(async () => {
    await pool.end()
})