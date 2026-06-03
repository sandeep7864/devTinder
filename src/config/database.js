//const mongoose = require("mongoose");
const mongoose = require("mongoose");
const connectDB = async () => {
  //cluseter
  mongoose.connect(
    "mongodb+srv://sandeepkr5531_db_user:NtiRDMrDWk3QJYDE@namastenodejs.untsxzr.mongodb.net/devTinder",
  );
};

module.exports = connectDB;
