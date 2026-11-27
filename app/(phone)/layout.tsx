import PhoneStage from "@/components/PhoneStage";

export default function PhoneLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <PhoneStage>{children}</PhoneStage>;
}
