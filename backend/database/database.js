const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');

class Database {
    constructor() {
        this.pool = null;
        this.init();
    }

    init() {
        // PostgreSQL connection configuration
        this.pool = new Pool({
            user: process.env.DB_USER || 'postgres',
            host: process.env.DB_HOST || 'preschool.ctyo0iu00o7n.eu-north-1.rds.amazonaws.com',
            database: process.env.DB_NAME || 'preschool',
            password: process.env.DB_PASSWORD || 'onesound123',
            port: parseInt(process.env.DB_PORT) || 5432,
            ssl: {
                rejectUnauthorized: false
            }
        });

        // Test connection
        this.pool.connect((err, client, release) => {
            if (err) {
                console.error('Error connecting to PostgreSQL database:', err.message);
                return;
            }
            console.log('Connected to PostgreSQL database');
            release();
        });

        // Read and execute schema
        this.initializeSchema();
    }

    async initializeSchema() {
        const schemaPath = path.join(__dirname, 'schema_clean.sql');
        if (fs.existsSync(schemaPath)) {
            try {
                const schema = fs.readFileSync(schemaPath, 'utf8');
                // Execute the entire schema as one statement to handle functions properly
                await this.pool.query(schema);
                console.log('Database schema initialized successfully');
            } catch (err) {
                console.error('Error executing schema:', err.message);
            }
        }
    }

    // Get all absences for a specific date
    async getAbsencesForDate(date) {
        try {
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
            
            const result = await this.pool.query(query, [date]);
            return result.rows;
        } catch (err) {
            throw err;
        }
    }

