-- University of Cambridge Primary School Absence Tracking System
-- Simplified Schema - Single Table Design Only

-- Classes table
CREATE TABLE IF NOT EXISTS classes (
    id SERIAL PRIMARY KEY,
    class_name VARCHAR(50) NOT NULL UNIQUE,
    teacher_name VARCHAR(100),
    capacity INTEGER DEFAULT 30,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Main table for all absence-related data
CREATE TABLE IF NOT EXISTS absences_frontend (
    id SERIAL PRIMARY KEY,
    verification_status VARCHAR(20) CHECK (verification_status IN ('verified', 'unverified', 'pending')),
    
    -- Student information
    student_full_name VARCHAR(255) NOT NULL,
    student_parent_1 VARCHAR(255),
    student_parent_2 VARCHAR(255),
    
    -- Class information
    class_name VARCHAR(50) NOT NULL,
    class_teacher_name VARCHAR(100),
    class_capacity INTEGER DEFAULT 30,
    
    -- Absence information
    absence_reason TEXT NOT NULL,
    absence_date DATE NOT NULL,
    absence_status VARCHAR(20) DEFAULT 'reported' CHECK (absence_status IN ('reported', 'pending verification')),
    
    -- Phone system information (optional)
    phone_number VARCHAR(50),
    call_duration INTEGER,
    call_transcript TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_absences_frontend_date ON absences_frontend(absence_date);
CREATE INDEX IF NOT EXISTS idx_absences_frontend_class ON absences_frontend(class_name);
CREATE INDEX IF NOT EXISTS idx_absences_frontend_student ON absences_frontend(student_full_name);

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS absences_frontend_updated_at ON absences_frontend;

-- Update trigger for updated_at timestamp
CREATE OR REPLACE FUNCTION update_absences_frontend_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER absences_frontend_updated_at
    BEFORE UPDATE ON absences_frontend
    FOR EACH ROW
    EXECUTE FUNCTION update_absences_frontend_timestamp();

-- Insert the required classes
INSERT INTO classes (class_name, teacher_name, capacity) VALUES 
('Nursery', 'Ms. Johnson', 25),
('Reception', 'Mrs. Smith', 30),
('Year 1', 'Mr. Brown', 30),
('Year 2', 'Ms. Davis', 30),
('Year 3', 'Mrs. Wilson', 30),
('Year 4', 'Mr. Taylor', 30),
('Year 5', 'Ms. Anderson', 30)
ON CONFLICT (class_name) DO NOTHING;