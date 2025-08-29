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

async function updateFunction() {
    try {
        const functionSQL = `
CREATE OR REPLACE FUNCTION public.populate_from_absences_frontend()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
    v_class_id INTEGER;
    v_student_id INTEGER;
BEGIN
    -- Insert or get class information
    INSERT INTO classes (class_name, teacher_name, capacity, created_at)
    VALUES (NEW.class_name, NEW.class_teacher_name, NEW.class_capacity, NEW.created_at)
    ON CONFLICT (class_name) DO UPDATE SET
        teacher_name = COALESCE(EXCLUDED.teacher_name, classes.teacher_name),
        capacity = COALESCE(EXCLUDED.capacity, classes.capacity)
    RETURNING class_id INTO v_class_id;
    
    -- If no class was inserted (conflict), get the existing class ID
    IF v_class_id IS NULL THEN
        SELECT class_id INTO v_class_id FROM classes WHERE class_name = NEW.class_name;
    END IF;
    
    -- Insert or get student information
    INSERT INTO students (student_full_name, parent_1, parent_2, class_id)
    VALUES (NEW.student_full_name, NEW.student_parent_1, NEW.student_parent_2, v_class_id)
    ON CONFLICT (student_full_name) DO UPDATE SET
        parent_1 = COALESCE(EXCLUDED.parent_1, students.parent_1),
        parent_2 = COALESCE(EXCLUDED.parent_2, students.parent_2),
        class_id = EXCLUDED.class_id
    RETURNING id INTO v_student_id;
    
    -- If no student was inserted (conflict), get the existing student ID
    IF v_student_id IS NULL THEN
        SELECT id INTO v_student_id FROM students WHERE student_full_name = NEW.student_full_name;
    END IF;
    
    -- Insert phone log if phone information is provided
    IF NEW.phone_call_id IS NOT NULL THEN
        INSERT INTO phone_logs (
            call_id, phone_number, call_duration, transcript, processed_at, status
        )
        VALUES (
            NEW.phone_call_id, NEW.phone_number, NEW.call_duration, 
            NEW.call_transcript, NEW.created_at, 'processed'
        )
        ON CONFLICT (call_id) DO NOTHING;
    END IF;
    
    -- Insert absence record
    INSERT INTO absence_records (
        student_id, reason, absence_date, reported_at, 
        phone_system_call_id, status, created_at
    )
    VALUES (
        v_student_id, NEW.absence_reason, NEW.absence_date, NEW.created_at,
        NEW.phone_call_id, NEW.absence_status, NEW.created_at
    );
    
    RETURN NEW;
END;
$function$;
        `;
        
        await pool.query(functionSQL);
        console.log('Function populate_from_absences_frontend updated successfully');
        
    } catch (error) {
        console.error('Error updating function:', error.message);
    } finally {
        await pool.end();
    }
}

updateFunction();