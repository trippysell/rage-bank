const test = require('node:test')
const assert = require('node:assert/strict')
const { assertValidAmount, assertValidId } = require('../src/validation')

test('Принимает положительную сумму', () => {
    assert.equal(assertValidAmount(100), undefined)
})

test('отклоняет некорректную сумму с кодом INVALID_AMOUNT', () => {
    for(const amount  of [0, -5, 1.5, '100', NaN]) {
        assert.throws(() => assertValidAmount(amount),
        (err) => err.code === 'INVALID_AMOUNT'
        )
    }
})

test('Принимает положительный идентификатор', () => {
    assert.equal(assertValidId(42), undefined)
})

test('отклоняет некорректный ID с кодом INVALID_ID', () =>{
    for(const id of [0, -1, 1.5, '1', NaN]){
        assert.throws(() => assertValidId(id),
        (err) => err.code === 'INVALID_ID'
    )
    }
})