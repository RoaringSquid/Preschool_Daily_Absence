const Database = require('./database/database.js');
const fs = require('fs');
const path = require('path');

async function runRenameMigration() {
    const db = new Database();
    
    try {
        // Read the rename migration SQL
        const migrationPath = path.join(__dirname, 'rename_verified_status_column.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
        
        console.log('Running migration to rename verified_status to verification_status...');
        console.log('SQL:', migrationSQL);
        
        // Execute the migration
        await db.pool.query(migrationSQL);
        
        console.log('Rename migration completed successfully!');
        
        // Verify the column was renamed
        const result = await db.pool.query(`
            SELECT column_name, data_type, is_nullable, column_default 
            FROM information_schema.columns 
            WHERE table_name = 'absences_frontend' 
            ORDER BY ordinal_position
        `);
        
        console.log('Current table structure after rename:');
        result.rows.forEach(row => {
            console.log(`- ${row.column_name}: ${row.data_type} ${row.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'} ${row.column_default ? `DEFAULT ${row.column_default}` : ''}`);
        });
        
    } catch (error) {
        if (error.message.includes('column "verified_status" does not exist')) {
            console.log('Column "verified_status" does not exist, likely already renamed.');
        } else {
            console.error('Rename migration failed:', error.message);
            throw error;
        }
    } finally {
        await db.close();
    }
}

runRenameMigration().catch(console.error);