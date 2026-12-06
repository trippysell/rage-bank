require('dotenv').config()

const { readFile } = require('node:fs/promises')
const path = require('node:path')

const EXPECTED_DATABASE = 'rage_bank'
const EXPECTED_HOST = '127.0.0.1'
const EXPECTED_PORT = 3307

function splitStatements(sql) {
    return sql 
        .split(';')
        .map((statement) => statement.trim())
        .filter(Boolean)
}

async function main() {
    let pool 

    try {
        if(process.env.DB_HOST !== EXPECTED_HOST ||
            Number(process.env.DB_PORT) !== EXPECTED_PORT ||
            process.env.DB_NAME !== EXPECTED_DATABASE
        ) {
            throw new Error(
                `Сброс разрешён только для базы ${EXPECTED_DATABASE} на порту ${EXPECTED_PORT}`
            )
        }
        pool = require('../src/db')

        const schemaPath = path.join(__dirname, '..', 'sql', '001_init.sql')
        const seedPath = path.join(__dirname, '..', 'sql', '002_seed.sql')

        const schemaSql = await readFile(schemaPath, 'utf8')
        const seedSql = await readFile(seedPath, 'utf8')

        for(const statement of splitStatements(schemaSql)){
            await pool.query(statement)
        }

        for (const statement of splitStatements(seedSql)) {
            await pool.query(statement)
        }

        console.info(`База ${EXPECTED_DATABASE} пересоздана и заполнена`)

    } catch (err) {
        console.error('Не удалось подготовить сброс базы:', err)
        process.exitCode = 1 
    } finally {
        if(pool) {
            await pool.end()
        }
    }
}

main()