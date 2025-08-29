const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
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

async function setupClasses() {
    try {
        console.log('Connecting to database...');
        
        // Read and execute the SQL file
        const sqlPath = path.join(__dirname, 'create_classes_table.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');
        
        await pool.query(sql);
        console.log('Classes table created and populated successfully');
        
        // Verify the data
        const result = await pool.query('SELECT * FROM classes ORDER BY id');
        console.log('Classes in database:');
        result.rows.forEach(row => {
            console.log(`- ${row.class_name} (${row.teacher_name}, capacity: ${row.capacity})`);
        });
        
    } catch (error) {
        console.error('Error setting up classes:', error);
    } finally {
        await pool.end();
    }
}

setupClasses();