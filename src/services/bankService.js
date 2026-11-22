const accounts = require('../repositories/accountRepository')
const {BankError} = require('../errors')

async function getBalance(billId) {
    const account = await accounts.findById(billId)
    if (!account) {
        throw new BankError('ACCOUNT_NOT_FOUND', 'Банковский счет не найден')
    }
    return account.balance;
}
module.exports = { getBalance }