"use strict";
const crypto = require("crypto"),
  VERSION = 1,
  ALGORITHM = "aes-256-gcm",
  KEY_BYTES = 32,
  IV_BYTES = 12;

function failClosed(message) {
  throw new Error(message);
}

function wrappingKeyBuffer(wrappingKey) {
  let key;

  if (!wrappingKey) {
    failClosed("WRAPPING_KEY_REQUIRED");
  }
  if (Buffer.isBuffer(wrappingKey)) {
    key = wrappingKey;
  } else if (/^[0-9a-fA-F]{64}$/.test(String(wrappingKey))) {
    key = Buffer.from(String(wrappingKey), "hex");
  } else {
    key = Buffer.from(String(wrappingKey), "utf8");
  }
  if (key.length !== KEY_BYTES) {
    failClosed("WRAPPING_KEY_INVALID");
  }
  return key;
}

function aadBuffer(aad) {
  if (!aad || aad.accountId === undefined || aad.resourceId === undefined || aad.purpose === undefined) {
    failClosed("AAD_REQUIRED");
  }
  return Buffer.from(JSON.stringify({
    accountId: String(aad.accountId),
    resourceId: String(aad.resourceId),
    purpose: String(aad.purpose)
  }), "utf8");
}

function encryptGcm(key, plaintext, aad) {
  const iv = crypto.randomBytes(IV_BYTES),
    cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let ciphertext;

  cipher.setAAD(aad);
  ciphertext = cipher.update(plaintext, "utf8", "hex");
  ciphertext += cipher.final("hex");
  return {
    iv: iv.toString("hex"),
    authTag: cipher.getAuthTag().toString("hex"),
    ciphertext
  };
}

function decryptGcm(key, ivHex, authTagHex, ciphertext, aad) {
  const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, "hex"));
  let plaintext;

  decipher.setAAD(aad);
  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));
  plaintext = decipher.update(ciphertext, "hex", "utf8");
  plaintext += decipher.final("utf8");
  return plaintext;
}

function packWrappedDataKey(parts) {
  return `${parts.iv}:${parts.authTag}:${parts.ciphertext}`;
}

function unpackWrappedDataKey(wrappedDataKey) {
  const parts = String(wrappedDataKey).split(":");

  if (parts.length !== 3) {
    failClosed("ENVELOPE_INVALID");
  }
  return {
    iv: parts[0],
    authTag: parts[1],
    ciphertext: parts[2]
  };
}

class EnvelopeEncryptionService {
  constructor(wrappingKey, wrappingKeyId) {
    this.wrappingKey = wrappingKeyBuffer(wrappingKey);
    this.wrappingKeyId = wrappingKeyId;
  }

  encrypt(plaintext, aad) {
    const dataKey = crypto.randomBytes(KEY_BYTES),
      boundAad = aadBuffer(aad),
      payload = encryptGcm(dataKey, String(plaintext), boundAad),
      wrapped = encryptGcm(this.wrappingKey, dataKey.toString("hex"), boundAad);

    return {
      version: VERSION,
      wrappingKeyId: this.wrappingKeyId,
      wrappedDataKey: packWrappedDataKey(wrapped),
      iv: payload.iv,
      authTag: payload.authTag,
      ciphertext: payload.ciphertext
    };
  }

  decrypt(envelope, aad) {
    try {
      const boundAad = aadBuffer(aad),
        wrapped = unpackWrappedDataKey(envelope.wrappedDataKey),
        dataKeyHex = decryptGcm(this.wrappingKey, wrapped.iv, wrapped.authTag, wrapped.ciphertext, boundAad),
        dataKey = Buffer.from(dataKeyHex, "hex");

      return decryptGcm(dataKey, envelope.iv, envelope.authTag, envelope.ciphertext, boundAad);
    } catch (err) {
      throw new Error("ENVELOPE_DECRYPT_FAILED", {cause: err});
    }
  }
}

module.exports = EnvelopeEncryptionService;
