export const MESSAGES = {
  // Auth & Session
  AUTH_LOGIN_REQUIRED: 'Login Required',
  AUTH_SESSION_EXPIRED: 'Your session has expired. Please log in again.',
  AUTH_LOGIN_SUBTITLE: 'Please log in to continue.',
  AUTH_LOGIN_BUTTON: 'Log In',
  AUTH_LOGOUT_BUTTON: 'Log Out',
  AUTH_LOGGING_IN: 'Logging in...',
  AUTH_INVALID_CREDENTIALS: 'Invalid login credentials or authentication service is unavailable.',
  AUTH_TOKEN_MISSING: 'Authentication token not received.',
  AUTH_IDENTIFIER_REQUIRED: 'Mobile number or email is required.',
  AUTH_PASSWORD_REQUIRED: 'Password is required.',
  AUTH_IDENTIFIER_PLACEHOLDER: 'Enter email or 10-digit mobile number',
  AUTH_PASSWORD_PLACEHOLDER: 'Enter your password',

  // Server & Network
  SERVER_UNREACHABLE: 'Unable to connect to the server. Please try again.',
  SERVER_RETRY_SUBTITLE: 'Please try again in a moment.',
  LOAD_FAILED: 'Unable to load data. Please try again.',
  SAVE_FAILED: 'Unable to save data. Please try again.',
  DELETE_FAILED: 'Unable to delete record. Please try again.',
  UPDATE_FAILED: 'Unable to update record. Please try again.',

  // Common Actions & Buttons
  BTN_RETRY: 'Retry',
  BTN_SAVE: 'Save',
  BTN_SAVING: 'Saving...',
  BTN_CANCEL: 'Cancel',
  BTN_DELETE: 'Delete',
  BTN_DELETING: 'Deleting...',
  BTN_EDIT: 'Edit',
  BTN_ADD: 'Add',
  BTN_SEARCH: 'Search',
  BTN_FILTER: 'Filter',
  BTN_RESET: 'Reset',
  BTN_CLOSE: 'Close',
  BTN_SUBMIT: 'Submit',
  BTN_SUBMITTING: 'Submitting...',
  BTN_SEND: 'Send',
  BTN_SENDING: 'Sending...',
  BTN_NOTIFY: 'Notify',
  BTN_APPROVE: 'Approve',
  BTN_REJECT: 'Reject',
  BTN_BACK: 'Back',

  // Common States & Messages
  DATA_SAVED: 'Data saved successfully.',
  NO_DATA: 'No data available.',
  LOADING: 'Loading...',
  DELETION_NOT_ALLOWED: 'Deletion is not allowed.',
  NOT_SENT_YET: 'Not sent yet',
  NOT_SET: 'Not set',

  // Common Validation
  MOBILE_INVALID: 'Mobile number must be 10 digits.',
  REQUIRED_FIELDS: 'Please fill in all required fields.',
  CORRECTION_REASON_REQUIRED: 'A reason is required for correction.',
  REJECT_REASON_REQUIRED: 'A reason is required for rejection.',
  REJECT_REASON_PLACEHOLDER: 'Enter reason for rejection...',
  CORRECTION_REASON_PLACEHOLDER: 'Incorrect time entered.',
  INCORRECT_TIME_PLACEHOLDER: 'Incorrect time entered.',
  DATE_RANGE_INVALID: 'From date cannot be later than To date.',
  FUTURE_DATE_NOT_ALLOWED: 'Future dates are not allowed.',
  FUTURE_DATE_REQUIRED: 'Due date must be in the future.',

  // Enquiries
  ENQUIRY_EMPTY_TITLE: 'No Enquiries Found',
  ENQUIRY_EMPTY_TEXT: 'No enquiries found.',
  ENQUIRY_ADD_BUTTON: 'Add Enquiry',
  ENQUIRY_SEARCH_PLACEHOLDER: 'Search by name, phone, or class...',
  ENQUIRY_SAVED: 'Enquiry saved successfully.',
  ENQUIRY_UPDATED: 'Enquiry updated successfully.',

  // Admission & Students
  STUDENT_EMPTY_TITLE: 'No Students Found',
  STUDENT_EMPTY_TEXT: 'No students found.',
  STUDENT_SEARCH_PLACEHOLDER: 'Search by student name, mobile, or class...',
  STUDENT_NAME_REQUIRED: 'Student name is required.',
  PARENT_NAME_REQUIRED: 'Parent name is required.',
  CLASS_REQUIRED: 'Class is required.',
  ADMISSION_LOST_ENQUIRY: 'Cannot admit a lost enquiry.',
  ADMISSION_SAVED: 'Admission completed successfully.',
  STUDENT_UPDATED: 'Student details updated successfully.',

  // Teachers
  TEACHER_EMPTY_TITLE: 'No Teachers Found',
  TEACHER_EMPTY_TEXT: 'No teachers found.',
  TEACHER_ADD_BUTTON: 'Add Teacher',
  TEACHER_NAME_REQUIRED: 'Teacher name is required.',
  TEACHER_NO_SUBJECT: 'No subject assigned',
  TEACHER_SAVED: 'Teacher saved successfully.',
  TEACHER_UPDATED: 'Teacher updated successfully.',
  TEACHER_ASSIGN_DELETE: 'Remove Assignment',
  TEACHER_ASSIGN_DELETING: 'Removing...',

  // Attendance
  ATTENDANCE_FUTURE_DATE: 'Attendance cannot be marked for a future date.',
  ATTENDANCE_CLASS_REQUIRED: 'Please select a class.',
  ATTENDANCE_CORRECTION_SAVED: 'Attendance correction saved. Original record preserved.',
  ATTENDANCE_ALERT_SENT: 'Alert sent',
  ATTENDANCE_SEND_ALERT: 'Send Alert',
  ATTENDANCE_ALL_ALERTS_SENT: 'Alerts have already been sent to all absent students today.',

  // Fees
  FEE_REMINDER_SENT: 'Reminder sent',
  FEE_SEND_REMINDER: 'Send Reminder',
  FEE_PAYMENT_SAVED: 'Fee payment recorded successfully.',
  FEE_STRUCTURE_SAVED: 'Fee structure saved successfully.',

  // Exams & Results
  EXAM_DATE_NOT_SET: 'Date not set',
  MARKS_INVALID: 'Marks must be a valid number.',
  RESULT_NO_MOBILE: 'No mobile number',

  // Notices & Homework
  NOTICE_TITLE_MESSAGE_REQUIRED: 'Title and message are required.',
  HOMEWORK_DUE_DATE_FUTURE: 'Due date must be in the future.',
  HOMEWORK_ALREADY_SUBMITTED: 'This homework has already been submitted.',
  HOMEWORK_EDIT_AFTER_SUBMIT: 'You cannot edit after submitting.',
  HOMEWORK_SUBMIT_CHECKED: 'You cannot submit a checked homework.',
  NOTIFICATION_ALREADY_SENT: 'Notification has already been sent.',
  CORRECTION_NOTICE_INFO: 'Original entry will not be deleted; a new correction entry will be saved.',
  CORRECTION_SELECT_ORIGINAL: 'Please select the original item.',
  CORRECTION_SAVE_ERROR: 'Unable to save correction. Please try again.',
  UPDATED_TITLE_PLACEHOLDER: 'Enter updated title...',
  UPDATED_HOMEWORK_PLACEHOLDER: 'Enter updated homework description...',
  UPDATED_NOTICE_PLACEHOLDER: 'Enter updated notice message...',
  STUDENTS_LOAD_FAILED: 'Unable to load students. Please try again.',
  SELECT_STUDENT_FIRST: 'Please select a student first.',
  NOTIFICATION_SEND_FAILED: 'Unable to send notification. Please try again.',

  // Landing, Book Demo & Super Admin
  SIGNUP_DISABLED: 'Sign up is not available. Please book a demo.',
  DEMO_REQUEST_SUCCESS: 'Demo request received. We will contact you soon.',
  DEMO_REQUEST_FAILED: 'Unable to submit demo request. Please try again.',
  DEMO_SCHOOL_NAME_REQUIRED: 'School name is required.',
  DEMO_PRINCIPAL_NAME_REQUIRED: 'Principal name is required.',
  LEADS_EMPTY_TITLE: 'No leads yet',
  LEADS_EMPTY_TEXT: 'Demo requests from schools will appear here.',
  LEADS_BOOK_DEMO_BTN: 'Book Demo',
  SCHOOL_CREATED_SUCCESS: 'School created and onboarding link sent.',
  SCHOOL_CREATE_FAILED: 'Unable to create school. Please try again.',
  SCHOOL_DUPLICATE_MOBILE: 'A school with this mobile number already exists.',
  ONBOARDING_LINK_COPIED: 'Onboarding link copied to clipboard.',
};

export default MESSAGES;
