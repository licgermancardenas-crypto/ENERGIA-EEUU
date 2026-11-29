// B4: desde el hero, abre la historia ya en modo presentación (/historia/?presentar).
import Link from "next/link";

import { FLAGS } from "@/lib/flags";

export function BotonPresentacion() {
  if (!FLAGS.modoPresentacion) return null;
  return (
    <Link href="/historia/?presentar" data-ocultar-en-presentacion
      className="rounded-xl bg-[#03060d]/60 px-4 py-2.5 text-sm font-semibold text-[#dbe4f0] ring-1 ring-white/40 hover:text-white hover:ring-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white max-sm:hidden">
      Modo presentación ▶
    </Link>
  );
}
