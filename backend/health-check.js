const http = require('http');

const options = {
  host: 'localhost',
  port: process.env.PORT || 3000,
  path: '/api/health',
  timeout: 10000  // Increased timeout for database connection
};

const request = http.request(options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const health = JSON.parse(data);
      console.log(`Health check STATUS: ${res.statusCode}, Database: ${health.database}`);
      
      if (res.statusCode === 200 && health.database === 'Connected') {
        process.exit(0);
      } else {
        process.exit(1);
      }
    } catch (error) {
      console.log('Health check ERROR: Invalid response format');
      process.exit(1);
    }
  });
});

request.on('error', (err) => {
  console.log('Health check ERROR:', err.message);
  process.exit(1);
});

request.end();