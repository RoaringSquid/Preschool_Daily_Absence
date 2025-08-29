const { Pool } = require('pg');
require('dotenv').config();

// Database connection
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

async function checkTables() {
    try {
        console.log('Checking database tables...');
        
        // Check if classes table exists
        const tablesResult = await pool.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name
        `);
        
        console.log('Tables in database:');
        tablesResult.rows.forEach(row => {
            console.log(`- ${row.table_name}`);
        });
        
        // If classes table exists, check its structure
        const classesExists = tablesResult.rows.some(row => row.table_name === 'classes');
        if (classesExists) {
            console.log('\nClasses table structure:');
            const columnsResult = await pool.query(`
                SELECT column_name, data_type 
                FROM information_schema.columns 
                WHERE table_name = 'classes'
                ORDER BY ordinal_position
            `);
            columnsResult.rows.forEach(row => {
                console.log(`- ${row.column_name}: ${row.data_type}`);
            });
            
            // Check data in classes table
            try {
                const dataResult = await pool.query('SELECT * FROM classes LIMIT 10');
                console.log('\nData in classes table:');
                console.log(dataResult.rows);
            } catch (err) {
                console.log('Error querying classes table:', err.message);
            }
        }
        
    } catch (error) {
        console.error('Error checking tables:', error);
    } finally {
        await pool.end();
    }
}

checkTables();