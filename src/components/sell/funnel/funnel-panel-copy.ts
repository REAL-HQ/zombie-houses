import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  Calendar,
  ClipboardList,
  Clock,
  Handshake,
  Home,
  Shield,
  Users,
  DollarSign,
} from "lucide-react";

export type PanelBullet = {
  icon: LucideIcon;
  title: string;
  line: string;
};

// All claims below are taken from existing /sell hero, How It Works, and published testimonials.
// Skipped: "Bell Land Title" (not named in site copy), "fire/water/code damage" (too specific),
// "never sold" / "not a bot" (not stated in current site copy).

const CONTACT: PanelBullet[] = [
  { icon: Shield, title: "No Obligation", line: "We send a fair, no-obligation cash offer within 24 hours." },
  { icon: BadgeCheck, title: "No Fees or Commissions", line: "No commissions, no listing fees, no repairs, and no hassles." },
  { icon: ClipboardList, title: "We Review Your Home", line: "Our team reviews your property, then sends your cash offer." },
  { icon: Calendar, title: "Close On Your Date", line: "Pick your closing date, in as little as 3 days." },
];

const OWNER: PanelBullet[] = [
  { icon: Home, title: "Sell Direct, As-Is", line: "Over 1,000 homeowners have sold as-is with our team since 2005." },
  { icon: BadgeCheck, title: "No Listings Required", line: "No commissions, no listing fees, and no hassles." },
  { icon: Handshake, title: "We Handle Everything", line: "From offer to close, we handle the details." },
  { icon: Clock, title: "Cash In 3 Days", line: "Cash in your hand in as little as 3 days." },
];

const AGENT: PanelBullet[] = [
  { icon: Users, title: "Agents Welcome", line: "Agents already work with us on homes that are hard to sell." },
  { icon: Home, title: "Condition Isn't A Problem", line: "We buy houses that are difficult to sell because of their condition." },
  { icon: Clock, title: "We Close Quickly", line: "When we step in, we can close in just days." },
  { icon: Handshake, title: "We Handle The Details", line: "We handle everything so you can get to the closing table." },
];

const PROPERTY: PanelBullet[] = [
  { icon: Home, title: "Regardless Of Size", line: "Get a cash offer regardless of location, condition, size, or price." },
  { icon: ClipboardList, title: "Tell Us What You're Selling", line: "A few details help us review your property accurately." },
  { icon: DollarSign, title: "Fair Offer In 24 Hours", line: "We review your property and send a fair, no-obligation offer." },
  { icon: BadgeCheck, title: "No Repairs Needed", line: "We buy as-is. No repairs, no commissions, no hassles." },
];

const DETAILS: PanelBullet[] = [
  { icon: ClipboardList, title: "A Few Quick Details", line: "This helps us review your property and send a fair offer." },
  { icon: Home, title: "Regardless Of Size", line: "Cash offer regardless of size, condition, or price." },
  { icon: Clock, title: "Offer In 24 Hours", line: "A fair, no-obligation cash offer within 24 hours." },
  { icon: BadgeCheck, title: "As-Is Is Fine", line: "No repairs and no cleaning required." },
];

const FEATURES: PanelBullet[] = [
  { icon: ClipboardList, title: "Every Detail Helps", line: "We review your property to make a fair cash offer." },
  { icon: Home, title: "Any Condition Welcome", line: "We buy houses in any condition, as-is." },
  { icon: Shield, title: "No Obligation", line: "There's no obligation to accept the offer." },
  { icon: Calendar, title: "Close On Your Timeline", line: "Pick your closing date, in as little as 3 days." },
];

const OCCUPANCY: PanelBullet[] = [
  { icon: Users, title: "Occupied Or Vacant", line: "Owner-occupied, tenant-occupied, or vacant — we can still buy." },
  { icon: Handshake, title: "We Handle Everything", line: "We handle the details and put cash in your hand." },
  { icon: Calendar, title: "Close On Your Schedule", line: "Pick your closing date, in as little as 3 days." },
  { icon: Shield, title: "No Obligation", line: "A fair cash offer, with no obligation to accept." },
];

const CONDITION: PanelBullet[] = [
  { icon: BadgeCheck, title: "We Buy As-Is", line: "No repairs, no cleaning, and no hassles." },
  { icon: Home, title: "Any Condition Welcome", line: "We buy houses in any condition." },
  { icon: Handshake, title: "Distressed Homes Too", line: "We've bought homes most buyers walked away from." },
  { icon: Clock, title: "Fair Offer In 24 Hours", line: "We review your property and send a cash offer within 24 hours." },
];

const PRICE: PanelBullet[] = [
  { icon: DollarSign, title: "Fair Cash Offer", line: "We send a fair, no-obligation cash offer within 24 hours." },
  { icon: Calendar, title: "You Pick The Closing Date", line: "Pick your date. We handle everything." },
  { icon: Clock, title: "As Fast As 3 Days", line: "Cash in your hand in as little as 3 days." },
  { icon: Shield, title: "No Obligation To Accept", line: "There's no obligation to take the offer." },
];

const CASH_PRICE: PanelBullet[] = [
  { icon: DollarSign, title: "Cash And A Quick Close", line: "You choose the closing date, in as little as 3 days." },
  { icon: BadgeCheck, title: "Fair, No-Obligation Offer", line: "We review your property and send a fair cash offer." },
  { icon: Handshake, title: "We Handle Everything", line: "From offer to close, we take care of the details." },
  { icon: Shield, title: "No Fees or Commissions", line: "No commissions, no listing fees, and no hassles." },
];

const REASON: PanelBullet[] = [
  { icon: Users, title: "Foreclosure, Divorce, Inheritance", line: "These are situations we help homeowners with." },
  { icon: Clock, title: "Need A Quick Sale", line: "Cash in your hand in as little as 3 days." },
  { icon: Handshake, title: "We Handle The Details", line: "Pick your closing date. We handle everything." },
  { icon: Home, title: "As-Is, Any Condition", line: "No repairs, no commissions, and no hassles." },
];

const DONE: PanelBullet[] = [
  { icon: Clock, title: "Your Offer Is On The Way", line: "Most homeowners receive their offer within 24 hours." },
  { icon: Users, title: "Over 1,000 Homeowners", line: "Homeowners have sold as-is with our team since 2005." },
  { icon: Handshake, title: "We'll Be In Touch", line: "A member of our team will review your property and reach out shortly." },
];

const MAP: PanelBullet[] = [
  { icon: Home, title: "Did We Find Your Home?", line: "Confirm the property so we review the right address." },
  { icon: Clock, title: "Fair Offer In 24 Hours", line: "We review your property and send a fair, no-obligation offer." },
  { icon: Shield, title: "No Obligation", line: "There's no obligation to accept the offer." },
];

export function bulletsForStep(step: string): PanelBullet[] {
  if (step === "1") return CONTACT;
  if (step === "map") return MAP;
  if (step === "2") return OWNER;
  if (step === "3") return AGENT;
  if (step === "4") return PROPERTY;
  if (step === "5") return DETAILS;
  if (step === "6" || step === "7") return FEATURES;
  if (step === "8") return OCCUPANCY;
  if (step === "9") return CONDITION;
  if (step === "10") return PRICE;
  if (step === "11") return CASH_PRICE;
  if (step === "12") return REASON;
  if (step === "done") return DONE;
  return CONTACT;
}
