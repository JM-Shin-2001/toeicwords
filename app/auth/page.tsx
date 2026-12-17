import { GoogleLoginCard } from "@/components/auth/GoogleLoginCard";

export default function AuthPage() {
  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center px-4 py-10">
      <GoogleLoginCard />
    </div>
  );
}
