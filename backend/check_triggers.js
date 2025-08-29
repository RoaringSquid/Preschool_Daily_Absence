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

async function checkTriggers() {
    try {
        const query = `
            SELECT trigger_name, event_manipulation, action_statement 
            FROM information_schema.triggers 
            WHERE event_object_table = 'absences_frontend'
        `;
        
        const result = await pool.query(query);
        
        console.log('Triggers for absences_frontend table:');
        console.log('='.repeat(50));
        
        if (result.rows.length === 0) {
            console.log('No triggers found for absences_frontend table.');
        } else {
            result.rows.forEach((row, index) => {
                console.log(`${index + 1}. Trigger: ${row.trigger_name}`);
                console.log(`   Event: ${row.event_manipulation}`);
                console.log(`   Action: ${row.action_statement}`);
                console.log('');
            });
        }
        
    } catch (error) {
        console.error('Error checking triggers:', error.message);
    } finally {
        await pool.end();
    }
}

checkTriggers();