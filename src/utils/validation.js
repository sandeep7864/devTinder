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
// const validateEditProfileData = (req) => {
//   const allowedEditFields = [
//     "firstName",
//     "lastName",
//     "emailid",
//     "photoUrl",
//     "gender",
//     "age",
//     "about",
//     "skills",
//   ];
//   const isEditAllowed = Object.keys(req.body).every((field) =>
//     allowedEditFields.includes(field),
//   );
//   return isEditAllowed;
// };

const validateEditProfileData = (req) => {
  const allowedEditFields = [
    "firstName",
    "lastName",
    "photoUrl",
    "gender",
    "age",
    "about",
    "skills",
  ];

  const data = req.body;

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return false;
  }

  const isEditAllowed = Object.keys(data).every((field) =>
    allowedEditFields.includes(field),
  );

  if (!isEditAllowed) {
    return false;
  }

  if ("about" in data) {
    if (typeof data.about !== "string" || data.about.length > 1000) {
      return false;
    }
  }

  if ("skills" in data) {
    if (
      !Array.isArray(data.skills) ||
      data.skills.length > 20 ||
      !data.skills.every(
        (skill) =>
          typeof skill === "string" &&
          skill.trim().length > 0 &&
          skill.length <= 50,
      )
    ) {
      return false;
    }
  }

  return true;
};

module.exports = { validateSignUpData, validateEditProfileData };
