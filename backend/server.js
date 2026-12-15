require('dotenv').config();

process.env.MONGO_URI ||= process.env.DATABASE_URL;
process.env.JWT_SECRET ||= process.env.SESSION_SECRET;
process.env.FRONTEND_URL ||= process.env.ALLOWED_ORIGIN;

console.log("MongoDB URI configured:", Boolean(process.env.MONGO_URI));

const app = require('./src/app');
const connectDB = require('./src/db/db');

async function startServer(){
    try{
        await connectDB();
        const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
            console.log('Server is running on port 3000');
        });
    }
    catch(err){
        console.log("Error starting server:", err.message);
    }
}

startServer();