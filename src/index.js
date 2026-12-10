// School CRM - Server Entry Point
const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const connectDB = require('./config/db');
const enquiryRoutes = require('./features/enquiry/enquiry-routes');
const admissionRoutes = require('./features/admission/admission-routes');
const studentRoutes = require('./features/student/student-routes');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'School CRM API chal rahi hai', version: '1.0.0' });
});

app.use('/api/enquiries', enquiryRoutes);
app.use('/api/admissions', admissionRoutes);
app.use('/api/students', studentRoutes);

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  connectDB();
  app.listen(PORT, () => console.log('Server chal raha hai port ' + PORT + ' par'));
}

module.exports = app;