    // Get absences within a date range
    async getAbsencesInRange(startDate, endDate) {
        try {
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
                WHERE DATE(absence_date) BETWEEN DATE($1) AND DATE($2)
                ORDER BY absence_date DESC, class_name, student_full_name
            `;
            
            const result = await this.pool.query(query, [startDate, endDate]);
            return result.rows;
        } catch (err) {
            throw err;
        }
    }

    // Add new absence record
    async addAbsence(studentName, className, reason, absenceDate, phoneCallId = null, status = 'reported', notes = null, phoneNumber = null, callDuration = null, transcript = null) {
        try {
            const query = `
                INSERT INTO absences_frontend (
                    student_full_name, 
                    class_name, 
                    absence_reason, 
                    absence_date, 
                    absence_status,
                    phone_number
                )
                VALUES ($1, $2, $3, $4, $5, $6)
                RETURNING id
            `;
            
            const result = await this.pool.query(query, [
                studentName, 
                className, 
                reason, 
                absenceDate, 
                status,
                phoneNumber
            ]);
            return { id: result.rows[0].id, changes: 1 };
        } catch (err) {
            throw err;
        }
    }

    // Get absence statistics
    async getAbsenceStats(startDate, endDate) {
        try {
            const query = `
                SELECT 
                    class_name,
                    COUNT(*)::int as absence_count,
                    COUNT(DISTINCT student_full_name)::int as unique_students,
                    STRING_AGG(DISTINCT absence_reason, ', ') as reasons
                FROM absences_frontend 
                WHERE DATE(absence_date) BETWEEN DATE($1) AND DATE($2)
                GROUP BY class_name
                ORDER BY absence_count DESC
            `;
            
            const result = await this.pool.query(query, [startDate, endDate]);
            return result.rows;
        } catch (err) {
            throw err;
        }
    }

    // Update absence record (status only)
    async updateAbsence(id, status, notes = null) {
        try {
            const query = 'UPDATE absences_frontend SET absence_status = $1 WHERE id = $2';
            
            const result = await this.pool.query(query, [status, id]);
            return { changes: result.rowCount };
        } catch (err) {
            throw err;
        }
    }

    // Update complete absence record (all fields)
    async updateAbsenceComplete(id, studentName, className, reason, absenceDate, status = 'reported') {
        try {
            const query = `
                UPDATE absences_frontend 
                SET student_full_name = $1, 
                    class_name = $2, 
                    absence_reason = $3, 
                    absence_date = $4,
                    absence_status = $5
                WHERE id = $6
            `;
            
            const result = await this.pool.query(query, [
                studentName, 
                className, 
                reason, 
                absenceDate, 
                status,
                id
            ]);
            return { changes: result.rowCount };
        } catch (err) {
            throw err;
        }
    }

    // Delete absence record
    async deleteAbsence(id) {
        try {
            const query = 'DELETE FROM absences_frontend WHERE id = $1';
            
            const result = await this.pool.query(query, [id]);
            return { changes: result.rowCount };
        } catch (err) {
            throw err;
        }
    }

    // Update verification status
    async updateVerificationStatus(id, verificationStatus) {
        try {
            const query = 'UPDATE absences_frontend SET verification_status = $1 WHERE id = $2';
            
            const result = await this.pool.query(query, [verificationStatus, id]);
            return { changes: result.rowCount };
        } catch (err) {
            throw err;
        }
    }

    // Get all classes from classes table
    async getClasses() {
        try {
            const query = `
                SELECT 
                    class_id as id,
                    class_name as name,
                    teacher_name,
                    capacity
                FROM classes 
                ORDER BY 
                    CASE class_name 
                        WHEN 'Nursery' THEN 1
                        WHEN 'Reception' THEN 2
                        WHEN 'Year 1' THEN 3
                        WHEN 'Year 2' THEN 4
                        WHEN 'Year 3' THEN 5
                        WHEN 'Year 4' THEN 6
                        WHEN 'Year 5' THEN 7
                        ELSE 8
                    END
            `;
            
            const result = await this.pool.query(query);
            return result.rows;
        } catch (err) {
            throw err;
        }
    }

    // Validate student exists in specified class by cross-referencing students and classes tables
    async validateStudent(studentName, className) {
        try {
            const query = `
                SELECT 
                    s.student_full_name,
                    s.class_id,
                    c.class_name,
                    c.teacher_name
                FROM students s
                INNER JOIN classes c ON s.class_id = c.class_id
                WHERE s.student_full_name = $1 AND c.class_name = $2
                LIMIT 1
            `;
            
            const result = await this.pool.query(query, [studentName, className]);
            
            if (result.rows.length > 0) {
                return {
                    full_name: result.rows[0].student_full_name,
                    class_name: result.rows[0].class_name,
                    teacher_name: result.rows[0].teacher_name,
                    class_id: result.rows[0].class_id
                };
            }
            
            // If no match found, provide detailed error information
            // Check if student exists at all
            const studentCheckQuery = `
                SELECT student_full_name, class_id 
                FROM students 
                WHERE student_full_name = $1
            `;
            const studentResult = await this.pool.query(studentCheckQuery, [studentName]);
            
            if (studentResult.rows.length === 0) {
                throw new Error(`Student "${studentName}" does not exist in the database`);
            } else {
                // Student exists but in different class
                const studentClassQuery = `
                    SELECT c.class_name 
                    FROM students s
                    INNER JOIN classes c ON s.class_id = c.class_id
                    WHERE s.student_full_name = $1
                `;
                const classResult = await this.pool.query(studentClassQuery, [studentName]);
                const actualClass = classResult.rows[0].class_name;
                throw new Error(`Student "${studentName}" is registered in "${actualClass}", not "${className}"`);
            }
        } catch (err) {
            throw err;
        }
    }

    // Get all students from students table
    async getAllStudents() {
        try {
            const query = `
                SELECT DISTINCT 
                    s.student_full_name as full_name,
                    c.class_name,
                    c.teacher_name
                FROM students s
                INNER JOIN classes c ON s.class_id = c.class_id
                ORDER BY s.student_full_name
            `;
            
            const result = await this.pool.query(query);
            return result.rows;
        } catch (err) {
            throw err;
        }
    }

    // Get all student names only (for autocomplete)
    async getAllStudentNames() {
        try {
            const query = `
                SELECT DISTINCT student_full_name 
                FROM students 
                ORDER BY student_full_name
            `;
            
            const result = await this.pool.query(query);
            return result.rows.map(row => row.student_full_name);
        } catch (err) {
            throw err;
        }
    }

    // Get students by class name from absences_frontend
    async getStudentsByClass(className) {
        try {
            const query = `
                SELECT DISTINCT 
                    student_full_name as full_name,
                    class_name,
                    class_teacher_name as teacher_name
                FROM absences_frontend 
                WHERE class_name = $1
                ORDER BY student_full_name
            `;
            
            const result = await this.pool.query(query, [className]);
            return result.rows;
        } catch (err) {
            throw err;
        }
    }

    async close() {
        try {
            await this.pool.end();
            console.log('Database connection closed');
        } catch (err) {
            throw err;
        }
    }
}

module.exports = Database;