// /app.js
const express = require('express');
const app = express();
const cors = require('cors'); 

// Middleware to parse incoming JSON data
app.use(express.json());


// ADD THE CORS MIDDLEWARE HERE 

app.use(cors({
    origin: "http://localhost:3001", // The origin of your React frontend
    methods: "GET,POST,PUT,DELETE"   // Allowed HTTP methods
}));

// Import the routes
const userRoutes = require('./routes/userRoutes');
const programRoutes = require('./routes/programRoutes');
const vulnerabilityReportRoutes = require('./routes/vulnerabilityReportRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const organizationRoutes = require('./routes/organizationRoutes');
const triageRoutes = require('./routes/triageRoutes');
const bountyRoutes = require('./routes/bountyRoutes');
const organizationSocialMediaRoutes = require('./routes/organizationSocialMediaRoutes');
const organizationContactRoutes = require('./routes/organizationContactRoutes');
const searchRoutes = require('./routes/searchRoutes');
const authRoutes = require('./routes/authRoutes');

// Use the routes for any URL starting with /api
app.use('/api', userRoutes);
app.use('/api', programRoutes);
app.use('/api', vulnerabilityReportRoutes);
app.use('/api', paymentRoutes);
app.use('/api', organizationRoutes);
app.use('/api', triageRoutes);
app.use('/api', bountyRoutes);
app.use('/api', organizationSocialMediaRoutes);
app.use('/api', organizationContactRoutes);
app.use('/api', searchRoutes);
app.use('/api', authRoutes);

// Export the app
module.exports = app;