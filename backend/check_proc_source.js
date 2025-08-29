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

async function checkProcSource() {
    try {
        const query = `
            SELECT proname, prosrc 
            FROM pg_proc 
            WHERE proname = 'populate_from_absences_frontend'
        `;
        
        const result = await pool.query(query);
        
        console.log('Procedure name and source:');
        console.log('='.repeat(80));
        
        if (result.rows.length === 0) {
            console.log('Function populate_from_absences_frontend not found.');
        } else {
            console.log('Function Name:', result.rows[0].proname);
            console.log('\nFunction Source:');
            console.log('-'.repeat(40));
            console.log(result.rows[0].prosrc);
        }
        
    } catch (error) {
        console.error('Error checking procedure source:', error.message);
    } finally {
        await pool.end();
    }
}

checkProcSource();