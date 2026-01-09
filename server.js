const express = require('express');
const path = require('path');
const app = express();

// Google Cloud Run sets this environment variable
const port = process.env.PORT || 8080;

// Serve static files from the 'dist' directory (Vite build output)
app.use(express.static(path.join(__dirname, 'dist')));

// Handle SPA routing: serve index.html for all non-static requests
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});