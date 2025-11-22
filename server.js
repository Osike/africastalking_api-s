// Install necessary packages: npm install express africastalking dotenv
const express = require('express');
const bodyParser = require('body-parser');
const africastalking = require('africastalking');
// Use a dotenv file (.env) to securely load credentials
require('dotenv').config(); 

const app = express();
const port = 3000;

// Middleware
app.use(bodyParser.json());
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});
// CORS setup (important for development, restrict for production!)
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*'); 
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    next();
});

// 1. Initialize the AT SDK using environment variables
const username = process.env.AT_USERNAME; // Loaded from .env
const apiKey = process.env.AT_API_KEY;   // Loaded from .env

if (!username || !apiKey) {
    console.error("Missing AT_USERNAME or AT_API_KEY environment variables.");
    process.exit(1);
}

const AT = africastalking({ apiKey, username });
const airtime = AT.AIRTIME;

// Serve the HTML form
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

app.get('/index.html', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

// 2. Secure Endpoint to handle the Airtime request
app.post('/api/send-airtime', async (req, res) => {
    const { recipients } = req.body;
    
    // Check if the input array is present and valid
    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
        return res.status(400).json({ error: 'Invalid recipients data provided.' });
    }

    // 3. The Core Airtime Sending Logic
    try {
        // The recipients data collected from the frontend is already in the correct format
        const options = { recipients };
        
        console.log('Sending airtime request:', JSON.stringify(options, null, 2));
        
        // Execute the AT airtime send
        const response = await airtime.send(options);
        
        console.log('Raw API Response:', JSON.stringify(response, null, 2));
        
        // **LOGGING AND FAILURE HANDLING (per your challenge)**
        console.log('--- Airtime API Response ---');
        if (response && response.responses && Array.isArray(response.responses)) {
            response.responses.forEach(result => {
                const phoneNumber = result.phoneNumber;
                const status = result.status;
                const cost = result.amount;
                const errorMessage = result.errorMessage;

                let logMessage = `Phone: ${phoneNumber} | Status: ${status} | Cost: ${cost}`;
                if (status !== 'Success') {
                    // Graceful failure handling log
                    logMessage += ` | Error: ${errorMessage}`;
                }
                console.log(logMessage);
            });
        }
        console.log('---------------------------');
        
        // Send the complete AT response back to the client
        if (response) {
            res.json(response);
        } else {
            res.json({ success: true, message: 'Airtime sent successfully' });
        }

    } catch (e) {
        // Handle true API errors (e.g., network issues, invalid credentials)
        console.error(`Airtime API Error: ${e.message}`);
        console.error(`Full Error:`, e);
        res.status(500).json({ 
            error: 'Failed to connect to Africa\'s Talking API.', 
            details: e.message,
            stack: e.stack
        });
    }
});


// Start the server
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log(`API Endpoint ready at http://localhost:${port}/api/send-airtime`);
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Unhandled Error:', err);
    res.status(500).json({ 
        error: 'Internal Server Error',
        message: err.message 
    });
});