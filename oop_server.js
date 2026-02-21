const app = require('./app');

// THIS IS THE KEY LINE. It runs db.js right away.
require('./db');
const PORT = 3000;

//  var http = require('http');
//  http.createServer(function (req, res) {
//  res.writeHead(200, {'Content-Type':'text/html'});
//  res.end('Welcome to cypher Website!');
//  }).listen(PORT):



// The server only starts listening AFTER the DB connection is attempted.
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});