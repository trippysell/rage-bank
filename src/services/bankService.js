const accounts = require('../repositories/accountRepository')
const {BankError} = require('../errors')
const {assertValidId} = require('../validation')

async function getBalance(billId) {
    assertValidId(billId)
    const account = await accounts.findById(billId)
    if (!account) {
        throw new BankError('ACCOUNT_NOT_FOUND', 'Банковский счет не найден')
    }
    return account.balance;
}
module.exports = { getBalance }