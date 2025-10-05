"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import * as secp256k1 from "@noble/secp256k1";

interface BitcoinKeys {
  rawSecretHex: string;
  rawSecretBase64: string;
  privateKeyWIF: string;
  publicKeyHex: string;
  xprv: string;
  xpub: string;
}

interface StoredCredential {
  id: string;
  rawId: Uint8Array;
}

// SHA-256 implementation using Web Crypto API
async function sha256(data: Uint8Array): Promise<Uint8Array> {
  const hashBuffer = await crypto.subtle.digest(
    "SHA-256",
    data as unknown as BufferSource
  );
  return new Uint8Array(hashBuffer);
}

async function encodeWIF(
  privateKey: Uint8Array,
  compressed = true
): Promise<string> {
  const version = 0x80; // Mainnet private key
  const payload = new Uint8Array(compressed ? 34 : 33);
  payload[0] = version;
  payload.set(privateKey, 1);
  if (compressed) {
    payload[33] = 0x01;
  }

  // Double SHA256 for checksum
  const hash1 = await sha256(payload.slice(0, compressed ? 34 : 33));
  const hash2 = await sha256(hash1);
  const checksum = hash2.slice(0, 4);

  const result = new Uint8Array(payload.length + 4);
  result.set(payload);
  result.set(checksum, payload.length);

  return base58Encode(result);
}

function base58Encode(buffer: Uint8Array): string {
  const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let num = BigInt(
    "0x" +
      Array.from(buffer)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
  );

  let encoded = "";
  while (num > 0n) {
    const remainder = Number(num % 58n);
    encoded = ALPHABET[remainder] + encoded;
    num = num / 58n;
  }

  // Add leading 1s for leading zeros
  for (let i = 0; i < buffer.length && buffer[i] === 0; i++) {
    encoded = "1" + encoded;
  }

  return encoded;
}

async function encodeBIP32(
  version: number,
  depth: number,
  fingerprint: number,
  childNumber: number,
  chainCode: Uint8Array,
  key: Uint8Array
): Promise<string> {
  const buffer = new Uint8Array(78);
  const view = new DataView(buffer.buffer);

  view.setUint32(0, version, false);
  buffer[4] = depth;
  view.setUint32(5, fingerprint, false);
  view.setUint32(9, childNumber, false);
  buffer.set(chainCode, 13);
  buffer.set(key, 45);

  // Checksum
  const hash1 = await sha256(buffer);
  const hash2 = await sha256(hash1);
  const checksum = hash2.slice(0, 4);

  const result = new Uint8Array(82);
  result.set(buffer);
  result.set(checksum, 78);

  return base58Encode(result);
}

