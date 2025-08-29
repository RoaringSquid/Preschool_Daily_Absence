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

async function testExactQuery() {
    try {
        const today = new Date().toISOString().split('T')[0];
        console.log('Testing exact query used by backend for date:', today);
        
        const query = `
            SELECT 
                id,
                student_full_name as student_name,
                class_name,
                absence_reason as reason,
                TO_CHAR(absence_date, 'YYYY-MM-DD') as absence_date,
                created_at as reported_at,
                NULL as phone_system_call_id,
                absence_status as status,
                NULL as notes,
                original_message,
                phone_number,
                verification_status
            FROM absences_frontend 
            WHERE DATE(absence_date) = DATE($1) 
            ORDER BY class_name, student_full_name
        `;
        
        console.log('\n=== EXECUTING EXACT BACKEND QUERY ===');
        const result = await pool.query(query, [today]);
        
        console.log('Query result:');
        console.log(JSON.stringify(result.rows, null, 2));
        
        console.log('\n=== FIELD CHECK ===');
        if (result.rows.length > 0) {
            const firstRow = result.rows[0];
            console.log('Fields in first result:', Object.keys(firstRow));
            console.log('verification_status field present:', 'verification_status' in firstRow);
            console.log('verification_status value:', firstRow.verification_status);
        }
        
    } catch (error) {
        console.error('Error testing query:', error);
    } finally {
        await pool.end();
    }
}

testExactQuery();