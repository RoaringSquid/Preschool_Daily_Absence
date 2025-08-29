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

async function checkColumns() {
    try {
        const query = `
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns 
            WHERE table_name = 'absences_frontend'
            ORDER BY ordinal_position
        `;
        
        const result = await pool.query(query);
        
        console.log('Columns for absences_frontend table:');
        console.log('='.repeat(80));
        console.log('Column Name'.padEnd(25) + 'Data Type'.padEnd(20) + 'Nullable'.padEnd(10) + 'Default');
        console.log('-'.repeat(80));
        
        if (result.rows.length === 0) {
            console.log('No columns found for absences_frontend table.');
        } else {
            result.rows.forEach((row) => {
                const columnName = (row.column_name || '').padEnd(25);
                const dataType = (row.data_type || '').padEnd(20);
                const nullable = (row.is_nullable || '').padEnd(10);
                const defaultValue = row.column_default || 'NULL';
                
                console.log(columnName + dataType + nullable + defaultValue);
            });
        }
        
    } catch (error) {
        console.error('Error checking columns:', error.message);
    } finally {
        await pool.end();
    }
}

checkColumns();