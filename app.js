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


// Use the routes for any URL starting with /api
app.use('/api', userRoutes);


// Export the app
module.exports = app;