const validator = require("validator");
const validateSignUpData = (req) => {
  const { firstName, lastName, emailid, password } = req.body;
  if (!firstName || !lastName) {
    throw new Error("Name is not valid" + firstName + lastName);
  } else if (!validator.isEmail(emailid)) {
    throw new Error("email is not valid");
  } else if (!validator.isStrongPassword(password)) {
    throw new Error("please enter strong password");
  }
};
const validateEditProfileData = (req) => {
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return false;
  }

  const allowedEditFields = [
    "firstName",
    "lastName",
    "photoUrl",
    "gender",
    "age",
    "about",
    "skills",
  ];

  const isEditAllowed = Object.keys(body).every((field) =>
    allowedEditFields.includes(field),
  );

  if (!isEditAllowed) {
    return false;
  }

  if (
    body.about !== undefined &&
    (typeof body.about !== "string" || body.about.length > 1000)
  ) {
    return false;
  }

  if (
    body.skills !== undefined &&
    (!Array.isArray(body.skills) ||
      body.skills.length > 20 ||
      !body.skills.every(
        (skill) =>
          typeof skill === "string" &&
          skill.trim().length > 0 &&
          skill.length <= 50,
      ))
  ) {
    return false;
  }

  return true;
};

module.exports = { validateSignUpData, validateEditProfileData };
