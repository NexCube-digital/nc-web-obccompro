import { useEffect, useState } from "react";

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

const loaders: Record<StateIllustrationName, () => Promise<{ default: string }>> = {
  busy: () => import("../../../assets/errors/Property 1=Busy.svg"),
  empty: () => import("../../../assets/errors/Property 1=Empty.svg"),
  mail: () => import("../../../assets/errors/Property 1=Mail.svg"),
  maintenance: () => import("../../../assets/errors/Property 1=Maintenance.svg"),
  missing: () => import("../../../assets/errors/Property 1=Missing.svg"),
  noInternet: () => import("../../../assets/errors/Property 1=No Internet.svg"),
  notFound: () => import("../../../assets/errors/Property 1=Not Found.svg"),
  permission: () => import("../../../assets/errors/Property 1=Permission.svg"),
  restrict: () => import("../../../assets/errors/Property 1=Restrict.svg"),
  systemError: () => import("../../../assets/errors/Property 1=System Error.svg"),
};

export default function LazyStateIllustration({ name }: { name: StateIllustrationName }) {
  const [src, setSrc] = useState<string>();

  useEffect(() => {
    let active = true;
    setSrc(undefined);
    void loaders[name]().then(({ default: image }) => {
      if (active) setSrc(image);
    }).catch(() => {});

    return () => {
      active = false;
    };
  }, [name]);

  if (!src) return <span aria-hidden="true" className="block h-[180px] w-[180px]" />;

  return <img src={src} alt="" width={180} height={180} className="h-[180px] w-[180px] object-contain" />;
}