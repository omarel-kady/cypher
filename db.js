// /db.js
const mysql = require('mysql2');

// Create the connection object with your database details.
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'cypher'
});

// Connect to the database and log the result.
// This runs once when the server starts.
connection.connect((err) => {
  if (err) {
    console.log('FAILED to connect to the database');
    return;
  }
  console.log('Successful connection to the database!');
});

// Export the connection object to be used by controllers.
module.exports = connection;