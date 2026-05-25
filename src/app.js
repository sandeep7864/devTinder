const express = require("express");

const app = express();

app.get("/user", (req, res) => {
  res.send({
    firstName: "Sandeep",
    lastName: "Kumar",
  });
});

app.post("/user", (req, res) => {
  res.send("data saved successfully in db");
});
app.delete("/user", (req, res) => {
  res.send("data delete successfully in db");
});

app.use("/test", (req, res) => {
  res.send("Hello from the server test");
});

app.listen(3000, () => {
  console.log("server is successfully listing on port 3000");
});
