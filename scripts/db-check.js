
async function main() {
    const pool = require('../src/db')
    try {
        await pool.execute('SELECT 1 AS ok')
        console.info('Подключение к базе данных успешно')
    } catch (err) {
        console.error('Ошибка запроса к базе данных:', err)
        process.exitCode = 1
    } finally {
        await pool.end()
    }
}

main()
