import React, { useState, useEffect } from 'react';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs, { Dayjs } from 'dayjs';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  CircularProgress,
  Alert,
  Avatar,
  Divider,
  Button,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Autocomplete,
  Snackbar,
  Menu
} from '@mui/material';
import {
  PersonOff,
  Class,
  Phone,
  Refresh,
  Warning,
  CheckCircle,
  Delete,
  Edit
} from '@mui/icons-material';

interface Absence {
  id: number;
  student_name: string;
  class_name: string;
  reason: string;
  absence_date: string;
  reported_at: string;
  phone_system_call_id: string | null;
  status: 'reported' | 'pending verification';
  notes: string | null;
  verification_status: 'verified' | 'unverified' | 'pending' | null;
}

interface TodayAbsencesProps {
  onRefresh?: () => void;
  refreshKey?: number;
}

const TodayAbsences: React.FC<TodayAbsencesProps> = ({ onRefresh, refreshKey }) => {
  const [absences, setAbsences] = useState<Absence[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
  const [verificationMenuAnchor, setVerificationMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedAbsenceId, setSelectedAbsenceId] = useState<number | null>(null);

  const fetchTodayAbsences = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('http://localhost:5001/api/absences/today');
      
      if (!response.ok) {
        throw new Error('Failed to fetch today\'s absences');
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
    fetchTodayAbsences();
  }, [refreshKey]);

  const handleRefresh = () => {
    fetchTodayAbsences();
    onRefresh?.();
  };

  const handleDeleteAbsence = async (absenceId: number) => {
    try {
      const response = await fetch(`http://localhost:5001/api/absences/${absenceId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete absence');
      }

      // Refresh the data after successful deletion
      fetchTodayAbsences();
      onRefresh?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete absence');
    }
  };

  const handleVerificationStatusChange = async (absenceId: number, newStatus: 'verified' | 'unverified' | 'pending') => {
    try {
      const response = await fetch(`http://localhost:5001/api/absences/${absenceId}/verification`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ verification_status: newStatus }),
      });

      if (!response.ok) {
        throw new Error('Failed to update verification status');
      }

      // Show success message
      setSnackbar({ 
        open: true, 
        message: `Absence marked as ${newStatus}`, 
        severity: 'success' 
      });

      // Refresh the data after successful update
      fetchTodayAbsences();
      onRefresh?.();
    } catch (err) {
      setSnackbar({ 
        open: true, 
        message: err instanceof Error ? err.message : 'Failed to update verification status', 
        severity: 'error' 
      });
    }
  };

  const handleVerificationMenuClick = (event: React.MouseEvent<HTMLElement>, absenceId: number) => {
    setVerificationMenuAnchor(event.currentTarget);
    setSelectedAbsenceId(absenceId);
  };

  const handleVerificationMenuClose = () => {
    setVerificationMenuAnchor(null);
    setSelectedAbsenceId(null);
  };

  const handleVerificationStatusSelect = async (newStatus: 'verified' | 'unverified' | 'pending') => {
    if (selectedAbsenceId) {
      await handleVerificationStatusChange(selectedAbsenceId, newStatus);
    }
    handleVerificationMenuClose();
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
      fetchTodayAbsences();
      onRefresh?.();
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'reported': return 'success';
      case 'pending verification': return 'warning';
      default: return 'success';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'reported': return <CheckCircle />;
      case 'pending verification': return <Warning />;
      default: return <CheckCircle />;
    }
  };

  const getStatusText = (status: string) => {
    return status;
  };

  const getVerificationStatusColor = (verificationStatus: string | null) => {
    switch (verificationStatus) {
      case 'verified': return 'success';
      case 'unverified': return 'error';
      case 'pending': return 'warning';
      default: return 'default';
    }
  };

  const getVerificationStatusText = (verificationStatus: string | null) => {
    if (!verificationStatus) return 'Not Set';
    switch (verificationStatus) {
      case 'verified': return 'Verified';
      case 'unverified': return 'Unverified';
      case 'pending': return 'Pending Review';
      default: return verificationStatus;
    }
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

  if (loading) {
    return (
      <Card>
        <CardContent>
          <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
            <CircularProgress />
          </Box>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent>
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
          <Button onClick={handleRefresh} variant="outlined" startIcon={<Refresh />}>
            Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardContent>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Box display="flex" alignItems="center">
              <PersonOff sx={{ mr: 1, color: 'primary.main' }} />
              <Typography variant="h5" component="h2">
                Today's Absences
              </Typography>
            </Box>
            <Box>
              <Chip 
                label={`${absences.length} absent`}
                color={absences.length > 0 ? 'warning' : 'success'}
                sx={{ mr: 1 }}
              />
              <Tooltip title="Refresh data">
                <Button onClick={handleRefresh} size="small" sx={{ minWidth: 'auto', p: 1 }}>
                  <Refresh />
                </Button>
              </Tooltip>
            </Box>
          </Box>

          {absences.length === 0 ? (
            <Box textAlign="center" py={4}>
              <CheckCircle sx={{ fontSize: 64, color: 'success.main', mb: 2 }} />
              <Typography variant="h6" color="text.secondary">
                No absences reported today
              </Typography>
              <Typography variant="body2" color="text.secondary">
                All students are present!
              </Typography>
            </Box>
          ) : (
            <>
              {/* Unverified Absences Section */}
              {absences.filter(absence => absence.verification_status === 'unverified').length > 0 && (
                <Box sx={{ mb: 4 }}>
                  <Typography variant="h6" sx={{ mb: 2, color: 'error.main', fontWeight: 'bold', display: 'flex', alignItems: 'center' }}>
                    <Warning sx={{ mr: 1, fontSize: 24 }} />
                    Review Needed ({absences.filter(absence => absence.verification_status === 'unverified').length})
                  </Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 2 }}>
                    {absences
                      .filter(absence => absence.verification_status === 'unverified')
                      .map((absence) => (
                        <Box key={absence.id}>
                          <Card variant="outlined" sx={{ 
                            borderLeft: `4px solid #f44336`,
                            boxShadow: 6,
                            border: '1px solid #f44336',
                            backgroundColor: '#fff5f5',
                            position: 'relative',
                            zIndex: 10,
                            '&:hover': { 
                              boxShadow: 8,
                              transform: 'translateY(-4px)',
                              transition: 'all 0.2s ease-in-out'
                            }
                          }}>
                            <CardContent>
                              <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                                <Box display="flex" alignItems="center">
                                  <Avatar sx={{ 
                                    bgcolor: '#f44336',
                                    width: 40,
                                    height: 40,
                                    mr: 2
                                  }}>
                                    {absence.student_name.split(' ').map(n => n[0]).join('')}
                                  </Avatar>
                                  <Box>
                                    <Typography variant="h6" component="h3">
                                      {absence.student_name}
                                    </Typography>
                                    <Box display="flex" alignItems="center" mt={0.5}>
                                      <Class sx={{ fontSize: 16, mr: 0.5, color: 'text.secondary' }} />
                                      <Typography variant="body2" color="text.secondary">
                                        {absence.class_name}
                                      </Typography>
                                    </Box>
                                  </Box>
                                </Box>
                                <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                                  <Chip
                                    icon={getStatusIcon(absence.status)}
                                    label={getStatusText(absence.status)}
                                    color={getStatusColor(absence.status)}
                                    size="small"
                                  />
                                  <Tooltip title="Click to change verification status">
                                    <Chip
                                      label={getVerificationStatusText(absence.verification_status)}
                                      color={getVerificationStatusColor(absence.verification_status)}
                                      size="small"
                                      variant="outlined"
                                      clickable
                                      onClick={(event) => handleVerificationMenuClick(event, absence.id)}
                                      sx={{
                                        '@keyframes blink': {
                                          '0%': { backgroundColor: 'rgba(244, 67, 54, 0.1)' },
                                          '50%': { backgroundColor: 'rgba(244, 67, 54, 0.3)' },
                                          '100%': { backgroundColor: 'rgba(244, 67, 54, 0.1)' }
                                        },
                                        animation: 'blink 2s ease-in-out infinite',
                                        border: '1px solid #f44336',
                                        color: '#f44336',
                                        fontWeight: 'bold',
                                        cursor: 'pointer',
                                        '&:hover': {
                                          backgroundColor: 'rgba(244, 67, 54, 0.2)',
                                          border: '1px solid #f44336',
                                          color: '#f44336',
                                          animation: 'none',
                                          transform: 'scale(1.05)'
                                        }
                                      }}
                                    />
                                  </Tooltip>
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

                              <Divider sx={{ my: 1 }} />

                              <Box>
                                <Typography variant="body2" color="text.secondary" gutterBottom>
                                  Reason for absence:
                                </Typography>
                                <Typography variant="body1" sx={{ mb: 1 }}>
                                  {absence.reason}
                                </Typography>
                                
                                <Box display="flex" justifyContent="space-between" alignItems="center">
                                  <Typography variant="caption" color="text.secondary">
                                    Reported: {new Date(absence.reported_at).toLocaleTimeString('en-GB', { 
                                      hour: '2-digit', 
                                      minute: '2-digit' 
                                    })}
                                  </Typography>
                                  {absence.phone_system_call_id && (
                                    <Tooltip title="Reported via phone system">
                                      <Phone sx={{ fontSize: 16, color: 'primary.main' }} />
                                    </Tooltip>
                                  )}
                                </Box>
                              </Box>
                            </CardContent>
                          </Card>
                        </Box>
                      ))}
                  </Box>
                </Box>
              )}

              {/* Regular Absences Section */}
              {absences.filter(absence => absence.verification_status !== 'unverified').length > 0 && (
                <Box>
                  <Typography variant="h6" sx={{ mb: 2, color: 'text.primary', fontWeight: 'bold' }}>
                    Verified Absences ({absences.filter(absence => absence.verification_status !== 'unverified').length})
                  </Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 2 }}>
                    {absences
                      .filter(absence => absence.verification_status !== 'unverified')
                      .map((absence) => (
                        <Box key={absence.id}>
                          <Card variant="outlined" sx={{ 
                            borderLeft: `4px solid ${getClassColor(absence.class_name)}`,
                            '&:hover': { 
                              boxShadow: 2,
                              transform: 'translateY(-2px)',
                              transition: 'all 0.2s ease-in-out'
                            }
                          }}>
                            <CardContent>
                              <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                                <Box display="flex" alignItems="center">
                                  <Avatar sx={{ 
                                    bgcolor: getClassColor(absence.class_name),
                                    width: 40,
                                    height: 40,
                                    mr: 2
                                  }}>
                                    {absence.student_name.split(' ').map(n => n[0]).join('')}
                                  </Avatar>
                                  <Box>
                                    <Typography variant="h6" component="h3">
                                      {absence.student_name}
                                    </Typography>
                                    <Box display="flex" alignItems="center" mt={0.5}>
                                      <Class sx={{ fontSize: 16, mr: 0.5, color: 'text.secondary' }} />
                                      <Typography variant="body2" color="text.secondary">
                                        {absence.class_name}
                                      </Typography>
                                    </Box>
                                  </Box>
                                </Box>
                                <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                                  <Chip
                                    icon={getStatusIcon(absence.status)}
                                    label={getStatusText(absence.status)}
                                    color={getStatusColor(absence.status)}
                                    size="small"
                                  />
                                  <Chip
                                    label={getVerificationStatusText(absence.verification_status)}
                                    color={getVerificationStatusColor(absence.verification_status)}
                                    size="small"
                                    variant="outlined"
                                  />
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

                              <Divider sx={{ my: 1 }} />

                              <Box>
                                <Typography variant="body2" color="text.secondary" gutterBottom>
                                  Reason for absence:
                                </Typography>
                                <Typography variant="body1" sx={{ mb: 1 }}>
                                  {absence.reason}
                                </Typography>
                                
                                <Box display="flex" justifyContent="space-between" alignItems="center">
                                  <Typography variant="caption" color="text.secondary">
                                    Reported: {new Date(absence.reported_at).toLocaleTimeString('en-GB', { 
                                      hour: '2-digit', 
                                      minute: '2-digit' 
                                    })}
                                  </Typography>
                                  {absence.phone_system_call_id && (
                                    <Tooltip title="Reported via phone system">
                                      <Phone sx={{ fontSize: 16, color: 'primary.main' }} />
                                    </Tooltip>
                                  )}
                                </Box>
                              </Box>
                            </CardContent>
                          </Card>
                        </Box>
                      ))}
                  </Box>
                </Box>
              )}
            </>
          )}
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

    {/* Verification Status Dropdown Menu */}
    <Menu
      anchorEl={verificationMenuAnchor}
      open={Boolean(verificationMenuAnchor)}
      onClose={handleVerificationMenuClose}
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'left',
      }}
      transformOrigin={{
        vertical: 'top',
        horizontal: 'left',
      }}
    >
      <MenuItem onClick={() => handleVerificationStatusSelect('verified')}>
        <Box display="flex" alignItems="center">
          <CheckCircle sx={{ mr: 1, color: 'success.main', fontSize: 18 }} />
          Mark as Verified
        </Box>
      </MenuItem>
      <MenuItem onClick={() => handleVerificationStatusSelect('pending')}>
        <Box display="flex" alignItems="center">
          <Warning sx={{ mr: 1, color: 'warning.main', fontSize: 18 }} />
          Mark as Pending Review
        </Box>
      </MenuItem>
    </Menu>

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

export default TodayAbsences;