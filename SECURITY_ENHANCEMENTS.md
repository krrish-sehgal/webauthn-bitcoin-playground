# Security Enhancements

## What's Been Added

### 1. **Password Protection**

- Users are now required to enter a password (minimum 8 characters) before generating keys
- Password validation happens client-side before the WebAuthn flow starts
- The password is combined with the PRF (Pseudo-Random Function) input to add an additional layer of entropy
- Visual feedback for password errors

### 2. **Biometric/Fingerprint Authentication**

- Integrated fingerprint/biometric authentication via WebAuthn's `userVerification: "required"` parameter
- The system automatically detects if biometric authentication is available on the device
- Visual indicator shows when biometric authentication is available
- Button text dynamically updates to show "Generate Secret with Fingerprint" when biometrics are available

### 3. **Enhanced Security Features**

#### Password Integration

```typescript
// Password is encoded and combined with PRF input
const passwordBytes = encoder.encode(password);
const prfInput = new Uint8Array(passwordBytes.length + 3);
prfInput.set([1, 2, 3], 0);
prfInput.set(passwordBytes, 3);
```

#### Biometric Verification

```typescript
// Request biometric authentication
userVerification: "required";
```

This means:

- On devices with Touch ID/Face ID (Mac, iPhone): Uses biometric authentication
- On devices with Windows Hello: Uses fingerprint/facial recognition
- On devices without biometrics: Falls back to device PIN or security key

## How It Works

1. **User enters password** (validated for minimum 8 characters)
2. **System checks for biometric availability** and displays appropriate message
3. **User clicks "Generate Secret"**
4. **WebAuthn prompt appears** requesting fingerprint/biometric authentication
5. **Password + biometric authentication** are combined to generate the Bitcoin keys

## Security Benefits

- **Two-factor approach**: Something you know (password) + something you are (biometric)
- **Device-bound**: Keys can only be generated on the device with the registered authenticator
- **No password storage**: Password is never stored, only used as input for key derivation
- **Hardware-backed**: Biometric authentication uses device's secure enclave

## User Experience

- Clear visual feedback for password requirements
- Green indicator when biometric authentication is available
- Helpful error messages for validation failures
- Dynamic button text based on available authentication methods

## Testing Notes

- Biometric authentication requires HTTPS or localhost
- Must be running outside of an iframe
- Requires a registered WebAuthn credential (passkey)
