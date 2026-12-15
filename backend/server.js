require('dotenv').config();

console.log("MongoDb uri loading",!!process.env.MONGO_URI);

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