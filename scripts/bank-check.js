require('dotenv').config()

// Этот скрипт и все репозитории используют только отдельную тестовую БД.
process.env.DB_HOST = '127.0.0.1'
process.env.DB_PORT = '3308'
process.env.DB_USER = 'rage_test'
process.env.DB_NAME = 'rage_bank_test'
process.env.DB_PASSWORD = process.env.MYSQL_PASSWORD

const pool = require('../src/db')
const bank = require('../src/services/bankService')
const { BankError } = require('../src/errors')
const transactions = require('../src/repositories/transactionRepository')
const accounts = require('../src/repositories/accountRepository')


async function expectBankError(label, fn, expectedCode) {
    try {
        await fn();
        console.error(`FAIL: ${label} - ошибка не выброшена`)
        process.exitCode = 1;
    } catch(err) {
        const passed = err instanceof BankError && err.code === expectedCode;

        console.log(
            passed ? `OK: ${label}` : `FAIL: ${label}`,
            `код ошибки: ${err.code}`
        )

        if(!passed) {
            process.exitCode = 1;
        }
    }
    
}
async function getCash(characterId) {
    const [rows] = await pool.execute(
        'SELECT cash FROM characters WHERE id = ?',
        [characterId]
    )
    return rows[0]?.cash
}

async function getTransactionCount(type) {
    const [rows] = await pool.execute(
        "SELECT COUNT(*) AS count FROM transactions WHERE transaction_type = ?", [type]
    )
    return Number(rows[0].count)
}

function assertEqual(label, actual, expected) {
    const passed = actual === expected
    console.log(passed ? `OK: ${label}` : `FAIL: ${label}`, { actual, expected })
    if (!passed) process.exitCode = 1
}

async function resetFixtures() {
    await pool.execute('DELETE FROM transactions')
    await pool.execute("DELETE FROM bank_accounts WHERE character_id = 1 AND bill_type = 'savings'")
    await pool.execute('UPDATE characters SET cash = CASE id WHEN 1 THEN 5000 WHEN 2 THEN 1000 WHEN 3 THEN 50 END WHERE id IN (1, 2, 3)')
    await pool.execute('UPDATE bank_accounts SET balance = CASE bill_id WHEN 1 THEN 400 WHEN 2 THEN 700 WHEN 3 THEN 0 END WHERE bill_id IN (1, 2, 3)')
}

