# ₿ WebAuthn Bitcoin Playground

> **Learn how WebAuthn PRF generates deterministic Bitcoin keys with biometric authentication**

An interactive educational platform demonstrating how WebAuthn's Pseudo-Random Function (PRF) extension can be used to generate secure, deterministic Bitcoin private keys using your device's biometric sensors (fingerprint, Face ID).

[![Next.js](https://img.shields.io/badge/Next.js-15.2-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![WebAuthn](https://img.shields.io/badge/WebAuthn-PRF-orange?style=flat-square)](https://www.w3.org/TR/webauthn/)
[![Bitcoin](https://img.shields.io/badge/Bitcoin-Cryptography-f7931a?style=flat-square&logo=bitcoin)](https://bitcoin.org/)

## 🎯 What This App Does

This educational playground demonstrates:

- **WebAuthn Authentication** - Modern passwordless authentication using biometrics
- **PRF Extension** - Generating deterministic cryptographic secrets
- **Bitcoin Key Generation** - Creating valid Bitcoin private/public keys from PRF outputs
- **Hardware Security** - Leveraging device secure enclaves for key storage
- **Educational Flow** - Step-by-step visualization of the entire process

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ and pnpm
- **Modern Browser** with WebAuthn support (Chrome 108+, Safari 16.4+, Firefox 117+)
- **Biometric Device** (Fingerprint reader, Touch ID, Face ID, or Windows Hello)
- **HTTPS Connection** (WebAuthn requires secure context)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/webauthn-bitcoin-playground.git
cd webauthn-bitcoin-playground

# Install dependencies
pnpm install

# Run development server
pnpm dev
```

Visit `http://localhost:3000` in your browser.

### Deployment

For WebAuthn to work properly, deploy to a secure HTTPS domain:

```bash
# Deploy to Vercel (recommended)
vercel deploy

# Or build for production
pnpm build
pnpm start
```

## 📚 How to Use This App

### Step 1: Register a Passkey 🔑

1. Click **"Register Passkey"** button
2. Your browser will prompt for biometric authentication
3. The app creates a WebAuthn credential with PRF extension enabled
4. Your credential is stored securely in your device's hardware enclave

**What's Happening:**

- A unique cryptographic key pair is generated
- Private key stays in your device's secure enclave (never exposed)
- PRF extension is configured for deterministic secret generation

### Step 2: Generate Bitcoin Keys ₿

1. Click **"Generate Secret with Biometric"** button
2. Authenticate with your fingerprint/Face ID again
3. Watch the real-time progress as each step executes
4. View your generated Bitcoin keys

**What's Happening:**

- PRF extension uses your passkey + deterministic input
- Generates a 32-byte secret: `HMAC(PasskeySecret, PrfInput)`
- Same input always produces the same output (deterministic!)
- Secret is converted to valid Bitcoin private key
- Public key derived using secp256k1 elliptic curve cryptography

### Step 3: Understand the Output 📊

The app displays:

- **Raw PRF Secret** - The deterministic output from WebAuthn PRF
- **Bitcoin Private Key (WIF)** - Wallet Import Format for Bitcoin wallets
- **Bitcoin Public Key** - Compressed secp256k1 public key
- **BIP32 Extended Keys** - xprv/xpub for HD wallet derivation

## 🔐 Key Features

### Educational Visualization

- **Real-time progress indicators** showing each cryptographic operation
- **Explanatory tooltips** for every technical concept
- **Step-by-step breakdowns** of the WebAuthn PRF flow
- **Bitcoin-themed UI** with signature orange (#F7931A) color scheme

### Security Features

- **Hardware-backed security** - Keys never leave secure enclave
- **Biometric protection** - Fingerprint/Face ID required for key access
- **No passwords** - Passwordless authentication using WebAuthn
- **Phishing-resistant** - Domain-bound credentials prevent phishing attacks
- **Deterministic** - Same passkey + input = same keys every time

### Technical Implementation

- **WebAuthn Level 3** with PRF extension support
- **secp256k1** cryptography for Bitcoin compatibility
- **BIP32** hierarchical deterministic wallet support
- **WIF encoding** for Bitcoin wallet import
- **TypeScript** for type safety
- **Next.js 15** for modern React development

## 🎓 Learning Outcomes

After using this playground, you'll understand:

1. **WebAuthn Fundamentals**

   - How passkeys work
   - Biometric authentication flow
   - Public key cryptography basics

2. **PRF Extension**

   - What PRF (Pseudo-Random Function) does
   - How to generate deterministic secrets
   - Use cases for PRF in cryptocurrency wallets

3. **Bitcoin Cryptography**

   - secp256k1 elliptic curve operations
   - Private/public key generation
   - WIF (Wallet Import Format) encoding
   - BIP32 HD wallet standards

4. **Hardware Security**
   - Secure enclave functionality
   - Why hardware-backed keys are superior
   - Biometric authentication benefits

## 🔬 Technical Deep Dive

### WebAuthn PRF Flow

```
1. Registration:
   Browser → Authenticator: "Create passkey with PRF"
   Authenticator: Generates key pair in secure enclave
   Authenticator → Browser: "Passkey created, PRF enabled"

2. Authentication with PRF:
   Browser → Authenticator: "Sign challenge + PRF input"
   User: Provides biometric authentication
   Authenticator: Computes HMAC(passkey_secret, prf_input)
   Authenticator → Browser: "Signature + PRF output"

3. Bitcoin Key Generation:
   App: Takes first 32 bytes of PRF output as private key
   App: Derives public key using secp256k1
   App: Encodes in WIF, BIP32 formats
```

### Key Generation Algorithm

```typescript
// PRF Input (deterministic seed)
const prfInput = new Uint8Array([1, 2, 3, 4, 5])

// WebAuthn returns PRF output
const prfSecret = authenticator.prf.eval(prfInput) // 32+ bytes

// Use as Bitcoin private key
const privateKey = prfSecret.slice(0, 32)

// Derive public key
const publicKey = secp256k1.getPublicKey(privateKey, compressed: true)

// Encode for Bitcoin wallets
const wif = encodeWIF(privateKey)
const xprv = encodeBIP32(privateKey, chainCode)
```

## 🛡️ Security Considerations

### ✅ Safe Practices

- Keys generated in hardware secure enclave
- Biometric authentication required for access
- Domain-bound credentials prevent phishing
- Deterministic generation allows key recovery

### ⚠️ Important Warnings

- **Educational purposes only** - Don't use for real funds
- **Test environment** - Not audited for production use
- **Browser support** - PRF extension requires modern browsers
- **Device dependency** - Keys tied to specific hardware

### 🔒 Why This is Secure

1. **Hardware Root of Trust** - Private keys never exposed to software
2. **Biometric Gating** - Physical presence required for key access
3. **No Password Storage** - Nothing to steal or phish
4. **Cryptographic Binding** - Keys bound to specific domain

## 🌐 Browser Compatibility

| Browser | Version | PRF Support | Status          |
| ------- | ------- | ----------- | --------------- |
| Chrome  | 108+    | ✅ Yes      | Full Support    |
| Edge    | 108+    | ✅ Yes      | Full Support    |
| Safari  | 16.4+   | ✅ Yes      | Full Support    |
| Firefox | 117+    | ⚠️ Partial  | Limited Support |
| Brave   | Latest  | ✅ Yes      | Full Support    |

**Note:** WebAuthn requires HTTPS (or localhost for development).

## 📱 Device Support

### ✅ Supported Platforms

- **macOS** - Touch ID, Password AutoFill
- **Windows** - Windows Hello (Fingerprint, Face, PIN)
- **iOS/iPadOS** - Face ID, Touch ID
- **Android** - Fingerprint, Face Unlock
- **Linux** - FIDO2 keys, fingerprint readers

### 🔌 Authenticator Types

- **Platform Authenticators** - Built-in biometric sensors
- **Roaming Authenticators** - USB security keys (YubiKey, etc.)
- **Hybrid Authenticators** - Phone as authenticator

## 🎨 Customization

### Change PRF Input

```typescript
// In app/page.tsx, line ~260
const prfInput = new Uint8Array([1, 2, 3, 4, 5]); // Customize this seed
```

### Modify Key Derivation

```typescript
// Different chain codes for BIP32
const chainCode = new Uint8Array(32); // Add custom chain code

// Different Bitcoin network (testnet vs mainnet)
const version = 0x80; // Mainnet (use 0xEF for testnet)
```

## 📖 Additional Resources

### WebAuthn & PRF

- [WebAuthn Specification](https://www.w3.org/TR/webauthn-3/)
- [PRF Extension Docs](https://w3c.github.io/webauthn/#prf-extension)
- [WebAuthn Guide](https://webauthn.guide/)

### Bitcoin Cryptography

- [Bitcoin Developer Guide](https://developer.bitcoin.org/devguide/)
- [BIP32: HD Wallets](https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki)
- [secp256k1 Explained](https://en.bitcoin.it/wiki/Secp256k1)

### Security

- [FIDO2 Security Reference](https://fidoalliance.org/specifications/)
- [Hardware Security Modules](https://en.wikipedia.org/wiki/Hardware_security_module)

## 🤝 Contributing

Contributions are welcome! This is an educational project, so please:

1. **Keep it educational** - Add comments and explanations
2. **Maintain security** - Follow cryptographic best practices
3. **Test thoroughly** - Ensure cross-browser compatibility
4. **Document changes** - Update README for new features

```bash
# Fork the repo
# Create a feature branch
git checkout -b feature/amazing-feature

# Make your changes
# Commit with descriptive messages
git commit -m "Add: Detailed explanation of XYZ"

# Push and create PR
git push origin feature/amazing-feature
```

## 📄 License

MIT License - feel free to use for educational purposes.

## ⚠️ Disclaimer

**THIS SOFTWARE IS FOR EDUCATIONAL PURPOSES ONLY.**

- Not intended for production use
- Not audited by security professionals
- Generated keys should never be used for real cryptocurrency
- Use at your own risk

## 🙏 Acknowledgments

- **WebAuthn Community** - For the amazing authentication standard
- **Bitcoin Core** - For cryptographic standards and specifications
- **@noble/secp256k1** - For the excellent secp256k1 library
- **Next.js Team** - For the incredible framework
- **FIDO Alliance** - For advancing passwordless authentication

## 📬 Contact & Support

- **Issues**: [GitHub Issues](https://github.com/yourusername/webauthn-bitcoin-playground/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/webauthn-bitcoin-playground/discussions)
- **Twitter**: [@yourhandle](https://twitter.com/yourhandle)

---

**Made with ₿ to demonstrate WebAuthn PRF + Bitcoin cryptography**

⚡ _Secure • Deterministic • Educational • Phishing-Resistant_
