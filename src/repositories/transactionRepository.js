const pool = require('../db')

async function create(data, conn = pool) {
    const [result] = await conn.execute(
        `INSERT INTO transactions
            (sender_account_id, receiver_account_id, atm_id, amount, transaction_type, comment)
          VALUES (?, ?, ?, ?, ?, ?)`,
        [
            data.senderAccountId ?? null,
            data.receiverAccountId ?? null,
            data.atmId ?? null,
            data.amount,
            data.type,
            data.comment ?? null,
        ]
    )
    return result.insertId;
}

async function findByAccountId(billId, limit, conn = pool) {
    const [rows] = await conn.execute(
        `SELECT transaction_id, sender_account_id, receiver_account_id, 
            amount, transaction_type, comment, created_at
        FROM transactions
        WHERE sender_account_id = ? OR receiver_account_id = ? 
        ORDER BY created_at DESC, transaction_id DESC 
        LIMIT ?`, [billId, billId, limit]
    )
    return rows
}

module.exports = { create, findByAccountId}