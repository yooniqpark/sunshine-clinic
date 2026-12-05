import { CLINIC_SOCIAL_LINKS } from "@/lib/clinic-social";
import { InstagramIcon, YouTubeIcon } from "./icons";

const icons = { youtube: YouTubeIcon, instagram: InstagramIcon };

/** Plain external links: no embeds, remote scripts, media downloads or timers. */
export function ClinicSocialLinks({
  placement,
  className,
  iconClassName = "h-3.5 w-3.5 shrink-0",
}: {
  placement: "floating" | "footer";
  className?: string;
  iconClassName?: string;
}) {
  return <>{CLINIC_SOCIAL_LINKS.map(({ id, label, href }) => {
    const Icon = icons[id];
    return <a key={id} href={href} target="_blank" rel="noopener noreferrer"
      aria-label={label}
      data-clinic-social={id} data-social-placement={placement}
      className={className}>
      <Icon className={iconClassName} />
      <span className={placement === "floating" ? "sr-only" : undefined}>{label}</span>
    </a>;
  })}</>;
}
