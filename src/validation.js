const {inspect} = require("node:util")
const { BankError } = require('./errors')

function isPositiveSafeInteger(value) {
    return Number.isSafeInteger(value) && value > 0
}

function assertValidAmount(amount) {
    if(!isPositiveSafeInteger(amount)){
        throw new BankError('INVALID_AMOUNT', `Некорректная сумма: ${inspect(amount)}`)
    }
}

function assertValidId(id) {
    if(!isPositiveSafeInteger(id)){
        throw new BankError('INVALID_ID', `Некоректный индефикатор: ${inspect(id)}`)
    }
}

module.exports  = { assertValidAmount, assertValidId }