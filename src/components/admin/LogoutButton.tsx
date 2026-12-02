"use client";
import { useRouter } from "next/navigation";
import { signOut } from "@/app/admin/actions";

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="text-sm font-bold underline underline-offset-4"
      onClick={async () => {
        await signOut();
        router.push("/admin/login");
        router.refresh();
      }}
    >
      Salir
    </button>
  );
}
