export default function BrandLogo({ className = "h-11 w-11", imageClassName = "h-full w-full object-contain" }) {
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-xl ${className}`}>
      <img
        src="/sadak-sewa-logo.png"
        alt="Sadak Sewa logo"
        className={imageClassName}
      />
    </span>
  );
}
