const express = require('express');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables (for Supabase later)
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Tell the server to serve files from the 'public' folder
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// A simple test route to make sure the "Kitchen" is working
app.get('/api/status', (req, res) => {
    res.json({ status: 'Online', message: 'Home Service Connect Server is running!' });
});

app.listen(PORT, () => {
    console.log(`🚀 Server is running at http://localhost:${PORT}`);
    console.log(`📍 Desktop: Click the link above to see your app!`);
});
