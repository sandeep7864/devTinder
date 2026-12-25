//const mongoose = require("mongoose");

const mongoose = require("mongoose");
const connectDB = async () => {
  //cluseter

  // console.log(process.env.DB_CONNECTION_STRING);
  await mongoose.connect(process.env.DB_CONNECTION_STRING);
};

module.exports = connectDB;

//sandeepkr5531_db_user
//
//z0lGowIAIu0vwR0F;
