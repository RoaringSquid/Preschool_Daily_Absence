const Database = require('./database/database.js');

async function checkTableStructure() {
    const db = new Database();
    
    try {
        console.log('Checking absences_frontend table structure...');
        
        // Get detailed column information
        const result = await db.pool.query(`
            SELECT 
                column_name, 
                data_type, 
                is_nullable, 
                column_default,
                ordinal_position
            FROM information_schema.columns 
            WHERE table_name = 'absences_frontend' 
            ORDER BY ordinal_position
        `);
        
        console.log('\nTable structure:');
        console.log('================');
        result.rows.forEach((row, index) => {
            console.log(`${index + 1}. ${row.column_name}: ${row.data_type} ${row.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'} ${row.column_default ? `DEFAULT ${row.column_default}` : ''}`);
        });
        
        // Also check actual data and what columns have values
        const dataResult = await db.pool.query(`
            SELECT * FROM absences_frontend LIMIT 1
        `);
        
        if (dataResult.rows.length > 0) {
            console.log('\nSample row column names:');
            console.log('========================');
            Object.keys(dataResult.rows[0]).forEach((col, index) => {
                console.log(`${index + 1}. ${col}`);
            });
        } else {
            console.log('\nNo data in table yet.');
        }
        
    } catch (error) {
        console.error('Error checking table structure:', error.message);
    } finally {
        await db.close();
    }
}

checkTableStructure().catch(console.error);