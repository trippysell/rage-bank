const pool = require('../src/db')
const { withTransaction } = require('../src/transaction')

async function getCash(characterId) {
    const [rows] = await pool.execute('SELECT cash FROM characters WHERE id = ?', [characterId])
    return rows[0].cash;
}

function updateThenFail() {
    return withTransaction(async (connect) => {
        await connect.execute('UPDATE characters SET cash = cash + 1 WHERE id = ?', [1])
        throw new Error('boom')
    })
}

async function main() {
    try {
        try{
            const before = await getCash(1)
            await withTransaction(async (conn) => {
                await conn.execute('UPDATE characters SET cash = cash + 1 WHERE id = ?', [1])
            })
            const after = await getCash(1);
            const ok = after === before + 1;
            console.log(ok ? "OK" : "FAIL", 'Сценарий 1 (успех): было', before, 'стало', after)
        }catch(err){
            console.log('FAIL', err)
            process.exitCode = 1
        }
        const beforeRollback = await getCash(1);
        let errorsReached = false;
        try{
            await updateThenFail();
            console.log('FAIL Сценарий 2: исключение не выброшено')
        } catch (err){
            console.log('Поймана ошибка:', err.name, err.message);
            errorsReached = err.message === 'boom';
            const afterRollBack = await getCash(1);
            const ok = errorsReached && afterRollBack === beforeRollback;
            console.log(ok ? 'OK  ' : 'FAIL', 'Сценарий 2 (откат): ошибка дошла:', errorsReached, ', было', beforeRollback, ', стало', afterRollBack)
        }
        
        const beforeLoop = await getCash(1);
        for(let i = 0; i < 15; i++){
            try { 
                await updateThenFail()
            } catch (err) {
                if(err.message !== 'boom') throw err
            }
        }
        const afterLoop = await getCash(1)
        const ok = afterLoop === beforeLoop;
        console.log(ok ? 'OK  ' : 'FAIL', 'Сценарий 3 (15 откатов подряд): было', beforeLoop, ', стало', afterLoop)
    }finally{await pool.end()}
}

main()