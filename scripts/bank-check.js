const pool = require('../src/db')
const bank = require('../src/services/bankService')
const {BankError} = require('../src/errors')

async function main() {
    try {
        try{
            const balance = await bank.getBalance(1)
            console.log('Баланс счета:', balance)
            console.log('Тип данных счета:', typeof balance)
        } catch(err){
            console.log('ошибка счета', err)
        }
        try{
            await bank.getBalance(999)
        }catch(err){
            console.log('err.name', err.name)
            console.log('err.code', err.code)
            console.log('err instanteof Bank', err instanceof BankError)
        } 
        console.log('--- getBalance("abc") ---')
        try {
            await bank.getBalance('abc')
            console.log('ОШИБКА: исключение не выброшено')
        }catch(err){
            console.log('err.code', err.code)
            console.log('err instanteof Bank', err instanceof BankError)
            
        }
        try{
            await bank.getBalance(-1)
            console.log('ОШИБКА: исключение не выброшено')
        }catch(err){
            console.log('err.code', err.code)
            console.log('err instanteof Bank', err instanceof BankError)
        }
        try { 
            await bank.getBalance(1.5)
            console.log('ОШИБКА: исключение не выброшено')
        } catch(err) {
            console.log('err.code', err.code)
            console.log('err instanteof Bank', err instanceof BankError)
        }
    }finally{await pool.end()}
    }

main()