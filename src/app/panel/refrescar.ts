import { revalidatePath } from "next/cache";

/** Después de guardar, hace que el panel muestre lo nuevo. */
export function refrescar() {
  revalidatePath("/panel", "layout");
}
