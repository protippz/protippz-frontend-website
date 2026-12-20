"use client";

import React, { useState } from "react";
import { Field, PrimaryButton, RadioOption, TextInput } from "@/components/ui/form-controls";
import Image from "next/image";
import ach from "@/Assets/ach.png";
import check2 from "@/Assets/check2.png";
import { useContextData } from "@/provider/ContextProvider";
import { toast } from "@/components/ui/toast";
import { useCreateWithdrawMutation } from "@/redux/features/payment/paymentApi";
import { getApiErrorMessage } from "@/lib/api/errors";

interface WithdrawField {
  name: string;
  label: string;
  placeholder: string;
  message: string;
  type?: string;
}

const ACH_FIELDS: WithdrawField[] = [
  { name: "bankAccountNumber", label: "Bank Account Number", placeholder: "Enter Bank Account Number", message: "Please input your bank account number!" },
  { name: "routingNumber", label: "Routing Number", placeholder: "Enter Routing Number", message: "Please input your routing number!" },
  { name: "accountType", label: "Account Type", placeholder: "Enter Account Type", message: "Please input your account type!" },
  { name: "bankName", label: "Bank Name", placeholder: "Enter Bank Name", message: "Please input your bank name!" },
  { name: "accountHolderName", label: "Account Holder Name", placeholder: "Enter Account Holder Name", message: "Please input your account holder name!" },
];

const CHECK_FIELDS: WithdrawField[] = [
  { name: "fullName", label: "Full Name", placeholder: "Enter Full Name", message: "Please input your full name!" },
  { name: "email", label: "Email", placeholder: "Enter Email", message: "Please input your Email!", type: "email" },
  { name: "streetAddress", label: "Street Address", placeholder: "Enter Street Address", message: "Please input your street address!" },
  { name: "city", label: "City", placeholder: "Enter City", message: "Please input your city!" },
  { name: "state", label: "State", placeholder: "Enter State", message: "Please input your state!" },
  { name: "zipCode", label: "Zip Code", placeholder: "Enter Zip Code", message: "Please input your zip code!" },
];

