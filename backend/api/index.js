const mongoose = require("mongoose");
const app = require("../src/app");
const connectDB = require("../src/db/db");

let databaseConnection;

async function ensureDatabaseConnection() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  databaseConnection ||= connectDB();
  await databaseConnection;
}

module.exports = async function handler(request, response) {
  try {
    await ensureDatabaseConnection();
    return app(request, response);
  } catch (error) {
    console.error("Vercel backend error:", error.message);
    return response.status(500).json({
      success: false,
      message: "Backend service is unavailable.",
    });
  }
};
