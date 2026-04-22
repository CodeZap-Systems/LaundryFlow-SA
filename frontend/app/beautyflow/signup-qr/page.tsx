"use client";

import { useState, useEffect } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Button } from "@/components/ui/button";

export default function BeautySignupQR() {
  const [signupLink, setSignupLink] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
    setSignupLink(`${base}/beautyflow/signup`);
  }, []);

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(signupLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-pink-50 to-white">
      <h1 className="text-3xl font-bold text-pink-800 mb-4">
        Beauty Signup QR
      </h1>
      <p className="mb-6 text-gray-600">
        Scan or share this QR code to sign up for Beauty services.
      </p>
      <div className="bg-white p-6 rounded-lg border-2 border-pink-200 mb-4">
        <QRCodeCanvas
          value={signupLink}
          size={200}
          level="H"
          includeMargin={true}
          fgColor="#D72660"
          bgColor="#FFFFFF"
        />
      </div>
      <div className="flex gap-2 mb-2">
        <input
          type="text"
          value={signupLink}
          readOnly
          className="border rounded px-2 py-1 w-64"
        />
        <Button onClick={handleCopyLink} variant="outline">
          {copied ? "Copied!" : "Copy Link"}
        </Button>
      </div>
    </div>
  );
}
