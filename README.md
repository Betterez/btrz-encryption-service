# btrz-encryption-service

Library that encrypts or decrypts text using node crypto.

## How to include it to a project

```bash
npm install --save btrz-encryption-service
```

Requires 2 parameters: 

* Algorithm: The algorithm is dependent on OpenSSL, examples are 'aes192', etc. On recent OpenSSL releases, openssl list-cipher-algorithms will display the available cipher algorithms.
* Password: The password is used to derive the cipher key and initialization vector (IV). The value must be either a 'latin1' encoded string, a Buffer, a TypedArray, or a DataView.

```node
const encriptionService = require("btrz-encryption-service")(algorithm, password);
```

## Methods

### encryptIv(string)

Encrypts the passed string and returns it.

### decryptIv(encrypted)

Decrypts the passed value and returns the string.

### getEncryptedObjectTextProps(object)

Applies the encrypt function to each string property in the passed object. 
The object must only have properties of type string.
Returns a new object with the encrypted properties.

### getDecryptedObjectTextProps(object)

Applies the decrypt function to each encrypted property in the passed object. 
The object must only have encrypted properties.
Returns a new object with the decrypted properties.

## Envelope encryption

Use this for recoverable secrets such as a Saldo Max NIP. Do not use it for login passwords; those stay hashed.

The caller supplies the wrapping key. The library does not read Secrets Manager.

```node
const {createEnvelopeService} = require("btrz-encryption-service");
const envelopeService = createEnvelopeService(wrappingKey, wrappingKeyId);
const envelope = envelopeService.encrypt(nip, {accountId, resourceId, purpose});
const nip = envelopeService.decrypt(envelope, {accountId, resourceId, purpose});
```

`wrappingKey` is 32 bytes, a 64-character hex string, or a Buffer. Each encrypt generates a random AES-256 data key and IV. AAD binds `accountId`, `resourceId`, and `purpose`. Decrypt fails closed on a missing wrapping key, AAD mismatch, tampered tag, or wrong wrapping key.

The envelope stores `version`, `wrappingKeyId`, `wrappedDataKey`, `iv`, `authTag`, and `ciphertext`. It does not store the plaintext.
