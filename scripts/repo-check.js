const { withTransaction } = require('../src/transaction')
const { decreaseCash } = require('../src/repositories/characterRepository');
const { decreaseBalance } = require("../src/repositories/accountRepository");
const pool  = require('../src/db');

class Rollback extends Error {}

async function inRollback(fn) {
    try {
        await withTransaction(async (conn) => {
            await fn(conn);
            throw new Rollback();
        });
    } catch (err) {
        if(!(err instanceof Rollback)) throw err;
    }
}

async function getCash(characterId) {
    const [rows] = await pool.execute(
        'SELECT cash FROM characters WHERE id = ?', [characterId]
    )
    return rows[0].cash
} 
async function getBalance(billId) {
    const [rows] = await pool.execute(
        'SELECT balance FROM bank_accounts WHERE bill_id = ?', [billId]
    )
    return rows[0].balance 
}

async function main() {
    try {
        try{
            const before = await getCash(1)
            let cashUpdated;
            await inRollback(async (conn) => {
                cashUpdated = await decreaseCash(1, 100, conn);
                if (!cashUpdated) {
                    throw new Error('decreaseCash не обновил строку');
                }
            })
             
            const after = await getCash(1)
            const passed = before === after
            console.log(passed ? "OK: откат сохранил наличные" : "Fail: наличные изменились")
            if(!passed) {
                process.exitCode = 1 
            }
            console.log({before, after})

            const balanceBefore = await getBalance(1)
            let balanceUpdated;
            await inRollback(async (conn) => {
                balanceUpdated = await decreaseBalance(1, 100, conn);
                if (!balanceUpdated) {
                    throw new Error('decreaseBalance не обновил строку');
                }
            })

            const balanceAfter = await getBalance(1)
            const balancePassed = balanceBefore === balanceAfter
            console.log(balancePassed ? "OK: откат сохранил баланс" : "FAIL: баланс изменился")
            if(!balancePassed){
                process.exitCode = 1
            }
            console.log({balanceBefore, balanceAfter})

        } catch(err){
            process.exitCode = 1
            console.error(err)
            
        }
    } finally{await pool.end()}
}

main()
