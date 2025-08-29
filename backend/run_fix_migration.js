const Database = require('./database/database.js');
const fs = require('fs');
const path = require('path');

async function runFixMigration() {
    const db = new Database();
    
    try {
        // Read the fix migration SQL
        const migrationPath = path.join(__dirname, 'fix_column_rename_migration.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
        
        console.log('Running fix migration to complete column rename...');
        console.log('SQL:', migrationSQL);
        
        // Execute the migration
        await db.pool.query(migrationSQL);
        
        console.log('Fix migration completed successfully!');
        
        // Verify the final table structure
        const result = await db.pool.query(`
            SELECT column_name, data_type, is_nullable, column_default 
            FROM information_schema.columns 
            WHERE table_name = 'absences_frontend' 
            ORDER BY ordinal_position
        `);
        
        console.log('Final table structure:');
        result.rows.forEach(row => {
            console.log(`- ${row.column_name}: ${row.data_type} ${row.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'} ${row.column_default ? `DEFAULT ${row.column_default}` : ''}`);
        });
        
    } catch (error) {
        console.error('Fix migration failed:', error.message);
        throw error;
    } finally {
        await db.close();
    }
}

runFixMigration().catch(console.error);