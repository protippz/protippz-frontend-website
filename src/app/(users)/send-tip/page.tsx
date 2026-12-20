"use client";

import React, { useEffect, useState } from "react";
import { loadStripe, Stripe } from "@stripe/stripe-js";
import { CardElement, Elements } from "@stripe/react-stripe-js";
import { Field, PrimaryButton, RadioOption, TextInput } from "@/components/ui/form-controls";
import Image from "next/image";
import cards from "@/../public/card.webp";
import paypal from "@/Assets/paypal.png";
import { toast } from "@/components/ui/toast";
import { useCreateTipMutation } from "@/redux/features/tip/tipApi";

const stripePromise: Promise<Stripe | null> = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY || "",
);

const DepositFundForm = () => {
  const currentParams = new URLSearchParams(
    typeof window == "undefined" ? "" : window.location.search,
  );
  const [paymentMethod, setPaymentMethod] = useState("paypal");
  const [amount, setAmount] = useState(currentParams.get("amount"));
  const [entityType, setEntityType] = useState(currentParams.get("entityType"));
  const [entityId, setEntityId] = useState(currentParams.get("entityId"));
  const [createTip] = useCreateTipMutation();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (amount && Number(amount) > 999999) {
      return toast.error("amount cant be more then 999999");
    }

    const data = {
      amount: Number(amount),
      entityId: entityId as string,
      entityType: entityType as string,
      tipBy: "Credit card",
    };

    await createTip(data).unwrap();
  };
  useEffect(() => {
    setAmount(currentParams.get("amount"));
    setEntityType(currentParams.get("entityType"));
    setEntityId(currentParams.get("entityId"));
  }, [
    currentParams.get("amount"),
    currentParams.get("entityType"),
    currentParams.get("entityId"),
  ]);
  return (
    <div
      style={{
        width: "100vw",
      }}
      className="w-full max-w-355 mx-auto"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full p-8 bg-white rounded-lg max-w-4xl mx-auto"
      >
        <h2 className="text-2xl font-semibold text-center mb-6">
          Select Tip Option
        </h2>

        <div className="flex flex-col md:flex-row gap-2">
          <div className="w-full md:w-2/5 p-4 border rounded-lg ">
            <Field>
              <div role="radiogroup" className="w-full">
                <div className="flex items-center mb-4 p-3 border rounded-lg border-green-400">
                  <RadioOption
                    name="paymentMethod"
                    value="credit"
                    checked={paymentMethod === "credit"}
                    onChange={setPaymentMethod}
                    className="flex items-center"
                  >
                    <div className="flex flex-nowrap gap-2 items-center">
                      <p className="font-medium text-lg text-[#053697] whitespace-nowrap">
                        Credit Card
                      </p>
                      <Image
                        alt="Credit Card Logos"
                        height={400}
                        width={800}
                        src={cards}
                        className="w-[140px]"
                      />
                    </div>
                  </RadioOption>
                </div>
              </div>
            </Field>
          </div>

          {/* Card Details Info */}
          <div className="w-full md:w-3/5 p-4 bg-gray-50 rounded-lg">
            {paymentMethod === "credit" ? (
              <>
                <Field
                  htmlFor="cardHolderName"
                  label={
                    <span className="text-lg font-medium text-[#053697]">
                      Card Holder’s Name
                    </span>
                  }
                  className="mb-4"
                >
                  <TextInput
                    id="cardHolderName"
                    placeholder="Name here"
                    className="rounded-lg border border-green-400"
                  />
                </Field>
                <Field
                  label={
                    <span className="text-lg font-medium text-[#053697]">
                      Card Info
                    </span>
                  }
                  className="mb-4"
                >
                  <CardElement
                    options={{
                      style: {
                        base: {
                          fontSize: "16px",
                          color: "#424770",
                          "::placeholder": { color: "#9ca3af" },
                        },
                      },
                    }}
                    className="border border-green-400 rounded-lg p-2"
                  />
                </Field>
              </>
            ) : (
              <div className="text-center">
                <p>
                  PayPal selected. Please click below to proceed with PayPal.
                </p>
              </div>
            )}

            <Field
              htmlFor="tipAmount"
              label={
                <span className="text-lg font-medium text-[#053697]">
                  Enter Amount
                </span>
              }
              className="mt-4"
            >
              <TextInput
                id="tipAmount"
                type="number"
                placeholder="Enter amount here"
                value={amount || ""}
                onChange={(e) => setAmount(e.target.value)}
                className="rounded-lg border border-green-400"
              />
            </Field>
            <Field className="mt-6">
              <PrimaryButton
                type="submit"
                className="w-full bg-[#053697] h-[42px] text-white font-semibold py-3 rounded-lg hover:bg-[#053697]/90 transition duration-300"
              >
                Send Tip
              </PrimaryButton>
            </Field>
          </div>
        </div>
      </form>
    </div>
  );
};

const TipPage = () => {
  return (
    <div className="">
      <Elements stripe={stripePromise}>
        <DepositFundForm />
      </Elements>
    </div>
  );
};

export default TipPage;
