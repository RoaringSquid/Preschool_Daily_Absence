-- Rename verified_status column to verification_status in absences_frontend table
ALTER TABLE absences_frontend 
RENAME COLUMN verified_status TO verification_status;