async function main() {
    try {
        await resetFixtures()

        await expectBankError(
            'getBalance: счёт не найден',
            () => bank.getBalance(999),
            'ACCOUNT_NOT_FOUND'
        );
        await expectBankError(
            'некорректный ID: строка',
            () => bank.getBalance('abc'),
            'INVALID_ID'
        );
        await expectBankError(
            'отрицательный ID',
            () => bank.getBalance(-1),
            'INVALID_ID'
        );
        await expectBankError(
            'дробный ID',
            () => bank.getBalance(1.5),
            'INVALID_ID'
        );
        await expectBankError(
            'deposit: счёт не найден',
            () => bank.deposit(1, 999, 100),
            'ACCOUNT_NOT_FOUND'
        )
        await expectBankError(
            'deposit: чужой счёт',
            () => bank.deposit(1, 2, 100),
            'ACCOUNT_OWNER_MISMATCH'
        )
        await expectBankError(
            'deposit: недостаточно наличных',
            () => bank.deposit(3, 3, 100),
            'INSUFFICIENT_CASH'
        )
        await expectBankError( 
            'withdraw: недостаточно средств на счёте',
            () => bank.withdraw(3, 3, 100),
            'INSUFFICIENT_FUNDS'
        )

        const cashBefore = await getCash(1)
        const balanceBefore = await bank.getBalance(1)
        const transactionsBefore = await getTransactionCount('deposit')
        await bank.deposit(1, 1, 100)
        const cashAfter = await getCash(1)
        const balanceAfter = await bank.getBalance(1)
        const transactionsAfter = await getTransactionCount('deposit')

        assertEqual('deposit уменьшает наличные', cashAfter, cashBefore - 100)
        assertEqual('deposit увеличивает баланс', balanceAfter, balanceBefore + 100)
        assertEqual('deposit добавляет запись истории', transactionsAfter, transactionsBefore + 1)

        const withdrawCashBefore = await getCash(1)
        const withdrawBalanceBefore = await bank.getBalance(1)
        const withdrawalsBefore = await getTransactionCount('withdraw')
        await bank.withdraw(1, 1, 100)
        const withdrawCashAfter = await getCash(1)
        const withdrawBalanceAfter = await bank.getBalance(1)
        const withdrawalsAfter = await getTransactionCount('withdraw')

        assertEqual('withdraw увеличивает наличные', withdrawCashAfter, withdrawCashBefore + 100)
        assertEqual('withdraw уменьшает баланс', withdrawBalanceAfter, withdrawBalanceBefore - 100)
        assertEqual('withdraw добавляет запись истории', withdrawalsAfter, withdrawalsBefore + 1)

        const rollbackCashBefore = await getCash(1)
        const rollbackBalanceBefore = await bank.getBalance(1)
        const rollbackDepositsBefore = await getTransactionCount('deposit')
        const originalCreate = transactions.create
        let forcedErrorReached = false

        transactions.create = async () => {
            throw new Error('Тестовая ошибка записи истории')
        }

        try {
            await bank.deposit(1, 1, 100)
        } catch (err) {
            forcedErrorReached = err.message === 'Тестовая ошибка записи истории'
        } finally {
            transactions.create = originalCreate
        }

        const rollbackCashAfter = await getCash(1)
        const rollbackBalanceAfter = await bank.getBalance(1)
        const rollbackDepositsAfter = await getTransactionCount('deposit')

        assertEqual('ошибка записи истории дошла до теста', forcedErrorReached, true)
        assertEqual('откат сохраняет наличные', rollbackCashAfter, rollbackCashBefore)
        assertEqual('откат сохраняет баланс', rollbackBalanceAfter, rollbackBalanceBefore)
        assertEqual('откат не оставляет запись истории', rollbackDepositsAfter, rollbackDepositsBefore)

        await expectBankError(
            'transfer: нельзя перевести на тот же счёт',
            () => bank.transfer(1, 1, 1, 50),
            'TRANSFER_TO_SAME_ACCOUNT'
        )
        await expectBankError(
            'transfer: отправитель не владелец счёта',
            () => bank.transfer(2, 1, 2, 50),
            'ACCOUNT_OWNER_MISMATCH'
        )
        await expectBankError(
            'transfer: недостаточно средств',
            () => bank.transfer(3, 3, 1, 50),
            'INSUFFICIENT_FUNDS'
        )

        const senderBalanceBefore = await bank.getBalance(1)
        const receiverBalanceBefore = await bank.getBalance(2)
        const transfersBefore = await getTransactionCount('transfer')
        await bank.transfer(1, 1, 2, 50)
        assertEqual('transfer списывает со счёта отправителя', await bank.getBalance(1), senderBalanceBefore - 50)
        assertEqual('transfer зачисляет получателю', await bank.getBalance(2), receiverBalanceBefore + 50)
        assertEqual('transfer записывает историю', await getTransactionCount('transfer'), transfersBefore + 1)

        const concurrentSenderBefore = await bank.getBalance(1)
        const concurrentReceiverBefore = await bank.getBalance(2)
        await Promise.all([
            bank.transfer(1, 1, 2, 25),
            bank.transfer(1, 1, 2, 25),
        ])
        assertEqual('параллельные переводы: баланс отправителя', await bank.getBalance(1), concurrentSenderBefore - 50)
        assertEqual('параллельные переводы: баланс получателя', await bank.getBalance(2), concurrentReceiverBefore + 50)

        await expectBankError(
            'openAccount: персонаж не найден',
            () => bank.openAccount(999, 'savings'),
            'CHARACTER_NOT_FOUND'
        )
        await expectBankError(
            'openAccount: неизвестный тип',
            () => bank.openAccount(1, 'crypto'),
            'INVALID_ACCOUNT_TYPE'
        )

        const newSavingsBillId = await bank.openAccount(1, 'savings')
        const characterAccounts = await accounts.findByCharacterId(1)
        assertEqual('openAccount возвращает ID нового счёта', Number.isInteger(newSavingsBillId), true)
        assertEqual('персонаж может иметь savings вместе с main', characterAccounts.length, 2)
        await expectBankError(
            'openAccount: тип уже существует',
            () => bank.openAccount(1, 'savings'),
            'ACCOUNT_TYPE_ALREADY_EXISTS'
        )

        await expectBankError(
            'getHistory: лимит не положительный',
            () => bank.getHistory(1, 0),
            'INVALID_LIMIT'
        )
        await expectBankError(
            'getHistory: счёт не найден',
            () => bank.getHistory(999),
            'ACCOUNT_NOT_FOUND'
        )

        const history = await bank.getHistory(1, 2)
        assertEqual('getHistory соблюдает лимит', history.length, 2)
        assertEqual(
            'getHistory сортирует от новых к старым',
            history[0].transaction_id > history[1].transaction_id,
            true
        )
        assertEqual('getHistory пустого счёта возвращает пустой список', (await bank.getHistory(3)).length, 0)
    } catch (err) {
        process.exitCode = 1
        console.error(err)
    } finally {
        await pool.end()
    }
}

main()
