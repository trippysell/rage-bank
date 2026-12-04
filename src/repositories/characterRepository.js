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
async function findById(characterId, conn = pool) {
    const [rows] = await conn.execute(
        "SELECT id FROM characters WHERE id = ?",
        [characterId]
    );
    return rows[0] || null
}

module.exports = { decreaseCash, increaseCash, findById,}