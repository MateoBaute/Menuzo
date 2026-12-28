import { revalidatePath } from "next/cache";

/** Después de guardar, hace que el panel y los menús públicos muestren lo nuevo. */
export function refrescar() {
  revalidatePath("/panel", "layout");
  revalidatePath("/n/[local]", "page");
}
