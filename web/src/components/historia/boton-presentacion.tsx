// B4: desde el hero, abre la historia ya en modo presentación (/historia/?presentar).
import Link from "next/link";

import { FLAGS } from "@/lib/flags";

export function BotonPresentacion() {
  if (!FLAGS.modoPresentacion) return null;
  return (
    <Link href="/historia/?presentar" data-ocultar-en-presentacion
      className="mx-auto rounded-xl px-4 py-2 text-sm font-semibold text-[#c9d4e5] ring-1 ring-white/30 hover:text-white hover:ring-white max-sm:hidden">
      Modo presentación ▶
    </Link>
  );
}
