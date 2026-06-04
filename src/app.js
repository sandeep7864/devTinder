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
app.use(express.json());
//Get USer data by filter  like by emailid
app.get("/user", async (req, res) => {
  const userEmail = req.body.emailid;
  try {
    const user = await User.findOne({ emailid: userEmail });
    console.log("user--" + user + "jfwajf");
    if (!user) {
      res
        .status(404)
        .send("user not found kindly check the emailid-" + userEmail);
    } else {
      res.send(user);
    }
    // res.send(user);
  } catch {
    res.status(400).send("User detalils not found!!");
  }
});
app.get("/feed", async (req, res) => {
  try {
    const users = await User.find({});
    res.send(users);
  } catch {
    res.status(400).send("something went wrong");
  }
});
app.delete("/user", async (req, res) => {
  const userId = req.body.userId;
  try {
    const user = await User.findByIdAndDelete(userId);
    res.send("User-" + userId + " deleted successfully");
  } catch {
    res.status(404).send("something went wrong");
  }
  console.log(userId);
});
app.patch("/user", async (req, res) => {
  const userId = req.body.userid;
  const data = req.body;
  console.log(data);
  try {
    await User.findByIdAndUpdate({ _id: userId }, data);
    res.send("data updated successfully");
  } catch {
    res.status(404).send("something went wrong!");
  }
});
app.post("/signup", async (req, res) => {
  //console.log(req.body);
  // //creating a new instance of User model or moongoose model
  const user = new User(req.body);
  try {
    console.log("after signup");
    await user.save();
    res.send("user added successfully at row 2");
  } catch {
    res.code(400).send("Some error occured.");
  }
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
