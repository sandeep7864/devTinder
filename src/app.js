const express = require("express");
// const helmet = require("helmet"); // Add this
const connectDB = require("./config/database");
//require("./config/database.js");
const User = require("./models/user");
// const { ReturnDocument, CancellationToken } = require("mongodb");
const app = express();
const cookieParser = require("cookie-parser");
const cors = require("cors");
// console.log("starting point");
require("dotenv").config();

app.use(
  cors({
    origin: "http://localhost:5173", // your frontend URL WHITELISTING
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());

const authRouter = require("./routes/auth");
const profileRouter = require("./routes/profile");
const requestRouter = require("./routes/request");
const userRouter = require("./routes/user");
const aiRouter = require("./routes/ai");

app.use("/", authRouter);
app.use("/", profileRouter);
app.use("/", requestRouter);
app.use("/", userRouter);
app.use("/", aiRouter);
connectDB()
  .then(() => {
    console.log("Database connection established...");
    app.listen(process.env.PORT, () => {
      console.log(`server is successfully listing on port:${process.env.PORT}`);
    });
  })
  .catch(() => {
    console.error("Database cannot be connected");
  });
