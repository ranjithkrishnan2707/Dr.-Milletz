"use client";

import { useEffect, useState, type FormEvent } from "react";
import countries from "i18n-iso-countries";
import enLocale from "i18n-iso-countries/langs/en.json";
import Link from "next/link";
import Image from "next/image";
import Script from "next/script";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  LocateFixed,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from "lucide-react";
import { useCart } from "@/components/providers/CartProvider";

interface RazorpayPaymentSuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayPaymentFailedResponse {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  handler: (response: RazorpayPaymentSuccessResponse) => void | Promise<void>;
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: "payment.failed",
    handler: (response: RazorpayPaymentFailedResponse) => void
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

interface CheckoutClientProps {
  razorpayEnabled: boolean;
  brandName?: string;
}

interface IndiaPostAreaOption {
  name: string;
  pinCodes: string[];
}

interface IndiaPostLocation {
  area: string;
  pinCode: string;
  taluk: string;
  district: string;
  state: string;
}

interface LocationOptionsResult<T> {
  key: string;
  options: T[];
}

countries.registerLocale(enLocale);
const emptyLocationOptions: string[] = [];
const countryOptions = Object.entries(countries.getNames("en")).sort((a, b) =>
  a[1].localeCompare(b[1])
);
const countryNameByCode = new Map(countryOptions);
const indiaCountryCode = countries.getAlpha2Code("India", "en") ?? "IN";
const formControlClass =
  "mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm";

async function fetchIndiaPostOptions<T>(
  params: URLSearchParams,
  signal?: AbortSignal
): Promise<T[]> {
  const response = await fetch(`/api/location-data?${params.toString()}`, {
    signal,
  });
  const data = (await response.json()) as {
    options?: T[];
    error?: string;
  };
  if (!response.ok) {
    throw new Error(data.error ?? "Could not load postal location options.");
  }
  if (!Array.isArray(data.options)) {
    throw new Error("Postal location response was incomplete.");
  }
  return data.options;
}

function normalizeLocationName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function CheckoutClient({
  razorpayEnabled,
  brandName = "Dr. Milletz",
}: CheckoutClientProps) {
  const router = useRouter();
  const {
    items,
    subtotalInr,
    shippingInr,
    couponCode,
    couponDiscountInr,
    finalTotalInr,
    updateQuantity,
    removeItem,
    setCoupon,
    clearCart,
  } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [countryCode, setCountryCode] = useState(indiaCountryCode);
  const [countryName, setCountryName] = useState(
    countryNameByCode.get(indiaCountryCode) ?? "India"
  );
  const [stateOptionsResult, setStateOptionsResult] =
    useState<LocationOptionsResult<string> | null>(null);
  const [districtOptionsResult, setDistrictOptionsResult] =
    useState<LocationOptionsResult<string> | null>(null);
  const [talukOptionsResult, setTalukOptionsResult] =
    useState<LocationOptionsResult<string> | null>(null);
  const [areaOptionsResult, setAreaOptionsResult] =
    useState<LocationOptionsResult<IndiaPostAreaOption> | null>(null);
  const [stateName, setStateName] = useState("");
  const [district, setDistrict] = useState("");
  const [taluk, setTaluk] = useState("");
  const [area, setArea] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [orderNotes, setOrderNotes] = useState("");
  const [razorpayScriptReady, setRazorpayScriptReady] = useState(
    () => typeof window !== "undefined" && Boolean(window.Razorpay)
  );
  const [razorpayScriptFailed, setRazorpayScriptFailed] = useState(false);

  const [couponInput, setCouponInput] = useState(couponCode ?? "");
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationMsg, setLocationMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stateOptions =
    stateOptionsResult?.key === countryCode
      ? stateOptionsResult.options
      : emptyLocationOptions;
  const districtOptionsKey =
    countryCode === indiaCountryCode && stateName
      ? `${countryCode}:${stateName}`
      : "";
  const districtOptions =
    districtOptionsResult?.key === districtOptionsKey && districtOptionsKey
      ? districtOptionsResult.options
      : emptyLocationOptions;
  const talukOptionsKey =
    countryCode === indiaCountryCode && stateName && district
      ? JSON.stringify([stateName, district])
      : "";
  const talukOptions =
    talukOptionsResult?.key === talukOptionsKey && talukOptionsKey
      ? talukOptionsResult.options
      : emptyLocationOptions;
  const areasOptionsKey =
    countryCode === indiaCountryCode &&
    stateName &&
    district &&
    talukOptionsResult?.key === talukOptionsKey &&
    (talukOptions.length === 0 || Boolean(taluk))
      ? JSON.stringify([stateName, district, taluk])
      : "";
  const areaOptions =
    areaOptionsResult?.key === areasOptionsKey && areasOptionsKey
      ? areaOptionsResult.options
      : [];
  const statesLoading =
    countryCode === indiaCountryCode &&
    stateOptionsResult?.key !== countryCode;
  const districtsLoading =
    Boolean(districtOptionsKey) &&
    districtOptionsResult?.key !== districtOptionsKey;
  const taluksLoading =
    Boolean(talukOptionsKey) && talukOptionsResult?.key !== talukOptionsKey;
  const areasLoading =
    Boolean(areasOptionsKey) && areaOptionsResult?.key !== areasOptionsKey;

  useEffect(() => {
    if (countryCode !== indiaCountryCode) {
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({ level: "states" });
    void fetchIndiaPostOptions<string>(params, controller.signal)
      .then((options) => {
        if (!controller.signal.aborted) {
          setStateOptionsResult({ key: countryCode, options });
        }
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        if (controller.signal.aborted) return;
        setStateOptionsResult({ key: countryCode, options: [] });
        setLocationMsg(
          error instanceof Error
            ? error.message
            : "Could not load states from the India Post directory."
        );
      });

    return () => controller.abort();
  }, [countryCode]);

  useEffect(() => {
    if (!districtOptionsKey) {
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({
      level: "districts",
      state: stateName,
    });
    void fetchIndiaPostOptions<string>(params, controller.signal)
      .then((options) => {
        if (!controller.signal.aborted) {
          setDistrictOptionsResult({ key: districtOptionsKey, options });
        }
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        if (controller.signal.aborted) return;
        setDistrictOptionsResult({ key: districtOptionsKey, options: [] });
        setLocationMsg(
          error instanceof Error
            ? error.message
            : "Could not load districts from the India Post directory."
        );
      });

    return () => controller.abort();
  }, [districtOptionsKey, stateName]);

  useEffect(() => {
    if (!talukOptionsKey) {
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({
      level: "taluks",
      state: stateName,
      district,
    });
    void fetchIndiaPostOptions<string>(params, controller.signal)
      .then((options) => {
        if (!controller.signal.aborted) {
          setTalukOptionsResult({ key: talukOptionsKey, options });
        }
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        if (controller.signal.aborted) return;
        setTalukOptionsResult({ key: talukOptionsKey, options: [] });
        setLocationMsg(
          error instanceof Error
            ? error.message
            : "Could not load taluks from the India Post directory."
        );
      });

    return () => controller.abort();
  }, [talukOptionsKey, stateName, district]);

  useEffect(() => {
    if (!areasOptionsKey) {
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({
      level: "areas",
      state: stateName,
      district,
      ...(talukOptions.includes(taluk) && taluk ? { taluk } : {}),
    });
    void fetchIndiaPostOptions<IndiaPostAreaOption>(params, controller.signal)
      .then((options) => {
        if (!controller.signal.aborted) {
          setAreaOptionsResult({ key: areasOptionsKey, options });
        }
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        if (controller.signal.aborted) return;
        setAreaOptionsResult({ key: areasOptionsKey, options: [] });
        setLocationMsg(
          error instanceof Error
            ? error.message
            : "Could not load areas from the India Post directory."
        );
      });

    return () => controller.abort();
  }, [
    areasOptionsKey,
    stateName,
    district,
    taluk,
    talukOptions,
  ]);

  function clearLocationChildren() {
    setDistrict("");
    setTaluk("");
    setArea("");
    setCity("");
    setPinCode("");
    setLatitude(null);
    setLongitude(null);
  }

  function handleCountryChange(nextCountryCode: string) {
    setCountryCode(nextCountryCode);
    setCountryName(countryNameByCode.get(nextCountryCode) ?? "");
    setStateName("");
    setDistrict("");
    setTaluk("");
    setArea("");
    setCity("");
    setPinCode("");
    setLatitude(null);
    setLongitude(null);
    setLocationMsg(null);
  }

  function handleStateChange(nextState: string) {
    setStateName(nextState);
    clearLocationChildren();
  }

  function handleDistrictChange(nextDistrict: string) {
    setDistrict(nextDistrict);
    setTaluk("");
    setArea("");
    setCity("");
    setPinCode("");
    setLatitude(null);
    setLongitude(null);
  }

  function handleTalukChange(nextTaluk: string) {
    setTaluk(nextTaluk);
    setArea("");
    setCity("");
    setPinCode("");
    setLatitude(null);
    setLongitude(null);
  }

  function handleAreaChange(nextArea: string) {
    const option = areaOptions.find((item) => item.name === nextArea);
    setArea(nextArea);
    setCity(nextArea);
    setPinCode(option?.pinCodes.length === 1 ? option.pinCodes[0] : "");
    setLatitude(null);
    setLongitude(null);
  }

  async function handleUseCurrentLocation() {
    setLocationMsg(null);
    if (!("geolocation" in navigator)) {
      setLocationMsg("Geolocation is not supported by your browser.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          const accuracyNotice =
            pos.coords.accuracy > 100
              ? `GPS accuracy is poor (${Math.round(pos.coords.accuracy)} m). Verify the location carefully. `
              : `GPS accuracy is about ${Math.round(pos.coords.accuracy)} m. `;

          const res = await fetch(
            `/api/geocode?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
          );
          const data = (await res.json()) as {
            addressLine?: string;
            houseFlat?: string;
            street?: string;
            area?: string;
            city?: string;
            district?: string;
            state?: string;
            pinCode?: string;
            country?: string;
            error?: string;
          };

          if (!res.ok) {
            setLocationMsg(
              data.error ?? "Could not resolve address automatically. Please enter manually."
            );
            return;
          }

          const resolvedCountry = data.country
            ? countries.getAlpha2Code(data.country, "en") ??
              countryOptions.find(
                ([, name]) => name.toLowerCase() === data.country?.toLowerCase()
              )?.[0]
            : undefined;
          if (data.country && !resolvedCountry) {
            setLocationMsg(
              `The detected country (${data.country}) is not in the country list. Select the country and enter the location manually.`
            );
            return;
          }

          setStateName("");
          setDistrict("");
          setTaluk("");
          setArea("");
          setCity("");
          setPinCode("");
          if (resolvedCountry) {
            setCountryCode(resolvedCountry);
            setCountryName(
              countryNameByCode.get(resolvedCountry) ?? data.country ?? ""
            );
          }
          setAddressLine(
            [data.houseFlat, data.street, data.area || data.city]
              .filter(Boolean)
              .join(", ")
          );
          setLatitude(lat);
          setLongitude(lon);

          if (
            (resolvedCountry ?? countryCode) === indiaCountryCode &&
            data.pinCode &&
            /^[0-9]{6}$/.test(data.pinCode)
          ) {
            const lookupParams = new URLSearchParams({
              pinCode: data.pinCode,
            });
            const lookupResponse = await fetch(
              `/api/location-data?${lookupParams.toString()}`
            );
            const lookupData = (await lookupResponse.json()) as {
              locations?: IndiaPostLocation[];
              error?: string;
            };
            if (!lookupResponse.ok || !Array.isArray(lookupData.locations)) {
              throw new Error(
                lookupData.error ?? "Could not verify the detected PIN code."
              );
            }

            const matchingDistricts = lookupData.locations.filter(
              (location) =>
                (!data.state ||
                  normalizeLocationName(location.state) ===
                    normalizeLocationName(data.state)) &&
                (!data.district ||
                  normalizeLocationName(location.district) ===
                    normalizeLocationName(data.district))
            );
            const matchingParents = new Map<
              string,
              { state: string; district: string }
            >();
            for (const location of matchingDistricts) {
              matchingParents.set(
                `${location.state}:${location.district}`,
                { state: location.state, district: location.district }
              );
            }
            if (matchingParents.size === 1) {
              const parent = [...matchingParents.values()][0];
              const matchedState = parent.state;
              const matchedDistrict = parent.district;
              setStateName(matchedState);
              setDistrict(matchedDistrict);

              const candidates = matchingDistricts.filter(
                (location) =>
                    location.state === matchedState &&
                    location.district === matchedDistrict
              );
              const detectedArea = data.area || data.city || "";
              const matchingAreas = candidates.filter(
                (location) =>
                  detectedArea &&
                  normalizeLocationName(location.area) ===
                    normalizeLocationName(detectedArea)
              );
              const uniqueAreaPins = new Map<string, IndiaPostLocation>();
              for (const location of matchingAreas) {
                uniqueAreaPins.set(
                  `${location.area}:${location.taluk}:${location.pinCode}`,
                  location
                );
              }
              if (uniqueAreaPins.size === 1) {
                const match = [...uniqueAreaPins.values()][0];
                setTaluk(match.taluk || "__unassigned__");
                setArea(match.area);
                setCity(match.area);
                setPinCode(match.pinCode);
                setLocationMsg(
                  `${accuracyNotice}The postal area and PIN were checked against India Post. Review and edit the address before placing your order.`
                );
                return;
              }

              setTaluk("");
              setArea("");
              setCity("");
              setPinCode("");
              setLocationMsg(
                `${accuracyNotice}The detected PIN matches this district, but has multiple or unconfirmed postal areas. Choose your Taluk and City/Area below to fill the verified PIN. Review the address before placing your order.`
              );
              return;
            }

            setStateName("");
            setDistrict("");
            setTaluk("");
            setArea("");
            setCity("");
            setPinCode("");
            setLocationMsg(
              `${accuracyNotice}The detected PIN did not uniquely match the reverse-geocoded district and state in India Post data. Choose your state, district, Taluk, and area below to set a verified PIN.`
            );
            return;
          }

          if ((resolvedCountry ?? countryCode) === indiaCountryCode) {
            setLocationMsg(
              `${accuracyNotice}No verified six-digit PIN was returned. Choose your state, district, Taluk, and area below to set a PIN from India Post.`
            );
            return;
          }

          if ((resolvedCountry ?? countryCode) !== indiaCountryCode) {
            setStateName(data.state ?? "");
            setDistrict(data.district ?? "");
            setTaluk("");
            setArea(data.area ?? "");
            setCity(data.city ?? "");
            setPinCode(data.pinCode ?? "");
          }

          setLocationMsg(
            `${accuracyNotice}Review and edit the address before placing your order.`
          );
        } catch {
          setLocationMsg(
            "Location lookup or PIN verification failed. Please choose your location manually."
          );
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setLocationMsg(
          "Location permission declined or unavailable. Please fill in your address below."
        );
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 }
    );
  }

  async function handleApplyCoupon() {
    setCouponFeedback(null);
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCoupon(null, 0);
      return;
    }

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotalInr }),
      });
      const data = (await res.json()) as {
        valid?: boolean;
        code?: string;
        discountInr?: number;
        error?: string;
      };

      if (!res.ok || !data.valid) {
        setCoupon(null, 0);
        setCouponFeedback(data.error ?? "Invalid coupon code");
        return;
      }

      setCoupon(data.code ?? code, data.discountInr ?? 0);
      setCouponFeedback(
        `Coupon ${data.code} applied: -₹${Number(data.discountInr ?? 0).toFixed(2)}`
      );
    } catch {
      setCouponFeedback("Unable to validate coupon right now.");
    }
  }

  function buildOrderPayload() {
    const selectedTaluk = taluk === "__unassigned__" ? "" : taluk;
    return {
      customerName,
      customerMobile,
      country: countryName,
      taluk: selectedTaluk,
      addressLine: [
        addressLine.trim(),
        area || city,
        selectedTaluk,
        district,
        stateName,
        countryName,
        pinCode,
      ]
        .filter(Boolean)
        .join(", "),
      houseFlat: "",
      street: "",
      area,
      city,
      district,
      state: stateName,
      pinCode: pinCode.trim(),
      latitude,
      longitude,
      orderNotes,
      couponCode,
      items: items.map((item) => ({
        itemType: item.itemType,
        productId: item.productId,
        variantId: item.variantId,
        comboId: item.comboId,
        quantity: item.quantity,
      })),
    };
  }

  async function submitRazorpayOrder() {
    if (!razorpayEnabled) {
      setErrorMsg("Online payment is not available right now. Please try again later.");
      return;
    }

    const RazorpayConstructor =
      typeof window !== "undefined" ? window.Razorpay : undefined;
    if (!RazorpayConstructor || razorpayScriptFailed) {
      setErrorMsg(
        razorpayScriptFailed
          ? "Could not load Razorpay checkout. Check your connection and try again."
          : "Razorpay checkout is still loading. Please try again in a second."
      );
      setSubmitting(false);
      return;
    }

    const res = await fetch("/api/payments/razorpay/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildOrderPayload()),
    });

    const data = (await res.json()) as {
      keyId?: string;
      razorpayOrderId?: string;
      amountPaise?: number;
      currency?: string;
      error?: string;
    };

    if (
      !res.ok ||
      !data.keyId ||
      !data.razorpayOrderId ||
      typeof data.amountPaise !== "number"
    ) {
      setErrorMsg(
        data.error ?? "Could not start Razorpay payment. Please try again."
      );
      return;
    }

    const rzp = new RazorpayConstructor({
      key: data.keyId,
      amount: data.amountPaise,
      currency: data.currency ?? "INR",
      name: brandName,
      description: `Order payment (${items.length} item${items.length > 1 ? "s" : ""})`,
      order_id: data.razorpayOrderId,
      prefill: {
        name: customerName.trim(),
        contact: customerMobile.trim(),
      },
      theme: {
        color: "#1B3B2B",
      },
      handler: async (paymentResponse) => {
        setVerifyingPayment(true);
        setErrorMsg(null);
        try {
          const verifyRes = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(paymentResponse),
          });
          const verifyData = (await verifyRes.json()) as {
            ok?: boolean;
            orderNumber?: string;
            error?: string;
          };

          if (!verifyRes.ok || !verifyData.orderNumber) {
            setErrorMsg(
              verifyData.error ??
                `Payment received (${paymentResponse.razorpay_payment_id}), but verification failed. Please contact support.`
            );
            return;
          }

          clearCart();
          router.push(
            `/order-confirmation/${encodeURIComponent(verifyData.orderNumber)}`
          );
        } catch {
          setErrorMsg(
            `Payment received (${paymentResponse.razorpay_payment_id}), but we could not verify it due to a network error. Please contact support.`
          );
        } finally {
          setVerifyingPayment(false);
          setSubmitting(false);
        }
      },
      modal: {
        ondismiss: () => {
          setSubmitting(false);
          setErrorMsg(
            "Payment window was closed before completion. You can try again."
          );
        },
      },
    });

    rzp.on("payment.failed", (failedEvent) => {
      setSubmitting(false);
      setErrorMsg(
        failedEvent.error?.description ??
          "Payment failed. Please try again."
      );
    });

    rzp.open();
  }

  async function handlePlaceOrder(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (items.length === 0) {
      setErrorMsg("Your cart is empty.");
      return;
    }
    if (!razorpayEnabled) {
      setErrorMsg("Online payment is not available right now. Please try again later.");
      return;
    }

    setSubmitting(true);
    try {
      await submitRazorpayOrder();
    } catch {
      setErrorMsg("Network error while placing order. Please try again.");
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-natural-beige text-deep-green">
          <ShoppingBag className="h-7 w-7" />
        </span>
        <h1 className="mt-4 font-serif text-3xl font-bold text-dark-green">
          Your Cart is Empty
        </h1>
        <p className="mt-2 text-sm text-dark-green/75">
          Add wholesome millet or health mix products before checking out.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full bg-deep-green px-7 py-3 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
      {razorpayEnabled && (
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
          onLoad={() => setRazorpayScriptReady(true)}
          onError={() => setRazorpayScriptFailed(true)}
        />
      )}
      <div className="mb-8 border-b border-beige-border pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
          No Login Required • Guest Checkout
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-dark-green">
          Checkout
        </h1>
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="grid gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-7">
          {/* Contact Info */}
          <section className="rounded-2xl border border-beige-border bg-card-white p-4 sm:p-6">
            <h2 className="font-serif text-xl font-bold text-dark-green">
              1. Contact Information
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  pattern={
                    countryCode === indiaCountryCode
                      ? "[0-9]{10}"
                      : "[0-9]{1,15}"
                  }
                  maxLength={countryCode === indiaCountryCode ? 10 : 15}
                  value={customerMobile}
                  onChange={(e) =>
                    setCustomerMobile(
                      e.target.value
                        .replace(/\D/g, "")
                        .slice(0, countryCode === indiaCountryCode ? 10 : 15)
                    )
                  }
                  placeholder={
                    countryCode === indiaCountryCode
                      ? "10-digit mobile number"
                      : "Phone number (digits only)"
                  }
                  title={
                    countryCode === indiaCountryCode
                      ? "Enter exactly 10 digits."
                      : "Enter up to 15 digits."
                  }
                  className={formControlClass}
                />
              </div>
            </div>
          </section>

          {/* Delivery Address */}
          <section className="rounded-2xl border border-beige-border bg-card-white p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-xl font-bold text-dark-green">
                2. Delivery Location
              </h2>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locating}
                className="inline-flex items-center gap-2 rounded-full border border-deep-green bg-natural-beige/70 px-4 py-2 text-xs font-semibold text-deep-green transition-colors hover:bg-deep-green hover:text-warm-ivory disabled:opacity-50"
              >
                <LocateFixed className="h-4 w-4" />
                <span>
                  {locating ? "Detecting Location..." : "Use Current Location"}
                </span>
              </button>
            </div>

            {locationMsg && (
              <p className="mt-3 rounded-xl border border-muted-gold/45 bg-muted-gold-soft px-3.5 py-2 text-xs text-muted-gold-dark">
                {locationMsg}
              </p>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  Address *
                </label>
                <input
                  type="text"
                  required
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  maxLength={200}
                  placeholder="House/Flat, Street, Landmark"
                  className={formControlClass}
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  Country *
                </label>
                <select
                  value={countryCode}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className={formControlClass}
                >
                  {countryOptions.map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  State / Province *
                </label>
                {countryCode === indiaCountryCode ? (
                  <select
                    required
                    value={stateName}
                    onChange={(e) => handleStateChange(e.target.value)}
                    disabled={statesLoading}
                    className={formControlClass}
                  >
                    <option value="">
                      {statesLoading ? "Loading states..." : "Select a state"}
                    </option>
                    {stateOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => handleStateChange(e.target.value)}
                    placeholder="State / province"
                    className={formControlClass}
                  />
                )}
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  District / County *
                </label>
                {countryCode === indiaCountryCode ? (
                  <select
                    required
                    value={district}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    disabled={!stateName || districtsLoading}
                    className={formControlClass}
                  >
                    <option value="">
                      {districtsLoading
                        ? "Loading districts..."
                        : "Select a district"}
                    </option>
                    {districtOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    value={district}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    placeholder="District / county"
                    className={formControlClass}
                  />
                )}
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  Taluk / Subdistrict
                </label>
                {countryCode !== indiaCountryCode ? (
                  <input
                    type="text"
                    value={taluk}
                    onChange={(e) => handleTalukChange(e.target.value)}
                    placeholder="Taluk / subdistrict"
                    className={formControlClass}
                  />
                ) : talukOptions.length > 0 || taluksLoading ? (
                  <select
                    value={taluk}
                    onChange={(e) => handleTalukChange(e.target.value)}
                    disabled={!district || taluksLoading}
                    className={formControlClass}
                  >
                    <option value="">
                      {taluksLoading
                        ? "Loading Taluks..."
                        : "Select a Taluk"}
                    </option>
                    {talukOptions.map((option) => (
                      <option key={option} value={option}>
                        {option === "__unassigned__"
                          ? "Not listed in postal data"
                          : option}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={taluk}
                    onChange={(e) => handleTalukChange(e.target.value)}
                    disabled={!district}
                    placeholder="Not listed in postal data"
                    className={formControlClass}
                  />
                )}
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  City / Area *
                </label>
                {countryCode !== indiaCountryCode ? (
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      setArea(e.target.value);
                      setPinCode("");
                    }}
                    placeholder="City / area"
                    className={formControlClass}
                  />
                ) : (
                  <select
                    required
                    value={area}
                    onChange={(e) => handleAreaChange(e.target.value)}
                    disabled={
                      !district ||
                      areasLoading ||
                      taluksLoading ||
                      (talukOptions.length > 0 && !taluk)
                    }
                    className={formControlClass}
                  >
                    <option value="">
                      {areasLoading
                        ? "Loading areas..."
                        : "Select a city / area"}
                    </option>
                    {areaOptions.map((option) => (
                      <option key={option.name} value={option.name}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  {countryCode === indiaCountryCode
                    ? "PIN Code *"
                    : "Postal Code"}
                </label>
                {countryCode === indiaCountryCode ? (
                  <select
                    required
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    disabled={!area}
                    className={formControlClass}
                  >
                    <option value="">
                      {area
                        ? "Select a PIN code"
                        : "Choose a city / area first"}
                    </option>
                    {(
                      areaOptions.find((option) => option.name === area)
                        ?.pinCodes ?? []
                    ).map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder="Postal code (if applicable)"
                    className={formControlClass}
                  />
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  Order Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Delivery landmark or instructions"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5">
          <div className="rounded-2xl border border-beige-border bg-card-white p-4 shadow-sm sm:p-6 lg:sticky lg:top-24">
            <h2 className="font-serif text-xl font-bold text-dark-green">
              Order Summary
            </h2>

            <ul className="mt-4 divide-y divide-natural-beige">
              {items.map((item) => (
                <li key={item.key} className="flex gap-3 py-3">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-natural-beige">
                    <Image
                      src={item.imageUrl || "/images/dr-milletz-logo.png"}
                      alt={item.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-dark-green">
                      {item.name}
                    </p>
                    <p className="text-xs text-dark-green/65">
                      {item.weightLabel}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.key, item.quantity - 1)
                        }
                        className="rounded border border-beige-border p-0.5"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-xs font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.key, item.quantity + 1)
                        }
                        className="rounded border border-beige-border p-0.5"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="ml-2 text-dark-green/50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-muted-gold-dark">
                    ₹{(item.unitPriceInr * item.quantity).toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Coupon */}
            <div className="mt-4 border-t border-beige-border pt-4">
              <label className="text-xs font-semibold uppercase text-dark-green/75">
                Coupon Code
              </label>
              <div className="mt-1.5 flex gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-2.5 h-4 w-4 text-muted-gold-dark" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="e.g. MILLETZ10"
                    className="w-full rounded-xl border border-beige-border bg-warm-ivory/40 py-2 pl-9 pr-3 text-sm uppercase"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="rounded-xl bg-natural-beige px-4 py-2 text-xs font-bold text-dark-green hover:bg-muted-gold/30"
                >
                  Apply
                </button>
              </div>
              {couponFeedback && (
                <p className="mt-1.5 text-xs font-medium text-deep-green">
                  {couponFeedback}
                </p>
              )}
            </div>

            {/* Totals */}
            <div className="mt-4 space-y-2 border-t border-beige-border pt-4 text-sm">
              <div className="flex justify-between text-dark-green/80">
                <span>Subtotal</span>
                <span>₹{subtotalInr.toFixed(2)}</span>
              </div>
              {couponDiscountInr > 0 && (
                <div className="flex justify-between text-deep-green">
                  <span>Coupon Discount</span>
                  <span>- ₹{couponDiscountInr.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-dark-green/80">
                <span>Shipping</span>
                <span>
                  {shippingInr === 0 ? "FREE" : `₹${shippingInr.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-beige-border pt-3 text-lg font-bold text-dark-green">
                <span>Final Amount</span>
                <span className="text-muted-gold-dark">
                  ₹{finalTotalInr.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-beige-border pt-4">
              <p className="text-xs font-semibold uppercase text-dark-green/75">
                Payment Method
              </p>

              <div className="flex items-start gap-3 rounded-xl border border-deep-green bg-natural-beige/60 p-3 text-xs">
                <CreditCard className="mt-0.5 h-3.5 w-3.5 shrink-0 text-deep-green" />
                <div>
                  <p className="font-semibold text-dark-green">
                    Pay Online (Razorpay)
                  </p>
                  <p className="mt-0.5 text-dark-green/70">
                    {razorpayEnabled
                      ? "UPI, Credit/Debit Cards, NetBanking & Wallets — instant confirmation."
                      : "Online payments are temporarily unavailable. Please try again later."}
                  </p>
                </div>
              </div>
            </div>

            {errorMsg && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={
                submitting ||
                verifyingPayment ||
                !razorpayEnabled ||
                (!razorpayScriptReady && !razorpayScriptFailed)
              }
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-deep-green px-6 py-3.5 text-sm font-semibold text-warm-ivory transition-colors hover:bg-deep-green-hover disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              <span>
                {verifyingPayment
                  ? "Verifying Payment..."
                  : submitting
                    ? "Opening Razorpay..."
                    : `Pay ₹${finalTotalInr.toFixed(2)} with Razorpay`}
              </span>
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
