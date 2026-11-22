const {inspect } = require('node:util')
const { assertValidAmount } = require('../src/validation')
const { BankError } = require('../src/errors')

function passes(check, value){
    try{
        check(value);
        return true
    } catch(err){
        if(err instanceof BankError) return false
        throw err;
    }
}

const amountCases = [
    [100, true],
    [Number.MAX_SAFE_INTEGER, true],
    [0, false],
    [Number.MAX_SAFE_INTEGER + 1, false],
    [-100, false],
    [' ', false],
    [BigInt(10n), false],
    [NaN, false],
    [1.5, false],
    ['100', false],
]

let failed = 0 
for( const [value, shouldPass] of amountCases) {
    const actual = passes(assertValidAmount, value);
    const ok = actual === shouldPass;
    if(!ok) failed++
    console.log(ok ? 'OK': 'FAIL', inspect(value), '--', actual ? 'принято' : 'отколонено');
}

console.log(failed === 0 ? "Все тесты пройдены!" : `Провелено тестов: ${failed}`)
process.exitCode = failed === 0 ? 0 : 1;