const WithdrawFundForm = () => {
  const data = useContextData();
  const [paymentMethod, setPaymentMethod] = useState("ach");
  const [amount, setAmount] = useState(data?.userData?.totalAmount || 0);
  const [createWithdraw] = useCreateWithdrawMutation();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const fields = paymentMethod === "ach" ? ACH_FIELDS : CHECK_FIELDS;

  // Same "required" rules the previous antd form enforced.
  const onFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const values: Record<string, string> = {};
    const nextErrors: Record<string, string> = {};
    fields.forEach((field) => {
      const value = String(formData.get(field.name) ?? "").trim();
      values[field.name] = value;
      if (!value) nextErrors[field.name] = field.message;
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) void handleSubmit(values);
  };

  const clearError = (name: string) =>
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });

  // Submit handler
  const handleSubmit = async (values: Record<string, unknown>) => {
    try {
      if (!data?.userData?.totalAmount) {
        return toast.error("Insufficient balance");
      }
      if (amount > data?.userData?.totalAmount) {
        toast.error("Insufficient balance.");
        return;
      }
      const ach = {
        ...values,
        bankAccountNumber: Number(values?.bankAccountNumber),
        routingNumber: Number(values?.routingNumber),
        amount: Number(amount),
        withdrawOption: "ACH",
        status: "Pending",
      };
      const check = {
        ...values,
        zipCode: Number(values?.zipCode),
        amount: Number(amount),
        withdrawOption: "Check",
        status: "Pending",
      };
      const res = await createWithdraw(
        paymentMethod == "ach" ? ach : check,
      ).unwrap();
      if (res?.success) {
        toast.success(res?.message);
        window.location.href = "/";
      } else {
        toast.error(res?.message);
      }
    } catch (error) {
      console.error(error);
      toast.error(getApiErrorMessage(error, "Failed to withdraw funds"));
    }
  };

  return (
    <div style={{ width: "100vw" }} className="w-full max-w-355 mx-auto">
      <div className="w-full p-8 bg-white rounded-lg max-w-4xl mx-auto">
        <h2 className="text-3xl font-semibold text-center mb-3 text-[#053697]">
          {" "}
          Withdraw Funds
        </h2>
        <h2 className="text-3xl font-semibold text-center mb-6 text-[#053697]">
          <span className="text-[#2FC191]">Total Funds : </span> $
          {data?.userData?.totalAmount}
        </h2>
        <Field>
          <div className="flex justify-center items-center gap-2 max-w-[400px] mx-auto md:flex-row flex-col">
            <label htmlFor="withdrawAmount" className="text-[#053697] text-2xl whitespace-nowrap">
              Enter amount
            </label>
            <TextInput
              id="withdrawAmount"
              value={amount}
              onChange={(e) => {
                toast.dismiss();
                if (!data?.userData?.totalAmount) {
                  return toast.error("Insufficient balance");
                }
                if (Number(e.target.value) > data?.userData?.totalAmount) {
                  return toast.error("Insufficient balance");
                }
                setAmount(Number(e.target.value));
              }}
              type="number"
              placeholder="Enter Your Amount"
            />
          </div>
        </Field>

        <div className="flex flex-col md:flex-row gap-2">
          <div className="w-full md:w-2/5 p-4 border rounded-lg ">
            <Field>
              <div role="radiogroup" aria-label="Withdraw method" className="w-full">
                <div className="flex items-center p-3 border rounded-lg border-green-400">
                  <RadioOption
                    name="withdrawMethod"
                    value="ach"
                    checked={paymentMethod === "ach"}
                    onChange={(value) => {
                      setPaymentMethod(value);
                      setErrors({});
                    }}
                    className="flex items-center"
                  >
                    <div className="flex flex-nowrap gap-2 items-center justify-between">
                      <span className="font-medium text-lg text-[#053697]">
                        ACH
                      </span>
                      <Image
                        alt="ACH"
                        height={400}
                        width={800}
                        src={ach}
                        className="w-[100px]"
                      />
                    </div>
                  </RadioOption>
                </div>
                <div className="flex items-center p-3 border rounded-lg border-green-400 mt-4">
                  <RadioOption
                    name="withdrawMethod"
                    value="check"
                    checked={paymentMethod === "check"}
                    onChange={(value) => {
                      setPaymentMethod(value);
                      setErrors({});
                    }}
                    className="flex items-center"
                  >
                    <div className="flex flex-nowrap gap-2 items-center justify-between">
                      <span className="font-medium text-lg text-[#053697]">
                        Check
                      </span>
                      <Image
                        alt="Check"
                        height={100}
                        width={100}
                        src={check2}
                        className="w-[50px]"
                      />
                    </div>
                  </RadioOption>
                </div>
              </div>
            </Field>
          </div>

          <div className="w-full md:w-3/5 p-4 bg-gray-50 rounded-lg">
            {/* key resets the inputs when switching between ACH and Check */}
            <form key={paymentMethod} onSubmit={onFormSubmit} noValidate>
              {fields.map((field) => {
                const id = `withdraw-${field.name}`;
                return (
                  <Field
                    key={field.name}
                    htmlFor={id}
                    required
                    error={errors[field.name]}
                    className="mt-4"
                    label={
                      <span className="text-lg font-medium text-[#053697]">
                        {field.label}
                      </span>
                    }
                  >
                    <TextInput
                      id={id}
                      name={field.name}
                      type={field.type ?? "text"}
                      placeholder={field.placeholder}
                      invalid={Boolean(errors[field.name])}
                      aria-describedby={errors[field.name] ? `${id}-error` : undefined}
                      onChange={() => clearError(field.name)}
                      className="rounded-lg border border-green-400"
                    />
                  </Field>
                );
              })}

              <Field className="mt-6">
                <PrimaryButton
                  type="submit"
                  className="w-full bg-[#053697] h-[42px] text-white font-semibold py-3 rounded-lg hover:bg-[#053697]/90 transition duration-300"
                >
                  Withdraw Now
                </PrimaryButton>
              </Field>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WithdrawFundForm;
