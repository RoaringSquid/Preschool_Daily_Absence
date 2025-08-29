const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'preschool.ctyo0iu00o7n.eu-north-1.rds.amazonaws.com',
    database: process.env.DB_NAME || 'preschool',
    password: process.env.DB_PASSWORD || 'onesound123',
    port: parseInt(process.env.DB_PORT) || 5432,
    ssl: {
        rejectUnauthorized: false
    }
});

async function checkFunctionDef2() {
    try {
        const query = `
            SELECT pg_get_functiondef((
                SELECT oid FROM pg_proc WHERE proname = 'populate_from_absences_frontend'
            ))
        `;
        
        const result = await pool.query(query);
        
        console.log('Function definition using subquery:');
        console.log('='.repeat(80));
        
        if (result.rows.length === 0) {
            console.log('Function populate_from_absences_frontend not found.');
        } else {
            console.log(result.rows[0].pg_get_functiondef);
        }
        
    } catch (error) {
        console.error('Error checking function definition:', error.message);
    } finally {
        await pool.end();
    }
}

checkFunctionDef2();