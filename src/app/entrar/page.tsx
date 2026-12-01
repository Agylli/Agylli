import type { Metadata } from "next";
import { PageIntro } from "@/components/marketing/page-intro";
import { ActionLink } from "@/components/ui/action-link";
import { resellerPortal } from "@/config/reseller";

export const metadata: Metadata = {
  title: "Entrar",
  robots: { index: false, follow: false },
};

export default function AccessPage() {
  return (
    <PageIntro eyebrow="Acesso Agylli" title="Escolha sua área">
      <div className="flex flex-wrap gap-x-3">
        <ActionLink href={resellerPortal.login}>Área do Revendedor/Parceiro</ActionLink>
        <ActionLink href={resellerPortal.teamLogin} variant="secondary">
          Área Adm
        </ActionLink>
      </div>
    </PageIntro>
  );
}
