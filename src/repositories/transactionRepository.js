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

module.exports = { create }