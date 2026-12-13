import {
  Award, BadgeCheck, Factory, FlaskConical, HeartPulse, Leaf, Lock, Microscope, PackageCheck,
  ShieldCheck, Sparkles, Stethoscope, Truck, type LucideIcon,
} from "lucide-react";

/** Icons the admin can pick for certification badges. */
export const CERT_ICONS: Record<string, LucideIcon> = {
  ShieldCheck, Factory, FlaskConical, Stethoscope, PackageCheck, Lock, Award, BadgeCheck, Leaf, Microscope, HeartPulse, Sparkles, Truck,
};

export const certIcon = (name: string): LucideIcon => CERT_ICONS[name] ?? ShieldCheck;
