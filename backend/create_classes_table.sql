-- Create classes table if it doesn't exist
CREATE TABLE IF NOT EXISTS classes (
    id SERIAL PRIMARY KEY,
    class_name VARCHAR(50) NOT NULL UNIQUE,
    teacher_name VARCHAR(100),
    capacity INTEGER DEFAULT 30,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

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