const express = require("express");
const connectDB = require("./config/database");
//require("./config/database.js");
const User = require("./models/user");
const app = express();
console.log("starting point");
// app.get("/", (req, res) => {
//   console.log("Home route hit");
//   res.send("Server is running");
// });

app.post("/signup", async (req, res) => {
  console.log("before signup");
  const user = new User({
    firstName: "Ramesh",
    lastName: "Kumar",
    email: "Rameshpo.7898@gmail.com",
    password: "uftuwafuea909",
  });
  console.log("after signup");
  await user.save();
  res.send("user added successfully at row 2");
});

//pass-NtiRDMrDWk3QJYDE
//username-sandeepkr5531_db_user

connectDB()
  .then(() => {
    console.log("Database connection established...");
    app.listen(3000, () => {
      console.log("server is successfully listing on port 3000");
    });
  })
  .catch(() => {
    console.error("Database cannot be connected");
  });
