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

async function checkRoutineDef() {
    try {
        const query = `
            SELECT routine_definition 
            FROM information_schema.routines 
            WHERE routine_name = 'populate_from_absences_frontend'
        `;
        
        const result = await pool.query(query);
        
        console.log('Routine definition for populate_from_absences_frontend():');
        console.log('='.repeat(80));
        
        if (result.rows.length === 0) {
            console.log('Routine populate_from_absences_frontend not found.');
        } else {
            console.log(result.rows[0].routine_definition);
        }
        
    } catch (error) {
        console.error('Error checking routine definition:', error.message);
    } finally {
        await pool.end();
    }
}

checkRoutineDef();