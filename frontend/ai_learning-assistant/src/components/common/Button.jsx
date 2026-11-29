import React from "react";
import { Loader2 } from "lucide-react";

const variants = {
  primary: "btn-primary",
  ink: "btn-ink",
  secondary: "btn-secondary",
  outline: "btn-secondary",
  ghost: "btn-ghost",
  danger: "btn-danger",
};

const sizes = {
  sm: "!px-3 !py-1.5 !text-xs",
  md: "",
  lg: "!px-6 !py-3 !text-base",
};

const Button = ({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  icon: Icon,
  className = "",
  ...props
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    className={`${variants[variant] || variants.primary} ${sizes[size] || ""} ${className}`}
    {...props}
  >
    {loading ? <Loader2 size={16} className="animate-spin" /> : Icon ? <Icon size={16} /> : null}
    {children}
  </button>
);

export default Button;
