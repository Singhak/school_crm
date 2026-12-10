// School CRM - Day 1 Skeleton - Koi Feature Nahi Hai Yahan
// Feature ka code feature Branch me aayega, main me nahi.
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'School CRM API chal rahi hai', version: '1.0.0-day1' });
});

// Routes - Day 1 me sirf Health hai, Feature Routes Feature Branch me aayengi
// app.use('/api/enquiries', require('./routes/enquiries'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log('Server chal raha hai port ' + PORT + ' par'));
