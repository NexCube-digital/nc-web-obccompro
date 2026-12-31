import type { ChangeEvent, InputHTMLAttributes } from "react";

export function formatIndonesianDigits(value: string | number) {
  const digits = String(value ?? "").replace(/[^0-9]/g, "");
  return digits ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : "";
}

export function parseIndonesianDigits(value: string) {
  return value.replace(/[^0-9]/g, "");
}

interface IndonesianCurrencyInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> {
  value: string | number;
  onValueChange: (value: string) => void;
}

export default function IndonesianCurrencyInput({
  value,
  onValueChange,
  ...props
}: IndonesianCurrencyInputProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onValueChange(parseIndonesianDigits(event.target.value));
  };

  return (
    <input
      {...props}
      type="text"
      inputMode="numeric"
      pattern="[0-9.]*"
      value={formatIndonesianDigits(value)}
      onChange={handleChange}
    />
  );
}
