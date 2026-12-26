const { createHash } = require("node:crypto");

const RevokedToken = require("../models/revokedToken");

const hashToken = (token) => {
  return createHash("sha256").update(token).digest("hex");
};

const revokeToken = async (token, expiresAt) => {
  const tokenHash = hashToken(token);

  await RevokedToken.updateOne(
    { tokenHash },
    {
      $setOnInsert: {
        tokenHash,
        expiresAt,
      },
    },
    {
      upsert: true,
    },
  );
};

const isTokenRevoked = async (token) => {
  const tokenHash = hashToken(token);

  const revoked = await RevokedToken.exists({
    tokenHash,
  });

  return Boolean(revoked);
};

module.exports = {
  hashToken,
  revokeToken,
  isTokenRevoked,
};
