// Brand assets: transparent PNGs in public/brand (mark = icon only, logo = icon + wordmark).
import Image from "next/image";
import mark from "../../public/brand/mark.png";
import logo from "../../public/brand/logo.png";

export function LogoMark({ size = 20, className }: { size?: number; className?: string }) {
  return <Image src={mark} alt="" aria-hidden width={size} height={size} className={className} priority unoptimized />;
}

export function LogoLockup({ height = 22, className }: { height?: number; className?: string }) {
  return (
    <Image
      src={logo}
      alt="Expansion Radar"
      height={height}
      width={Math.round((logo.width / logo.height) * height)}
      className={className}
      priority
      unoptimized
    />
  );
}
