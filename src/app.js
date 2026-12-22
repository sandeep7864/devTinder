require("dotenv").config();

const connectDB = require("./config/database");
const createApp = require("./createApp");

const app = createApp();

const startServer = async () => {
  try {
    await connectDB();

    console.log("Database connection established");

    app.listen(process.env.PORT, () => {
      console.log(`Server listening on port ${process.env.PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed");
    process.exitCode = 1;
  }
};

startServer();
