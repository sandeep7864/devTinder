//const { Timestamp } = require("mongodb");
const mongoose = require("mongoose");
const error = require("mongoose/lib/error");

const connectionRequestSchema = new mongoose.Schema(
  {
    fromUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    toUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: ["ignored", "interested", "accepted", "rejected"],
        message: `{VALUES} is incorrect status type`,
      },
    },
  },
  { timestamp: true },
);
connectionRequestSchema.index({ fromUserId: 1, toUserId: 1 });
connectionRequestSchema.pre("save", function (next) {
  const connectionRequest = this;
  if (connectionRequest.fromUserId.equals(connectionRequest.toUserId)) {
    throw new Error("Cannot send connection request to yourself!!");
  }
  next();
});
module.exports = mongoose.model("ConnectionRequest", connectionRequestSchema);

// const ConnectionRequestModel = new mongoose.model(
//   "ConnectionRequest",
//   connectionRequestSchema,
// );
// module.exports = ConnectionRequestModel;
