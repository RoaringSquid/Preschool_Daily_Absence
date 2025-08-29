const Database = require('./database/database.js');
const fs = require('fs');
const path = require('path');

async function runMigration() {
    const db = new Database();
    
    try {
        // Read the migration SQL
        const migrationPath = path.join(__dirname, 'add_verified_status_column.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
        
        console.log('Running migration to add verification_status column...');
        console.log('SQL:', migrationSQL);
        
        // Execute the migration
        await db.pool.query(migrationSQL);
        
        console.log('Migration completed successfully!');
        
        // Verify the column was added
        const result = await db.pool.query(`
            SELECT column_name, data_type, is_nullable, column_default 
            FROM information_schema.columns 
            WHERE table_name = 'absences_frontend' 
            ORDER BY ordinal_position
        `);
        
        console.log('Current table structure:');
        result.rows.forEach(row => {
            console.log(`- ${row.column_name}: ${row.data_type} ${row.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'} ${row.column_default ? `DEFAULT ${row.column_default}` : ''}`);
        });
        
    } catch (error) {
        if (error.message.includes('column "verification_status" of relation "absences_frontend" already exists')) {
            console.log('Column already exists, skipping migration.');
        } else {
            console.error('Migration failed:', error.message);
            throw error;
        }
    } finally {
        await db.close();
    }
}

runMigration().catch(console.error);