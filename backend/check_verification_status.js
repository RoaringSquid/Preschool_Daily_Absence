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

async function checkDatabase() {
    try {
        console.log('Checking current database structure and verification status data...\n');
        
        // 1. Check table structure
        console.log('=== TABLE STRUCTURE ===');
        const structureQuery = `
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns 
            WHERE table_name = 'absences_frontend' 
            AND column_name LIKE '%verif%'
            ORDER BY ordinal_position;
        `;
        const structureResult = await pool.query(structureQuery);
        console.log('Verification-related columns:');
        structureResult.rows.forEach(row => {
            console.log(`- ${row.column_name}: ${row.data_type} (nullable: ${row.is_nullable})`);
        });
        
        // 2. Check actual data for today
        console.log('\n=== TODAY\'S ABSENCE DATA ===');
        const today = new Date().toISOString().split('T')[0];
        const dataQuery = `
            SELECT 
                id,
                student_full_name,
                class_name,
                verification_status,
                absence_date,
                created_at
            FROM absences_frontend 
            WHERE DATE(absence_date) = DATE($1)
            ORDER BY student_full_name;
        `;
        const dataResult = await pool.query(dataQuery, [today]);
        
        if (dataResult.rows.length === 0) {
            console.log('No absences found for today.');
        } else {
            console.log('Today\'s absences and their verification_status values:');
            dataResult.rows.forEach(row => {
                console.log(`- ${row.student_full_name} (${row.class_name}): verification_status = ${row.verification_status === null ? 'NULL' : `'${row.verification_status}'`}`);
            });
        }
        
        // 3. Check if verified_status column still exists
        console.log('\n=== CHECK FOR OLD COLUMN ===');
        const oldColumnQuery = `
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'absences_frontend' 
            AND column_name = 'verified_status';
        `;
        const oldColumnResult = await pool.query(oldColumnQuery);
        if (oldColumnResult.rows.length > 0) {
            console.log('WARNING: Old "verified_status" column still exists!');
            
            // Check if it has data
            const oldDataQuery = `SELECT COUNT(*) as count FROM absences_frontend WHERE verified_status IS NOT NULL`;
            const oldDataResult = await pool.query(oldDataQuery);
            console.log(`Records with verified_status data: ${oldDataResult.rows[0].count}`);
        } else {
            console.log('Good: Old "verified_status" column has been removed.');
        }
        
        // 4. Summary of verification_status distribution
        console.log('\n=== VERIFICATION STATUS SUMMARY ===');
        const summaryQuery = `
            SELECT 
                verification_status,
                COUNT(*) as count
            FROM absences_frontend 
            WHERE DATE(absence_date) = DATE($1)
            GROUP BY verification_status
            ORDER BY verification_status;
        `;
        const summaryResult = await pool.query(summaryQuery, [today]);
        
        if (summaryResult.rows.length > 0) {
            console.log('Distribution of verification_status values for today:');
            summaryResult.rows.forEach(row => {
                const status = row.verification_status === null ? 'NULL (Not Set)' : row.verification_status;
                console.log(`- ${status}: ${row.count} records`);
            });
        }
        
    } catch (error) {
        console.error('Error checking database:', error);
    } finally {
        await pool.end();
    }
}

checkDatabase();