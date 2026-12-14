const express = require("express");
const requestRouter = express.Router();
const { userAuth } = require("../middleware/auth.js");
const ConnectionRequest = require("../models/connectionRequest");
const user = require("../models/user.js");
requestRouter.post(
  "/request/send/:status/:toUserId",
  userAuth,
  async (req, res) => {
    //console.log("send connection request");
    try {
      const fromUserId = req.user._id;
      const toUserId = req.params.toUserId;
      const status = req.params.status;

      const allowedStatus = ["interested", "ignored"];
      if (!allowedStatus.includes(status)) {
        return res.status(400).json({
          message: "Invalid satus type :" + status,
        });
      }
      const toUser = await user.findById(toUserId);
      if (!toUser) {
        return res.status(404).json({
          message: "User not found",
        });
      }
      const existingConnectionRequest = await ConnectionRequest.findOne({
        $or: [
          { fromUserId, toUserId },
          { fromUserId: toUserId, toUserId: fromUserId },
        ],
      });
      if (existingConnectionRequest) {
        return res.status(400).send({
          message: "Connection request already exists!!",
        });
      }
      const connectionRequest = new ConnectionRequest({
        fromUserId,
        toUserId,
        status,
      });

      const data = await connectionRequest.save();
      res.json({
        message:
          status == "interested"
            ? `${req.user.firstName} has interested in you`
            : `${req.user.firstName} has ignord you`,
      });
    } catch (err) {
      res.status(400).send("Error: " + err.message);
    }
    // res.send(user.firstname + "Connection request sent");
  },
);
requestRouter.post(
  "/request/review/:status/:requestId",
  userAuth,
  async (req, res) => {
    try {
      const loggedInUser = req.user;
      console.log(req.params);
      const { status, requestId } = req.params;
      console.log(status);
      console.log("requestId:" + requestId);
      const allowedStatus = ["accepted", "rejected"];
      if (!allowedStatus.includes(status)) {
        return res.status(400).json({ message: "status not allowed" });
      }
      console.log("loggedInUser._id:" + loggedInUser._id);
      const connectionRequest = await ConnectionRequest.findOne({
        _id: requestId,
        toUserId: loggedInUser._id,
        status: "interested",
      });
      console.log(
        `id-${requestId} ---- touserid-${loggedInUser._id} ---- status-${status}`,
      );

      if (!connectionRequest) {
        return res.status(400).json({
          message: "connection request not found",
        });
      }
      connectionRequest.status = status;
      const data = await connectionRequest.save();
      res.json({ message: "Connection request " + status, data });
    } catch (err) {
      res.status(400).send("Error:" + err.message);
    }
  },
);
module.exports = requestRouter;
