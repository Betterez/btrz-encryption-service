module.exports = (algorithm, key) => {
  const EncryptionService = require("./src/encryption-service");

  return new EncryptionService(algorithm, key);
};

module.exports.createEnvelopeService = (wrappingKey, wrappingKeyId) => {
  const EnvelopeEncryptionService = require("./src/envelope-encryption-service");

  return new EnvelopeEncryptionService(wrappingKey, wrappingKeyId);
};
