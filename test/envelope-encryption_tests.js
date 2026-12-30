const {describe, it} = require("node:test"),
  assert = require("node:assert/strict"),
  createService = require("../index"),
  WRAPPING_KEY = "11".repeat(32),
  OTHER_WRAPPING_KEY = "22".repeat(32),
  AAD = {
    accountId: "acc-1",
    resourceId: "trx-1",
    purpose: "rollbackNip"
  };

function envelopeService(wrappingKey) {
  return createService.createEnvelopeService(wrappingKey, "env-1");
}

describe("Envelope encryption", () => {
  it("round-trips a NIP and returns envelope fields without the plaintext", () => {
    const service = envelopeService(WRAPPING_KEY),
      envelope = service.encrypt("1234", AAD);

    assert.strictEqual(envelope.version, 1);
    assert.strictEqual(envelope.wrappingKeyId, "env-1");
    assert.strictEqual(typeof envelope.wrappedDataKey, "string");
    assert.strictEqual(typeof envelope.iv, "string");
    assert.strictEqual(typeof envelope.authTag, "string");
    assert.strictEqual(typeof envelope.ciphertext, "string");
    assert.notStrictEqual(envelope.ciphertext, "1234");
    assert.strictEqual(JSON.stringify(envelope).includes("1234"), false);
    assert.strictEqual(service.decrypt(envelope, AAD), "1234");
  });

  it("uses a unique IV and data key for each encrypt", () => {
    const service = envelopeService(WRAPPING_KEY),
      first = service.encrypt("1234", AAD),
      second = service.encrypt("1234", AAD);

    assert.notStrictEqual(first.iv, second.iv);
    assert.notStrictEqual(first.wrappedDataKey, second.wrappedDataKey);
    assert.notStrictEqual(first.ciphertext, second.ciphertext);
  });

  it("fails closed when AAD does not match", () => {
    const service = envelopeService(WRAPPING_KEY),
      envelope = service.encrypt("1234", AAD);

    assert.throws(() => {
      service.decrypt(envelope, Object.assign({}, AAD, {resourceId: "trx-2"}));
    });
  });

  it("fails closed when the auth tag is tampered", () => {
    const service = envelopeService(WRAPPING_KEY),
      envelope = service.encrypt("1234", AAD),
      tampered = Object.assign({}, envelope, {
        authTag: envelope.authTag.replace(/[0-9a-f]/, (char) => {
          return char === "0" ? "1" : "0";
        })
      });

    assert.throws(() => {
      service.decrypt(tampered, AAD);
    });
  });

  it("fails closed with the wrong wrapping key", () => {
    const envelope = envelopeService(WRAPPING_KEY).encrypt("1234", AAD);

    assert.throws(() => {
      envelopeService(OTHER_WRAPPING_KEY).decrypt(envelope, AAD);
    });
  });

  it("fails closed when the wrapping key is missing", () => {
    assert.throws(() => {
      createService.createEnvelopeService("", "env-1");
    });
  });

  it("keeps encryptIv working on the existing factory", () => {
    const service = createService("AES256", "secretKey");

    assert.strictEqual(service.decryptIv(service.encryptIv("bucket-secret")), "bucket-secret");
  });
});
