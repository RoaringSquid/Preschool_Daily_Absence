import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  CircularProgress,
  Alert,
  Badge,
  Tooltip,
  Paper,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Autocomplete,
  Snackbar
} from '@mui/material';
import { 
  CalendarMonth, 
  ChevronLeft, 
  ChevronRight,
  PersonOff,
  Class,
  Edit,
  Delete
} from '@mui/icons-material';
import { LocalizationProvider, DateCalendar, DatePicker } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs, { Dayjs } from 'dayjs';

interface Absence {
  id: number;
  student_name: string;
  class_name: string;
  reason: string;
  absence_date: string;
  reported_at: string;
  status: string;
}

interface AbsenceCalendarProps {
  onDateSelect?: (date: string) => void;
  refreshKey?: number;
  onRefresh?: () => void;
}

const AbsenceCalendar: React.FC<AbsenceCalendarProps> = ({ onDateSelect, refreshKey, onRefresh }) => {
  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs());
  const [absences, setAbsences] = useState<Absence[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = useState(dayjs());
  
  // Edit functionality state
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingAbsence, setEditingAbsence] = useState<Absence | null>(null);
  const [classes, setClasses] = useState<{id: number, name: string, teacher_name: string, capacity: number}[]>([]);
  const [studentNames, setStudentNames] = useState<string[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [loadingStudentNames, setLoadingStudentNames] = useState(false);
  const [validatingStudent, setValidatingStudent] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  const [editFormData, setEditFormData] = useState({
    studentName: '',
    className: '',
    absenceDate: dayjs() as Dayjs,
    reason: ''
  });

  const fetchAbsencesForRange = async (start: Dayjs, end: Dayjs) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(
        `http://localhost:5001/api/absences/range?startDate=${start.format('YYYY-MM-DD')}&endDate=${end.format('YYYY-MM-DD')}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch absences');
      }
      
      const data = await response.json();
      setAbsences(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const monthStart = currentMonth.startOf('month');
    const monthEnd = currentMonth.endOf('month');
    fetchAbsencesForRange(monthStart, monthEnd);
  }, [currentMonth, refreshKey]);

  const getAbsencesForDate = (date: Dayjs) => {
    return absences.filter(absence => 
      dayjs(absence.absence_date).format('YYYY-MM-DD') === date.format('YYYY-MM-DD')
    );
  };

  const getSelectedDateAbsences = () => {
    return getAbsencesForDate(selectedDate);
  };

  const handleDateChange = (date: Dayjs | null) => {
    if (date) {
      setSelectedDate(date);
      onDateSelect?.(date.format('YYYY-MM-DD'));
    }
  };

  const handleMonthChange = (direction: 'prev' | 'next') => {
    const newMonth = direction === 'prev' 
      ? currentMonth.subtract(1, 'month')
      : currentMonth.add(1, 'month');
    setCurrentMonth(newMonth);
  };

  const CustomDay = ({ day, outsideCurrentMonth, ...other }: any) => {
    const dayAbsences = getAbsencesForDate(day);
    const isSelected = selectedDate.format('YYYY-MM-DD') === day.format('YYYY-MM-DD');
    
    return (
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          borderRadius: 1,
          border: isSelected ? '2px solid #7FB3D3' : 'none',
          backgroundColor: isSelected ? 'rgba(127, 179, 211, 0.1)' : 'transparent',
          '&:hover': {
            backgroundColor: 'rgba(127, 179, 211, 0.05)'
          }
        }}
        onClick={() => handleDateChange(day)}
        {...other}
      >
        <Typography 
          variant="body2" 
          color={outsideCurrentMonth ? 'text.disabled' : 'text.primary'}
        >
          {day.date()}
        </Typography>
        {dayAbsences.length > 0 && (
          <Badge
            badgeContent={dayAbsences.length}
            color="error"
            sx={{
              position: 'absolute',
              top: 2,
              right: 2,
              '& .MuiBadge-badge': {
                minWidth: 16,
                height: 16,
                fontSize: '0.75rem'
              }
            }}
          />
        )}
      </Box>
    );
  };

  const getClassColor = (className: string) => {
    const colors = {
      'Reception A': '#7FB3D3',
      'Reception B': '#90C695',
      'Year 1 Green': '#90C695',
      'Year 1 Blue': '#7FB3D3',
      'Year 2 Red': '#FF8A80',
      'Year 2 Yellow': '#FFD54F',
    };
    return colors[className as keyof typeof colors] || '#B39DDB';
  };

  // Edit functionality functions
  const handleDeleteAbsence = async (absenceId: number) => {
    try {
      const response = await fetch(`http://localhost:5001/api/absences/${absenceId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete absence');
      }

      // Refresh the data after successful deletion
      const monthStart = currentMonth.startOf('month');
      const monthEnd = currentMonth.endOf('month');
      fetchAbsencesForRange(monthStart, monthEnd);
      onRefresh?.(); // Notify parent to refresh other sections
      setSnackbar({ 
        open: true, 
        message: 'Absence deleted successfully', 
        severity: 'success' 
      });
    } catch (err) {
      setSnackbar({ 
        open: true, 
        message: err instanceof Error ? err.message : 'Failed to delete absence', 
        severity: 'error' 
      });
    }
  };

  const fetchClasses = async () => {
    setLoadingClasses(true);
    try {
      const response = await fetch('http://localhost:5001/api/classes');
      if (!response.ok) {
        throw new Error('Failed to fetch classes');
      }
      const classesData = await response.json();
      setClasses(classesData);
    } catch (error) {
      setSnackbar({ 
        open: true, 
        message: 'Failed to load classes', 
        severity: 'error' 
      });
    } finally {
      setLoadingClasses(false);
    }
  };

  const fetchStudentNames = async () => {
    setLoadingStudentNames(true);
    try {
      const response = await fetch('http://localhost:5001/api/students/names');
      if (!response.ok) {
        throw new Error('Failed to fetch student names');
      }
      const namesData = await response.json();
      setStudentNames(namesData);
    } catch (error) {
      setSnackbar({ 
        open: true, 
        message: 'Failed to load student names', 
        severity: 'error' 
      });
    } finally {
      setLoadingStudentNames(false);
    }
  };

  const validateStudent = async (studentName: string, className: string) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
    
    try {
      const response = await fetch(`http://localhost:5001/api/students/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentName, className }),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Student validation failed');
      }
      
      const result = await response.json();
      return result;
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error('Validation request timed out. Please try again.');
      }
      throw error;
    }
  };

  const handleEditAbsence = (absence: Absence) => {
    setEditingAbsence(absence);
    setEditFormData({
      studentName: absence.student_name,
      className: absence.class_name,
      absenceDate: dayjs(absence.absence_date),
      reason: absence.reason
    });
    setEditDialogOpen(true);
    fetchClasses();
    fetchStudentNames();
  };

  const handleSaveEdit = async () => {
    if (!editFormData.studentName.trim() || !editFormData.className || !editFormData.reason.trim() || !editingAbsence) {
      setSnackbar({ 
        open: true, 
        message: 'Please fill in all fields', 
        severity: 'error' 
      });
      return;
    }

    setValidatingStudent(true);
    
    // Add extra safety to ensure loading state is always reset
    const resetLoadingState = () => {
      setValidatingStudent(false);
    };
    
    try {
      // First validate the student exists in the selected class
      await validateStudent(editFormData.studentName.trim(), editFormData.className);
      
      // If validation passes, update the absence
      const response = await fetch(`http://localhost:5001/api/absences/${editingAbsence.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: editFormData.studentName.trim(),
          className: editFormData.className,
          reason: editFormData.reason.trim(),
          absenceDate: editFormData.absenceDate.format('YYYY-MM-DD')
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update absence');
      }
      
      setSnackbar({ 
        open: true, 
        message: 'Absence updated successfully',
        severity: 'success' 
      });
      setEditDialogOpen(false);
      setEditingAbsence(null);
      // Refresh the calendar data
      const monthStart = currentMonth.startOf('month');
      const monthEnd = currentMonth.endOf('month');
      fetchAbsencesForRange(monthStart, monthEnd);
      onRefresh?.(); // Notify parent to refresh other sections
    } catch (error: any) {
      console.error('Edit save error:', error);
      setSnackbar({ 
        open: true, 
        message: error.message || 'Failed to update absence', 
        severity: 'error' 
      });
    } finally {
      resetLoadingState();
    }
  };

  return (
    <>
      <Card>
      <CardContent>
        <Box display="flex" alignItems="center" mb={2}>
          <CalendarMonth sx={{ mr: 1, color: 'primary.main' }} />
          <Typography variant="h5" component="h2">
            Absence Calendar
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
          <Box sx={{ flex: '1 1 65%', minWidth: 300 }}>
            <Paper elevation={1} sx={{ p: 2 }}>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Button
                  onClick={() => handleMonthChange('prev')}
                  startIcon={<ChevronLeft />}
                  size="small"
                >
                  Previous
                </Button>
                <Typography variant="h6">
                  {currentMonth.format('MMMM YYYY')}
                </Typography>
                <Button
                  onClick={() => handleMonthChange('next')}
                  endIcon={<ChevronRight />}
                  size="small"
                >
                  Next
                </Button>
              </Box>

              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DateCalendar
                  value={selectedDate}
                  onChange={handleDateChange}
                  views={['day']}
                  slots={{
                    day: CustomDay
                  }}
                  sx={{
                    '& .MuiPickersDay-root': {
                      borderRadius: 1,
                    },
                    '& .MuiPickersCalendarHeader-root': {
                      display: 'none'
                    }
                  }}
                />
              </LocalizationProvider>
            </Paper>
          </Box>

          <Box sx={{ flex: '1 1 30%', minWidth: 250 }}>
            <Paper elevation={1} sx={{ p: 2, height: '100%' }}>
              <Typography variant="h6" gutterBottom>
                {selectedDate.format('MMMM D, YYYY')}
              </Typography>
              <Divider sx={{ mb: 2 }} />

              {loading ? (
                <Box display="flex" justifyContent="center" py={4}>
                  <CircularProgress size={24} />
                </Box>
              ) : error ? (
                <Alert severity="error">
                  {error}
                </Alert>
              ) : (
                <Box>
                  {getSelectedDateAbsences().length === 0 ? (
                    <Typography variant="body2" color="text.secondary" textAlign="center">
                      No absences on this date
                    </Typography>
                  ) : (
                    <Box>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        {getSelectedDateAbsences().length} absence(s):
                      </Typography>
                      {getSelectedDateAbsences().map((absence) => (
                        <Box key={absence.id} sx={{ mb: 2 }}>
                          <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                            <Box flex={1}>
                              <Box display="flex" alignItems="center" mb={1}>
                                <PersonOff sx={{ 
                                  fontSize: 16, 
                                  mr: 1, 
                                  color: getClassColor(absence.class_name) 
                                }} />
                                <Typography variant="body2" fontWeight="medium">
                                  {absence.student_name}
                                </Typography>
                              </Box>
                              <Box display="flex" alignItems="center" mb={1}>
                                <Class sx={{ fontSize: 14, mr: 1, color: 'text.secondary' }} />
                                <Typography variant="caption" color="text.secondary">
                                  {absence.class_name}
                                </Typography>
                              </Box>
                              <Typography variant="caption" color="text.secondary">
                                {absence.reason}
                              </Typography>
                            </Box>
                            <Box display="flex" alignItems="center" gap={0.5} ml={1}>
                              <Tooltip title="Edit absence">
                                <Button
                                  size="small"
                                  color="primary"
                                  onClick={() => handleEditAbsence(absence)}
                                  sx={{ minWidth: 'auto', p: 0.5 }}
                                >
                                  <Edit fontSize="small" />
                                </Button>
                              </Tooltip>
                              <Tooltip title="Delete absence">
                                <Button
                                  size="small"
                                  color="error"
                                  onClick={() => handleDeleteAbsence(absence.id)}
                                  sx={{ minWidth: 'auto', p: 0.5 }}
                                >
                                  <Delete fontSize="small" />
                                </Button>
                              </Tooltip>
                            </Box>
                          </Box>
                          <Divider sx={{ mt: 1 }} />
                        </Box>
                      ))}
                    </Box>
                  )}
                </Box>
              )}
            </Paper>
          </Box>
        </Box>
      </CardContent>
    </Card>

    {/* Edit Absence Dialog */}
    <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
      <DialogTitle>Edit Absence</DialogTitle>
      <DialogContent>
        <Alert severity="info" sx={{ mb: 2 }}>
          Update the absence details. The system will verify that the student exists in the selected class.
        </Alert>
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <Box sx={{ pt: 1 }}>
            <Autocomplete
              options={studentNames}
              value={editFormData.studentName}
              onChange={(event, newValue) => {
                setEditFormData({ ...editFormData, studentName: newValue || '' });
              }}
              onInputChange={(event, newInputValue) => {
                setEditFormData({ ...editFormData, studentName: newInputValue });
              }}
              freeSolo
              loading={loadingStudentNames}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Student Name"
                  helperText="Type or select the full name of the student"
                  sx={{ mb: 2 }}
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {loadingStudentNames ? <CircularProgress color="inherit" size={20} /> : null}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                />
              )}
            />
            <TextField
              label="Class"
              fullWidth
              select
              value={editFormData.className}
              onChange={(e) => setEditFormData({ ...editFormData, className: e.target.value })}
              sx={{ mb: 2 }}
              disabled={loadingClasses}
            >
              {loadingClasses ? (
                <MenuItem disabled>
                  <CircularProgress size={20} sx={{ mr: 1 }} />
                  Loading classes...
                </MenuItem>
              ) : (
                classes.map((classItem) => (
                  <MenuItem key={classItem.id} value={classItem.name}>
                    {classItem.name}
                  </MenuItem>
                ))
              )}
            </TextField>
            <DatePicker
              label="Absence Date"
              value={editFormData.absenceDate}
              onChange={(newValue) => newValue && setEditFormData({ ...editFormData, absenceDate: newValue })}
              format="DD/MM/YYYY"
              slotProps={{ 
                textField: { 
                  fullWidth: true,
                  sx: { mb: 2 },
                  helperText: "Select the date of absence (DD/MM/YYYY)"
                }
              }}
            />
            <TextField
              label="Reason for Absence"
              fullWidth
              multiline
              rows={3}
              value={editFormData.reason}
              onChange={(e) => setEditFormData({ ...editFormData, reason: e.target.value })}
              helperText="Provide a detailed reason for the absence"
            />
          </Box>
        </LocalizationProvider>
      </DialogContent>
      <DialogActions>
        <Button 
          onClick={() => {
            setEditDialogOpen(false);
            setEditingAbsence(null);
          }}
          disabled={validatingStudent}
        >
          Cancel
        </Button>
        <Button 
          onClick={handleSaveEdit} 
          variant="contained"
          disabled={!editFormData.studentName.trim() || !editFormData.className || !editFormData.reason.trim() || validatingStudent}
          startIcon={validatingStudent ? <CircularProgress size={20} /> : undefined}
        >
          {validatingStudent ? 'Validating...' : 'Save Changes'}
        </Button>
      </DialogActions>
    </Dialog>

    {/* Snackbar for notifications */}
    <Snackbar
      open={snackbar.open}
      autoHideDuration={6000}
      onClose={() => setSnackbar({ ...snackbar, open: false })}
    >
      <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, open: false })}>
        {snackbar.message}
      </Alert>
    </Snackbar>
    </>
  );
};

export default AbsenceCalendar;