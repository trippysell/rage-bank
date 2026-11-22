const {inspect } = require('node:util')
const { assertValidAmount, assertValidId } = require('../src/validation')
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
const idCases = [
  [1, true],
  [42, true],
  [Number.MAX_SAFE_INTEGER, true],
  [0, false],
  [-1, false],
  [1.5, false],
  ['1', false],
  ['abc', false],
  ['1abc', false],
  ['', false],
  [' ', false],
  [NaN, false],
  [Infinity, false],
  [null, false],
  [undefined, false],
  [true, false],
  [10n, false],
];

function runSuite(title, check, cases) {
    console.log(`\n ${title}`)
    let failed = 0;
    for(const [value, shouldPass] of cases){
        const actual = passes(check, value)
        const ok = actual === shouldPass
        if(!ok) failed++
        console.log(ok ? "OK" : "FAIL", inspect(value), "--", actual ? 'принято' : 'отклонено')
    }
    return failed
}

const failed = 
    runSuite('Сумма', assertValidAmount, amountCases) + runSuite('Идентификатор', assertValidId, idCases)

console.log(failed === 0 ? 'Все тесты пройдены!' : `Провалено: ${failed}`)
process.exitCode = failed === 0 ? 0 : 1;