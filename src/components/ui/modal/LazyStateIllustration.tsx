import busyIllustration from "../../../assets/errors/Property 1=Busy.svg";
import emptyIllustration from "../../../assets/errors/Property 1=Empty.svg";
import mailIllustration from "../../../assets/errors/Property 1=Mail.svg";
import maintenanceIllustration from "../../../assets/errors/Property 1=Maintenance.svg";
import missingIllustration from "../../../assets/errors/Property 1=Missing.svg";
import noInternetIllustration from "../../../assets/errors/Property 1=No Internet.svg";
import notFoundIllustration from "../../../assets/errors/Property 1=Not Found.svg";
import permissionIllustration from "../../../assets/errors/Property 1=Permission.svg";
import restrictIllustration from "../../../assets/errors/Property 1=Restrict.svg";
import systemErrorIllustration from "../../../assets/errors/Property 1=System Error.svg";

export type StateIllustrationName =
  | "busy"
  | "empty"
  | "mail"
  | "maintenance"
  | "missing"
  | "noInternet"
  | "notFound"
  | "permission"
  | "restrict"
  | "systemError";

const illustrations: Record<StateIllustrationName, string> = {
  busy: busyIllustration,
  empty: emptyIllustration,
  mail: mailIllustration,
  maintenance: maintenanceIllustration,
  missing: missingIllustration,
  noInternet: noInternetIllustration,
  notFound: notFoundIllustration,
  permission: permissionIllustration,
  restrict: restrictIllustration,
  systemError: systemErrorIllustration,
};

export default function LazyStateIllustration({ name }: { name: StateIllustrationName }) {
  return <img src={illustrations[name]} alt="" width={180} height={180} className="h-[180px] w-[180px] object-contain" />;
}