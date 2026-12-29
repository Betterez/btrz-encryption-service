const {describe, it} = require("node:test"),
  assert = require("node:assert/strict"),
  createService = require("../index");

describe("Encryption Service backward compatibility", () => {
  it("keeps the factory signature (algorithm, key) used by accounts", () => {
    const service = createService("AES256", "secretKey");

    assert.strictEqual(typeof service.encryptIv, "function");
    assert.strictEqual(typeof service.decryptIv, "function");
    assert.strictEqual(typeof service.getEncryptedObjectTextProps, "function");
    assert.strictEqual(typeof service.getDecryptedObjectTextProps, "function");
  });

  it("round-trips encryptIv and decryptIv with the current factory", () => {
    const service = createService("AES256", "secretKey"),
      text = "bucket-secret",
      encrypted = service.encryptIv(text);

    assert.strictEqual(service.decryptIv(encrypted), text);
  });

  it("keeps the golden encryptIv output for the accounts-style key", () => {
    const service = createService("AES256", "secretKey");

    assert.strictEqual(service.encryptIv("my password"), "b6441f655c01bed788ccc56be7a21fda");
    assert.strictEqual(service.decryptIv("b6441f655c01bed788ccc56be7a21fda"), "my password");
  });

  it("encrypts object text props and decrypts them back", () => {
    const service = createService("AES256", "secretKey"),
      object = {
        prop1: "prop1",
        prop2: "prop2"
      },
      encrypted = service.getEncryptedObjectTextProps(object);

    assert.deepStrictEqual(service.getDecryptedObjectTextProps(encrypted), object);
  });
});
