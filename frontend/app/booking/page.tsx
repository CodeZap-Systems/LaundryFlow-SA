"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { QRCodeCanvas } from "qrcode.react";
import {
  MessageCircle,
  Clock,
  MapPin,
  CreditCard,
  CheckCircle,
  Truck,
  Store,
} from "lucide-react";

export default function BookingLanding() {
  const [businessPhone, setBusinessPhone] = useState("+27712345678");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [copied, setCopied] = useState(false);

  // Web booking form state
  const [pickupType, setPickupType] = useState<'PICKUP' | 'DROPOFF'>('PICKUP');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    // Generate WhatsApp link with pre-formatted message
    const message = "Hello! I would like to book a laundry service.";
    const encodedMessage = encodeURIComponent(message);
    const link = `https://wa.me/${businessPhone.replace(/\D/g, "")}?text=${encodedMessage}`;
    setWhatsappLink(link);
  }, [businessPhone]);

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(whatsappLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappPhoneClean = businessPhone.replace(/\D/g, "");

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-green-800">
            FreshClean Laundry
          </h1>
          <p className="text-gray-600 mt-1">
            Book your laundry service instantly
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Main Content */}
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Left: WhatsApp Section */}
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Book via WhatsApp
              </h2>
              <p className="text-gray-600 mb-6">
                The easiest way to book. Click below or send us a message on
                WhatsApp.
              </p>

              {/* WhatsApp Button */}
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 bg-green-500 hover:bg-green-600 text-white font-bold py-4 px-8 rounded-lg transition mb-6 w-full justify-center"
              >
                <MessageCircle size={24} />
                <span>Chat on WhatsApp</span>
              </a>

              {/* QR Code */}
              <div className="bg-white p-6 rounded-lg border-2 border-green-200">
                <p className="text-sm text-gray-600 mb-4 text-center">
                  Scan to chat on WhatsApp
                </p>
                <div className="flex justify-center">
                  <QRCodeCanvas
                    value={whatsappLink || ""}
                    size={200}
                    level="H"
                    includeMargin={true}
                    fgColor="#075E54"
                    bgColor="#FFFFFF"
                  />
                </div>
              </div>

              {/* Share Link */}
              <div className="mt-6">
                <p className="text-sm text-gray-600 mb-2">
                  Or share this link:
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={whatsappLink}
                    readOnly
                    className="flex-1 px-4 py-2 border rounded-lg bg-gray-50 text-sm text-gray-700"
                  />
                  <button
                    onClick={handleCopyLink}
                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg font-medium transition"
                  >
                    {copied ? "✓ Copied" : "Copy"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Benefits & Web Option */}
          <div className="space-y-8">
            {/* Benefits */}
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-6">
                How it works
              </h3>
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <MessageCircle size={20} className="text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      Send us a message
                    </h4>
                    <p className="text-sm text-gray-600">
                      Start chatting on WhatsApp
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <Clock size={20} className="text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      Choose pickup time
                    </h4>
                    <p className="text-sm text-gray-600">
                      Select when we should collect
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <MapPin size={20} className="text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      Confirm address
                    </h4>
                    <p className="text-sm text-gray-600">
                      We'll pick up from your location
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <CreditCard size={20} className="text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Pay online</h4>
                    <p className="text-sm text-gray-600">
                      Secure payment with PayFast
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle size={20} className="text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      Get your order
                    </h4>
                    <p className="text-sm text-gray-600">
                      Delivered to your doorstep
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-2xl font-bold text-green-600">24hrs</p>
                <p className="text-sm text-gray-600">Quick turnaround</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-2xl font-bold text-green-600">R50+</p>
                <p className="text-sm text-gray-600">Starting price</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-2xl font-bold text-green-600">100%</p>
                <p className="text-sm text-gray-600">Safe laundry</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-2xl font-bold text-green-600">Free</p>
                <p className="text-sm text-gray-600">Delivery (5km)</p>
              </div>
            </div>
          </div>
        </div>

        {/* Web Booking Option */}
        <div className="mt-16 bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-200 p-8 rounded-xl">
          <h3 className="text-xl font-bold text-gray-900 mb-3">
            Book online without WhatsApp
          </h3>
          <p className="text-gray-700 mb-6">
            Choose your preferred service type and we'll guide you through the booking process.
          </p>

          {!showForm ? (
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <button
                  onClick={() => {
                    setPickupType('PICKUP');
                    setShowForm(true);
                  }}
                  className="p-6 bg-white border-2 border-gray-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition flex items-center gap-4"
                >
                  <Truck size={24} className="text-blue-600" />
                  <div className="text-left">
                    <h4 className="font-semibold text-gray-900">Pickup Service</h4>
                    <p className="text-sm text-gray-600">We'll collect from your location</p>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setPickupType('DROPOFF');
                    setShowForm(true);
                  }}
                  className="p-6 bg-white border-2 border-gray-200 rounded-lg hover:border-green-400 hover:bg-green-50 transition flex items-center gap-4"
                >
                  <Store size={24} className="text-green-600" />
                  <div className="text-left">
                    <h4 className="font-semibold text-gray-900">Dropoff Service</h4>
                    <p className="text-sm text-gray-600">Bring to our store location</p>
                  </div>
                </button>
              </div>

              {pickupType === 'DROPOFF' && (
                <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <h5 className="font-semibold text-green-800 mb-2">Store Location</h5>
                  <p className="text-green-700 text-sm">
                    <strong>FreshClean Laundry Store</strong><br />
                    123 Main Street, Sandton<br />
                    Johannesburg, 2196<br />
                    <br />
                    <strong>Dropoff Hours:</strong> Mon-Sun 7am-8pm<br />
                    <strong>Pickup Desk:</strong> Counter 3 - Laundry Services
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2">
                  {pickupType === 'PICKUP' ? (
                    <Truck size={20} className="text-blue-600" />
                  ) : (
                    <Store size={20} className="text-green-600" />
                  )}
                  <span className="font-semibold">
                    {pickupType === 'PICKUP' ? 'Pickup Service' : 'Dropoff Service'}
                  </span>
                </div>
                <button
                  onClick={() => setShowForm(false)}
                  className="text-sm text-gray-500 hover:text-gray-700 underline"
                >
                  Change
                </button>
              </div>

              <Link href="/customers/register">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-semibold w-full">
                  Create Account & Continue Booking
                </Button>
              </Link>

              <p className="text-sm text-gray-600 text-center">
                Already have an account? <Link href="/customers/login" className="text-blue-600 hover:underline">Sign in</Link>
              </p>
            </div>
          )}
        </div>

        {/* FAQ */}
        <div className="mt-16">
          <h3 className="text-xl font-bold text-gray-900 mb-8">
            Frequently Asked Questions
          </h3>
          <div className="space-y-4">
            <details className="bg-white p-6 rounded-lg border hover:border-green-300 cursor-pointer">
              <summary className="font-semibold text-gray-900">
                How long does delivery take?
              </summary>
              <p className="text-gray-600 mt-3">
                Most orders are delivered within 24 hours. You'll receive
                regular updates via WhatsApp.
              </p>
            </details>

            <details className="bg-white p-6 rounded-lg border hover:border-green-300 cursor-pointer">
              <summary className="font-semibold text-gray-900">
                What payment methods do you accept?
              </summary>
              <p className="text-gray-600 mt-3">
                We accept PayFast payments including credit card, debit card,
                and bank transfer. Payment is secure.
              </p>
            </details>

            <details className="bg-white p-6 rounded-lg border hover:border-green-300 cursor-pointer">
              <summary className="font-semibold text-gray-900">
                Can I cancel my order?
              </summary>
              <p className="text-gray-600 mt-3">
                Yes! You can cancel up to 2 hours before pickup. After that, a
                cancellation fee may apply.
              </p>
            </details>

            <details className="bg-white p-6 rounded-lg border hover:border-green-300 cursor-pointer">
              <summary className="font-semibold text-gray-900">
                Is my laundry safe?
              </summary>
              <p className="text-gray-600 mt-3">
                Absolutely. We handle each order with care. All items are
                tracked and insured against damage.
              </p>
            </details>

            <details className="bg-white p-6 rounded-lg border hover:border-green-300 cursor-pointer">
              <summary className="font-semibold text-gray-900">
                Do you offer special services?
              </summary>
              <p className="text-gray-600 mt-3">
                Yes! We offer dry cleaning, ironing, and delicate fabric care.
                Contact us for details.
              </p>
            </details>
          </div>
        </div>

        {/* Contact Footer */}
        <div className="mt-16 bg-gray-900 text-white p-8 rounded-lg text-center">
          <h4 className="text-lg font-bold mb-4">
            Need help with your booking?
          </h4>
          <a
            href={`tel:${businessPhone}`}
            className="text-green-400 hover:underline font-semibold"
          >
            Call us: {businessPhone}
          </a>
          <p className="text-gray-400 mt-2">Open Mon-Sun, 7am - 8pm</p>
        </div>
      </div>
    </div>
  );
}
