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

async function checkVerificationUpdate() {
    try {
        console.log('Checking verification status for Manni Vattapally (ID: 30)...\n');
        
        const query = `
            SELECT 
                id,
                student_full_name,
                verification_status,
                updated_at
            FROM absences_frontend 
            WHERE id = 30;
        `;
        
        const result = await pool.query(query);
        
        if (result.rows.length > 0) {
            const record = result.rows[0];
            console.log('Current status:');
            console.log(`- Student: ${record.student_full_name}`);
            console.log(`- Verification Status: ${record.verification_status}`);
            console.log(`- Last Updated: ${record.updated_at}`);
        } else {
            console.log('No record found with ID 30');
        }
        
    } catch (error) {
        console.error('Error checking verification status:', error);
    } finally {
        await pool.end();
    }
}

checkVerificationUpdate();