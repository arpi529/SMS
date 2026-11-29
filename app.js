require('dotenv').config();
const express = require('express');
const path = require('path');
const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');
const canRegisterAdmin = require('./utils/registrationPolicy');
const { sendSuccess } = require('./utils/response');

const app = express();

app.use(express.json());
app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));
app.get('/api/config', (req, res) => {
  sendSuccess(res, 200, 'App configuration retrieved successfully', {
    allowAdminRegistration: canRegisterAdmin()
  });
});
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
