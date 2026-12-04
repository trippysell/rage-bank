const pool = require('../db')

async function findById(billId, conn = pool) {
    const [rows] = await conn.execute(
        "SELECT bill_id, character_id, balance, bill_type FROM bank_accounts WHERE bill_id = ?",
        [billId]
    );
    return rows[0] || null
}

async function findByIdForUpdate(billId, conn = pool) {
    const [rows] = await conn.execute(
         "SELECT bill_id, character_id, balance, bill_type FROM bank_accounts WHERE bill_id = ? FOR UPDATE",
         [billId]
    )
    return rows[0] || null
}

async function increaseBalance(billId, amount, conn = pool) {
    const [result] = await conn.execute(
        'UPDATE bank_accounts SET balance = balance + ? WHERE bill_id = ?',
        [amount, billId]
    )
    return result.affectedRows === 1
}

async function decreaseBalance(billId, amount, conn = pool) {
    const [result] = await conn.execute(
        'UPDATE bank_accounts SET balance = balance - ? WHERE bill_id = ? AND balance >= ?',
        [amount, billId, amount]
    )
    return result.affectedRows === 1
}

async function create(characterId, billType, conn = pool) {
    const [result] = await conn.execute(
        'INSERT INTO bank_accounts (character_id, bill_type) VALUES (?, ?)',
        [characterId, billType]
    )
    return result.insertId
}

async function findByCharacterId(characterId, conn = pool) {
    const [rows] = await conn.execute(
        'SELECT bill_id, character_id, balance, bill_type FROM bank_accounts WHERE character_id = ? ORDER BY bill_id',
        [characterId]
    )
    return rows
}

module.exports = { findById, findByIdForUpdate, increaseBalance, decreaseBalance, create, findByCharacterId}