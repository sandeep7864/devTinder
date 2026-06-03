const adminAuth = (req, res, next) => {
  console.log("admin auth is getting checked");
  const token = "xyzz";
  const Isadminauthorised = token === "xyzz";
  if (!Isadminauthorised) {
    res.status(400).send("admin is not authorised");
  } else {
    next();
  }
};
const userAuth = (req, res, next) => {
  console.log("admin auth is getting checked");
  const token = "abcssd";
  const Isadminauthorised = token === "abcd";
  if (!Isadminauthorised) {
    res.status(777).send("User is not authorised");
  } else {
    next();
  }
};
module.exports = {
  adminAuth,
  userAuth,
};
