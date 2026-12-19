const mongoose = require("mongoose");
const validator = require("validator");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const userSchema = mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      minlength: 4,
      maxlength: 50,
    },
    lastName: {
      type: String,
    },
    emailid: {
      type: String,
      lowercase: true,
      required: true,
      unique: true,
      trim: true,
      validate(value) {
        if (!validator.isEmail(value)) {
          throw new Error("Invalid Email address:" + value);
        }
      },
    },
    password: {
      type: String,
      required: true,
      validate(value) {
        if (!validator.isStrongPassword(value)) {
          throw new Error("password is not strong:" + value);
        }
      },
    },
    age: {
      type: Number,
      min: 18,
    },
    gender: {
      type: String,
      enum: {
        values: ["male", "female", "others"],
        message: `{VALUE} is not a valid gender type`,
      },
      // validate(value) {
      //   if (!["male", "female", "others"].includes(value)) {
      //     throw new Error("Gender data is not valid");
      //   }
      // },
    },
    photoUrl: {
      type: String,
      default:
        "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ3DF8R7s9xVwckla9GI2LFbpOTM-64HHsnf61DZi_Jt3rM5Kfs5xmbHSo&s=10",
    },
    about: {
      type: String,
      default: "THis is default about user",
    },
    skills: {
      type: [String],
    },
    profileEmbedding: {
      type: [Number],
      default: undefined,
      select: false,
    },

    embeddingModel: {
      type: String,
      select: false,
    },

    embeddingHash: {
      type: String,
      select: false,
    },
  },
  {
    timestamps: true,
  },
);
//compound index
userSchema.index({ firstName: 1, lastName: 1 });
// const userModel = mongoose.model("User", userSchema);
userSchema.methods.getJWT = async function () {
  const user = this;
  const token = await jwt.sign({ _id: user._id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
  return token;
};

userSchema.methods.validatePassword = async function (passwordInputByUser) {
  const user = this;
  const passwordhash = user.password;
  const isPasswordValid = await bcrypt.compare(
    passwordInputByUser,
    passwordhash,
  );
  return isPasswordValid;
};

userSchema.set("toJSON", {
  transform: function (doc, ret) {
    delete ret.password;
    delete ret.__v;

    delete ret.profileEmbedding;
    delete ret.embeddingModel;
    delete ret.embeddingHash;

    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
