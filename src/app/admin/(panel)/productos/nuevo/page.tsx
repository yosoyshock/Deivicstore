import ProductForm from "@/components/admin/ProductForm";
import { emptyProduct } from "@/lib/admin-types";

export default function NuevoProducto() {
  return <ProductForm initial={emptyProduct()} />;
}
