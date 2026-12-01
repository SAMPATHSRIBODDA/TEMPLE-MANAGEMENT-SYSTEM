interface TirthaLogoProps {
  variant?: "default" | "light";
  size?: "sm" | "md" | "lg";
}

export function TirthaLogo({
  variant = "default",
  size = "md",
}: TirthaLogoProps) {
  const heightClass =
    size === "sm"
      ? "h-8"
      : size === "lg"
        ? "h-16"
        : "h-12";

  if (variant === "light") {
    return (
      <span className="inline-flex items-center rounded-lg bg-[#FAF7EF] px-2.5 py-1 border border-[#EDE2CF] shadow-sm select-none">
        <img
          src={`${import.meta.env.BASE_URL}tirtha-logo.png`}
          alt="TIRTHA — Temple Management System"
          className={`${heightClass} w-auto object-contain`}
        />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center select-none">
      <img
        src={`${import.meta.env.BASE_URL}tirtha-logo.png`}
        alt="TIRTHA — Temple Management System"
        className={`${heightClass} w-auto object-contain`}
      />
    </span>
  );
}
