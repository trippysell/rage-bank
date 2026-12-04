const pool = require('../db')

async function decreaseCash(characterId, amount, conn = pool) {
    const [result] = await conn.execute(
        'UPDATE characters SET cash = cash - ? WHERE id = ? AND cash >= ?',
        [amount, characterId, amount]
    )
    return result.affectedRows === 1
}
async function increaseCash(characterId, amount, conn = pool) {
    const [result] = await conn.execute(
        'UPDATE characters SET cash = cash + ? WHERE id = ?',
        [amount, characterId]
    )
    return result.affectedRows === 1
}


module.exports = { decreaseCash, increaseCash }