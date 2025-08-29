-- Fix column rename: copy data from verified_status to verification_status and drop old column

-- First, copy any existing data from verified_status to verification_status
UPDATE absences_frontend 
SET verification_status = verified_status 
WHERE verified_status IS NOT NULL AND verification_status IS NULL;

-- Drop the old verified_status column
ALTER TABLE absences_frontend DROP COLUMN verified_status;