export default function WebAuthnPlayground() {
  const [keys, setKeys] = useState<BitcoinKeys | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);
  const [credential, setCredential] = useState<StoredCredential | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [registrationStep, setRegistrationStep] = useState<string>("");
  const [generationStep, setGenerationStep] = useState<string>("");

  useEffect(() => {
    setIsInIframe(window.self !== window.top);

    // Check if biometric authentication is available
    const checkBiometric = async () => {
      if (window.PublicKeyCredential) {
        try {
          const available =
            await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
          setBiometricAvailable(available);
        } catch (err) {
          console.error("Error checking biometric availability:", err);
        }
      }
    };
    checkBiometric();

    // Check if there's a stored credential
    const storedCred = localStorage.getItem("webauthn_credential");
    if (storedCred) {
      const parsed = JSON.parse(storedCred);
      setCredential({
        id: parsed.id,
        rawId: new Uint8Array(Object.values(parsed.rawId)),
      });
    }
  }, []);

  const registerPasskey = async () => {
    setLoading(true);
    setError(null);
    setRegistrationStep("Initializing WebAuthn registration...");

    try {
      if (!window.PublicKeyCredential) {
        throw new Error("WebAuthn is not supported in this browser");
      }

      if (window.self !== window.top) {
        throw new Error(
          "WebAuthn cannot run in an iframe. Please deploy this app to Vercel or open it in a new tab to use WebAuthn features."
        );
      }

      setRegistrationStep("🔐 Generating random challenge and user ID...");
      await new Promise((resolve) => setTimeout(resolve, 800));

      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const userId = crypto.getRandomValues(new Uint8Array(32));

      setRegistrationStep("📝 Configuring WebAuthn with PRF extension...");
      await new Promise((resolve) => setTimeout(resolve, 800));

      const publicKeyCredentialCreationOptions: PublicKeyCredentialCreationOptions =
        {
          challenge,
          rp: {
            name: "WebAuthn Bitcoin Playground",
            id: window.location.hostname,
          },
          user: {
            id: userId,
            name: "user@example.com",
            displayName: "WebAuthn User",
          },
          pubKeyCredParams: [
            { alg: -7, type: "public-key" }, // ES256
            { alg: -257, type: "public-key" }, // RS256
          ],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required",
            requireResidentKey: false,
          },
          timeout: 60000,
          attestation: "none",
          extensions: {
            prf: {},
          },
        };

      setRegistrationStep(
        "👆 Please authenticate with your device (fingerprint/Face ID)..."
      );

      const credential = (await navigator.credentials.create({
        publicKey: publicKeyCredentialCreationOptions,
      })) as PublicKeyCredential;

      setRegistrationStep("✅ Verifying PRF extension support...");
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Check if PRF is supported
      const clientExtensionResults =
        credential.getClientExtensionResults() as any;
      if (!clientExtensionResults.prf?.enabled) {
        throw new Error("PRF extension is not supported by this authenticator");
      }

      setRegistrationStep("💾 Storing credential for future use...");
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Store credential for later use
      const credentialData = {
        id: credential.id,
        rawId: Array.from(new Uint8Array(credential.rawId)),
      };
      localStorage.setItem(
        "webauthn_credential",
        JSON.stringify(credentialData)
      );

      setCredential({
        id: credential.id,
        rawId: new Uint8Array(credential.rawId),
      });

      setRegistrationStep("🎉 Passkey successfully registered!");
      setError(null);
    } catch (err: any) {
      console.error("Registration error:", err);
      setError(err.message || "Failed to register passkey");
      setRegistrationStep("");
    } finally {
      setLoading(false);
      setTimeout(() => setRegistrationStep(""), 3000);
    }
  };

  const generateSecret = async () => {
    if (!credential) {
      setError("Please register a passkey first");
      return;
    }

    setLoading(true);
    setError(null);
    setKeys(null);
    setGenerationStep("Initializing secret generation...");

    try {
      if (!window.PublicKeyCredential) {
        throw new Error("WebAuthn is not supported in this browser");
      }

      if (window.self !== window.top) {
        throw new Error(
          "WebAuthn cannot run in an iframe. Please deploy this app to Vercel or open it in a new tab to use WebAuthn features."
        );
      }

      setGenerationStep("🔐 Generating authentication challenge...");
      await new Promise((resolve) => setTimeout(resolve, 800));

      const challenge = crypto.getRandomValues(new Uint8Array(32));

      setGenerationStep("🔑 Preparing PRF input (deterministic seed)...");
      await new Promise((resolve) => setTimeout(resolve, 800));

      // PRF input for deterministic secret generation
      const prfInput = new Uint8Array([1, 2, 3, 4, 5]);

      setGenerationStep("👆 Please authenticate with your biometric...");

      const credentialGet = (await navigator.credentials.get({
        publicKey: {
          challenge,
          allowCredentials: [
            {
              id: credential.rawId.buffer as ArrayBuffer,
              type: "public-key",
            },
          ],
          userVerification: "required", // This enables fingerprint/biometric auth
          extensions: {
            prf: {
              eval: {
                first: prfInput,
              },
            },
          },
        },
      })) as PublicKeyCredential;

      setGenerationStep("✨ Extracting PRF secret from authenticator...");
      await new Promise((resolve) => setTimeout(resolve, 800));

      const clientExtensionResults =
        credentialGet.getClientExtensionResults() as any;

      if (!clientExtensionResults.prf?.results?.first) {
        throw new Error("PRF extension not supported or no secret generated");
      }

      const prfSecret = new Uint8Array(
        clientExtensionResults.prf.results.first
      );

      setGenerationStep("🔐 Deriving Bitcoin private key from PRF secret...");
      await new Promise((resolve) => setTimeout(resolve, 800));

      const hexSecret = Array.from(prfSecret)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      const base64Secret = btoa(String.fromCharCode(...prfSecret));
      const privateKeyBytes = prfSecret.slice(0, 32);

      setGenerationStep("📊 Computing public key using secp256k1...");
      await new Promise((resolve) => setTimeout(resolve, 800));

      const publicKeyBytes = secp256k1.getPublicKey(privateKeyBytes, true);

      setGenerationStep("💼 Encoding keys in Bitcoin WIF format...");
      await new Promise((resolve) => setTimeout(resolve, 800));

      const privateKeyWIF = await encodeWIF(privateKeyBytes, true);
      const publicKeyHex = Array.from(publicKeyBytes)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      setGenerationStep("🔗 Generating BIP32 extended keys...");
      await new Promise((resolve) => setTimeout(resolve, 800));

      const chainCode = new Uint8Array(32);
      const privateKeyWithPrefix = new Uint8Array(33);
      privateKeyWithPrefix[0] = 0x00;
      privateKeyWithPrefix.set(privateKeyBytes, 1);
      const xprv = await encodeBIP32(
        0x0488ade4,
        0,
        0,
        0,
        chainCode,
        privateKeyWithPrefix
      );
      const xpub = await encodeBIP32(
        0x0488b21e,
        0,
        0,
        0,
        chainCode,
        publicKeyBytes
      );

      setGenerationStep("🎉 Bitcoin keys successfully generated!");

      setKeys({
        rawSecretHex: hexSecret,
        rawSecretBase64: base64Secret,
        privateKeyWIF,
        publicKeyHex,
        xprv,
        xpub,
      });
    } catch (err: any) {
      console.error("[v0] WebAuthn error:", err);
      if (err.message.includes("publickey-credentials-get")) {
        setError(
          "WebAuthn is blocked in this preview. Deploy to Vercel or open in a new tab to use this feature."
        );
      } else {
        setError(
          err.message ||
            "Failed to generate secret. Make sure you have a passkey registered."
        );
      }
      setGenerationStep("");
    } finally {
      setLoading(false);
      setTimeout(() => setGenerationStep(""), 3000);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-4xl space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold tracking-tight text-foreground">
            WebAuthn Bitcoin Playground
          </h1>
          <p className="text-muted-foreground text-lg">
            Learn how WebAuthn PRF generates deterministic Bitcoin keys
          </p>
        </div>

        {/* Educational Info Box */}
        <Card className="border-orange-500/30 bg-orange-500/5">
          <CardHeader>
            <CardTitle className="text-orange-500 flex items-center gap-2">
              <span className="text-2xl">₿</span> What is WebAuthn PRF?
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">WebAuthn</strong> (Web
              Authentication) is a web standard that lets you use your device's
              biometric sensor (fingerprint, Face ID) or security keys for
              authentication.
            </p>
            <p>
              <strong className="text-foreground">PRF</strong> (Pseudo-Random
              Function) is an extension that generates a deterministic secret
              based on your passkey and an input value. This secret is:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>
                <strong className="text-orange-400">Deterministic:</strong> Same
                input always produces the same output
              </li>
              <li>
                <strong className="text-orange-400">Secure:</strong> Protected
                by your device's secure enclave
              </li>
              <li>
                <strong className="text-orange-400">Private:</strong> Never
                leaves your device
              </li>
              <li>
                <strong className="text-orange-400">
                  Biometric-protected:
                </strong>{" "}
                Requires your fingerprint/Face ID to access
              </li>
            </ul>
            <p className="pt-2">
              This makes it perfect for generating Bitcoin keys that are both
              secure and recoverable!
            </p>
          </CardContent>
        </Card>

        {isInIframe && (
          <Alert className="bg-primary/10 border-primary/50">
            <AlertDescription className="text-foreground">
              <strong className="text-primary">Note:</strong> WebAuthn requires
              this app to run outside an iframe. Please{" "}
              <strong>deploy to Vercel</strong> (click Publish button) or{" "}
              <strong>open in a new tab</strong> to use the passkey features.
            </AlertDescription>
          </Alert>
        )}

        {/* Step 1: Register Passkey */}
        <Card className="border-border shadow-2xl">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center gap-2">
              <span className="text-2xl">�</span> Step 1: Register Passkey
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Create a passkey for this website. This generates a unique
              cryptographic credential stored securely in your device's
              hardware.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {biometricAvailable && !credential && (
              <Alert className="bg-orange-500/10 border-orange-500/50">
                <AlertDescription className="text-foreground flex items-center gap-2">
                  <span className="text-orange-500 text-xl">✓</span>
                  <span>
                    Biometric authentication (fingerprint/Face ID) available on
                    this device
                  </span>
                </AlertDescription>
              </Alert>
            )}

            {registrationStep && (
              <Alert className="bg-muted/50 border-orange-500/30 animate-pulse">
                <AlertDescription className="text-foreground font-medium">
                  {registrationStep}
                </AlertDescription>
              </Alert>
            )}

            {credential ? (
              <div className="space-y-3">
                <Alert className="bg-orange-500/10 border-orange-500/50">
                  <AlertDescription className="text-foreground flex items-center gap-2">
                    <span className="text-orange-500 text-xl">✓</span>
                    <span className="font-semibold">
                      Passkey registered successfully!
                    </span>
                  </AlertDescription>
                </Alert>
                <div className="bg-muted/30 rounded-lg p-4 border border-border">
                  <p className="text-xs text-muted-foreground mb-2">
                    Credential ID:
                  </p>
                  <code className="text-xs font-mono text-foreground break-all">
                    {credential.id.slice(0, 50)}...
                  </code>
                </div>
              </div>
            ) : (
              <Button
                onClick={registerPasskey}
                disabled={loading}
                className="w-full bg-orange-500 text-white hover:bg-orange-600 font-semibold text-lg py-6"
              >
                {loading ? "Registering..." : "🚀 Register Passkey"}
              </Button>
            )}

            {error && !credential && (
              <Alert
                variant="destructive"
                className="bg-destructive/10 border-destructive/50"
              >
                <AlertDescription className="text-destructive-foreground">
                  {error}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Step 2: Generate Secret */}
        {credential && (
          <Card className="border-border shadow-2xl">
            <CardHeader>
              <CardTitle className="text-foreground flex items-center gap-2">
                <span className="text-2xl">₿</span> Step 2: Generate Bitcoin
                Keys with PRF
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Use the PRF extension to derive a deterministic secret from your
                passkey. Each authentication with the same input produces the
                same cryptographic output.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {generationStep && (
                <Alert className="bg-muted/50 border-orange-500/30 animate-pulse">
                  <AlertDescription className="text-foreground font-medium">
                    {generationStep}
                  </AlertDescription>
                </Alert>
              )}

              <Button
                onClick={generateSecret}
                disabled={loading}
                className="w-full bg-orange-500 text-white hover:bg-orange-600 font-semibold text-lg py-6"
              >
                {loading
                  ? "⏳ Processing..."
                  : `₿ Generate Secret with ${
                      biometricAvailable ? "Biometric" : "Passkey"
                    }`}
              </Button>

              {error && credential && (
                <Alert
                  variant="destructive"
                  className="bg-destructive/10 border-destructive/50"
                >
                  <AlertDescription className="text-destructive-foreground">
                    {error}
                  </AlertDescription>
                </Alert>
              )}

              {keys && (
                <div className="space-y-4 mt-6">
                  <Alert className="bg-orange-500/10 border-orange-500/50">
                    <AlertDescription className="text-foreground font-semibold flex items-center gap-2">
                      <span className="text-orange-500 text-xl">₿</span>
                      Success! Your Bitcoin keys have been generated from the
                      PRF secret.
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-orange-400 uppercase tracking-wide flex items-center gap-2">
                      <span>🔐</span> Raw PRF Secret
                    </h3>
                    <p className="text-xs text-muted-foreground mb-2">
                      This is the raw output from the WebAuthn PRF extension - a
                      32-byte deterministic secret.
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4 border border-border">
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">
                            Hex:
                          </p>
                          <code className="text-xs font-mono text-foreground break-all">
                            {keys.rawSecretHex}
                          </code>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">
                            Base64:
                          </p>
                          <code className="text-xs font-mono text-foreground break-all">
                            {keys.rawSecretBase64}
                          </code>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-orange-400 uppercase tracking-wide flex items-center gap-2">
                      <span>🔒</span> Bitcoin Private Key
                    </h3>
                    <p className="text-xs text-muted-foreground mb-2">
                      The first 32 bytes of the PRF secret, encoded in WIF
                      (Wallet Import Format) for Bitcoin wallets.
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4 border border-border">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">
                          WIF Format:
                        </p>
                        <code className="text-xs font-mono text-foreground break-all">
                          {keys.privateKeyWIF}
                        </code>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-orange-400 uppercase tracking-wide flex items-center gap-2">
                      <span>🔓</span> Bitcoin Public Key
                    </h3>
                    <p className="text-xs text-muted-foreground mb-2">
                      Generated using secp256k1 elliptic curve cryptography from
                      the private key. Safe to share publicly.
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4 border border-border">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">
                          Compressed Hex:
                        </p>
                        <code className="text-xs font-mono text-foreground break-all">
                          {keys.publicKeyHex}
                        </code>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-orange-400 uppercase tracking-wide flex items-center gap-2">
                      <span>⛓️</span> BIP32 Extended Keys
                    </h3>
                    <p className="text-xs text-muted-foreground mb-2">
                      Hierarchical Deterministic (HD) wallet keys following
                      BIP32 standard. Allows deriving child keys without
                      exposing the master private key.
                    </p>
                    <div className="bg-muted/50 rounded-lg p-4 border border-border">
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">
                            xprv (Private):
                          </p>
                          <code className="text-xs font-mono text-foreground break-all">
                            {keys.xprv}
                          </code>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">
                            xpub (Public):
                          </p>
                          <code className="text-xs font-mono text-foreground break-all">
                            {keys.xpub}
                          </code>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Educational Footer */}
        <Card className="border-orange-500/20 bg-gradient-to-br from-orange-500/5 to-zinc-900/20">
          <CardHeader>
            <CardTitle className="text-orange-500 flex items-center gap-2 text-lg">
              <span className="text-xl">⚡</span> How It Works
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <div className="space-y-2">
              <p className="font-semibold text-foreground">
                1️⃣ Registration Phase:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Browser requests your device to create a new passkey</li>
                <li>
                  Your device generates a unique key pair in its secure enclave
                </li>
                <li>PRF extension is enabled for this credential</li>
                <li>Your biometric confirms the registration</li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-foreground">
                2️⃣ Secret Generation Phase:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>
                  A deterministic input (PRF salt) is sent to the authenticator
                </li>
                <li>Your biometric authentication unlocks the passkey</li>
                <li>
                  Authenticator computes:{" "}
                  <code className="text-xs bg-muted px-1 py-0.5 rounded">
                    PRF-Output = HMAC(PasskeySecret, Input)
                  </code>
                </li>
                <li>
                  Same input always produces the same output (deterministic!)
                </li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-foreground">
                3️⃣ Bitcoin Key Derivation:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>PRF output becomes your Bitcoin private key (32 bytes)</li>
                <li>secp256k1 generates the corresponding public key</li>
                <li>Keys are formatted for Bitcoin wallets (WIF, BIP32)</li>
              </ul>
            </div>
            <div className="mt-4 p-3 bg-orange-500/10 border border-orange-500/30 rounded-lg">
              <p className="text-orange-400 font-semibold text-xs">
                ⚡ Key Benefits: No passwords to remember • Hardware-secured •
                Phishing-resistant • Deterministic & recoverable
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="text-center text-xs text-muted-foreground space-y-2 pb-8">
          <p className="font-semibold text-orange-500">
            ⚠️ Educational Purposes Only
          </p>
          <p>
            This is a developer playground for learning WebAuthn PRF. Never use
            generated keys for real funds.
          </p>
          <p className="text-xs opacity-75">
            Made with ₿ to demonstrate WebAuthn PRF + Bitcoin key generation
          </p>
        </div>
      </div>
    </div>
  );
}
