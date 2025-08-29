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

async function checkForeignKeys() {
    try {
        const query = `
            SELECT 
                tc.constraint_name, 
                tc.table_name, 
                kcu.column_name, 
                ccu.table_name AS foreign_table_name,
                ccu.column_name AS foreign_column_name 
            FROM information_schema.table_constraints AS tc 
            JOIN information_schema.key_column_usage AS kcu ON tc.constraint_name = kcu.constraint_name
            JOIN information_schema.constraint_column_usage AS ccu ON ccu.constraint_name = tc.constraint_name
            WHERE tc.table_name = 'absences_frontend' AND tc.constraint_type = 'FOREIGN KEY'
        `;
        
        const result = await pool.query(query);
        
        console.log('Foreign Key Constraints for absences_frontend table:');
        console.log('='.repeat(60));
        
        if (result.rows.length === 0) {
            console.log('No foreign key constraints found for absences_frontend table.');
        } else {
            result.rows.forEach((row, index) => {
                console.log(`${index + 1}. Constraint: ${row.constraint_name}`);
                console.log(`   Table: ${row.table_name}`);
                console.log(`   Column: ${row.column_name}`);
                console.log(`   References: ${row.foreign_table_name}.${row.foreign_column_name}`);
                console.log('');
            });
        }
        
    } catch (error) {
        console.error('Error checking foreign keys:', error.message);
    } finally {
        await pool.end();
    }
}

checkForeignKeys();