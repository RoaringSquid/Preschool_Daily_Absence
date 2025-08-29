-- Add verification_status column to existing absences_frontend table
ALTER TABLE absences_frontend 
ADD COLUMN verification_status VARCHAR(20) CHECK (verification_status IN ('verified', 'unverified', 'pending'));