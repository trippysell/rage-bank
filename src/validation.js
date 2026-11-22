const { BankError } = require('./errors')

function assertValidAmount(amount) {
    if(typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount <= 0){
        throw new BankError('INVALID_AMOUNT', `Некоректная сумма: ${amount}`)
    } 
}

function assertValidId(id) {
    const validString = typeof id === 'string' && id.trim().length > 0;
    const validNumber = typeof id === 'number' && !Number.isInteger(id) && id > 0

    if(!validString && !validNumber){
        throw new BankError('INVALID_ID', `Некоректный индефикатор: ${id}`)
    }
}

module.exports  = { assertValidAmount, assertValidId }