import { useMemo, useState } from "react";
import PageSEO from "@/components/seo/PageSEO";
import { AtomButton, AtomCard, AtomHeading, AtomText } from "@/atom/design";
import { AtomCommercialShell } from "@/atom/commercial/AtomCommercialShell";
import { loadReferral } from "@/atom/commercial/localStore";

export default function AtomReferral() {
  const referral = useMemo(() => loadReferral(), []);
  const link = `${location.origin}/reliseii?ref=${referral.code}`;
  const [copied, setCopied] = useState("");

  return (
    <AtomCommercialShell title="ATOM — реферальная программа">
      <PageSEO title="ATOM — реферальная программа" description="Реферальный раздел ATOM. Выплаты пока не подключены." url="https://skypka24.com/reliseii/referral" />
      <section className="atom-commercial__section">
        <AtomHeading>Реферальная программа</AtomHeading>
        <p className="atom-commercial__note">Не готово: реферальная программа в этой сборке не реализована.</p>
        <AtomText>
          Можно сохранить локальный код и ссылку. Начисления, выплаты и серверный учёт приглашений пока недоступны.
        </AtomText>
        <AtomCard>
          <AtomHeading as="h2" size="lg">
            Ваш локальный код
          </AtomHeading>
          <AtomText>{referral.code}</AtomText>
          <AtomText>{link}</AtomText>
          <AtomButton
            onClick={async () => {
              await navigator.clipboard.writeText(link);
              setCopied("Ссылка скопирована. Это локальный черновик, выплаты не начисляются.");
            }}
          >
            Скопировать ссылку
          </AtomButton>
          {copied && <p className="atom-commercial__note">{copied}</p>}
        </AtomCard>
      </section>
    </AtomCommercialShell>
  );
}
