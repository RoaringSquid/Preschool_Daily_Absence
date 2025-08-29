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

async function checkStudents() {
    try {
        console.log('Checking students in database...');
        
        const query = `
            SELECT s.student_full_name, s.class_id, c.class_name 
            FROM students s
            INNER JOIN classes c ON s.class_id = c.class_id
            ORDER BY c.class_name, s.student_full_name
            LIMIT 10
        `;
        
        const result = await pool.query(query);
        console.log('Sample students with their classes:');
        result.rows.forEach(row => {
            console.log(`- "${row.student_full_name}" (Class ID: ${row.class_id}, Class: ${row.class_name})`);
        });
        
    } catch (error) {
        console.error('Error checking students:', error);
    } finally {
        await pool.end();
    }
}

checkStudents();