//const mongoose = require("mongoose");
const mongoose = require("mongoose");
const connectDB = async () => {
  //cluseter
  mongoose.connect(
    "mongodb+srv://sandeepkr5531_db_user:zw1MkNvil2kTkVWs@cluster0.opbdyww.mongodb.net/devTinder",
    //"mongodb+srv://sandeepkr5531_db_user:zw1MkNvil2kTkVWs@cluster0.opbdyww.mongodb.net/
    // mongodb+srv://sandeepkr5531_db_user:BhUsOHExNQvMOYes@cluster0.gh1fklh.mongodb.net/
  );
};

module.exports = connectDB;

//sandeepkr5531_db_user
//
//z0lGowIAIu0vwR0F;
